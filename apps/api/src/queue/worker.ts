// worker: pickup jobs, calls python, writes enrichment to db
import '../lib/tracing'
import '../lib/env'
import { Worker, Job } from 'bullmq'
import { redis } from './index'
import { prisma } from '../lib/prisma'
import { EnrichmentSchema } from '../schemas/enrichment'
import { cache } from '../lib/cache'
import { context, propagation } from '@opentelemetry/api'

import { retriesExhausted } from '../lib/jobFailure'

interface EnrichmentJobData {
  ideaId: string
  userId: string
  clerkId: string
  title: string
  rawDump: string
  domain: string
}

const worker = new Worker<EnrichmentJobData>(
  'idea-enrichment',
  async (job: Job<EnrichmentJobData>) => {
    const { ideaId, userId, clerkId, title, rawDump, domain } = job.data
    console.log(`[Worker] Processing job ${job.id} for idea ${ideaId}`)

    // Idea may have been deleted while the job waited in the queue
    const idea = await prisma.idea.findUnique({ where: { id: ideaId }, select: { id: true } })
    if (!idea) {
      console.log(`[Worker] Idea ${ideaId} no longer exists, skipping`)
      return { skipped: true }
    }

    // Safe to skip: enrichment, embedding and status are saved together below
    const existing = await prisma.enrichment.findUnique({ where: { ideaId } })
    if (existing) {
      console.log(`[Worker] Enrichment already exists for ${ideaId}, skipping`)
      return { skipped: true }
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json', 'x-worker-secret': process.env.AI_WORKER_SECRET ?? '', }
    propagation.inject(context.active(), headers)

    const aiResponse = await fetch(
      `${process.env.AI_WORKER_URL ?? 'http://localhost:8000'}/enrich`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ ideaId, title, rawDump, domain }),
        signal: AbortSignal.timeout(150000),
      }
    )

    if (!aiResponse.ok) {
      const error = await aiResponse.text()
      throw new Error(`AI service failed: ${aiResponse.status} — ${error}`)
    }

    const enrichment = EnrichmentSchema.parse(await aiResponse.json())

    // One transaction: either everything is saved, or nothing is.
    await prisma.$transaction(async tx => {
      const data = {
        category: enrichment.category,
        summary: enrichment.summary,
        viabilityNote: enrichment.viabilityNote,
        phases: enrichment.phases,
        estimatedHours: enrichment.estimatedHours,
        nextSteps: enrichment.nextSteps,
        domainMeta: (enrichment.domainMeta ?? {}) as any,
      }
      await tx.enrichment.upsert({
        where: { ideaId },
        create: { ideaId, ...data },
        update: data,
      })

      if (enrichment.embedding && enrichment.embedding.length === 384) {
        const vectorLiteral = `[${enrichment.embedding.join(',')}]`
        await tx.$executeRaw`
          UPDATE "Idea" SET embedding = ${vectorLiteral}::vector WHERE id = ${ideaId}
        `
      }

      // Only move PENDING -> ENRICHED. Never overwrite a status the user chose.
      await tx.idea.updateMany({
        // FAILED too: a job can arrive late after queueing timed out
        where: { id: ideaId, status: { in: ['PENDING', 'FAILED'] } },
        data: { status: 'ENRICHED' },
      })
    })

    const savedEnrichment = await prisma.enrichment.findUnique({ where: { ideaId } })

    await cache.invalidateIdeas(userId)
    await cache.publishEnrichmentComplete(clerkId, ideaId, savedEnrichment)

    console.log(`[Worker] Enrichment complete for idea ${ideaId}`)
    return { success: true, ideaId }
  },
  { connection: redis, concurrency: 3 }
)

worker.on('completed', job => {
  console.log(`[Worker] Job ${job.id} completed`)
})

worker.on('failed', (job, err) => {
  console.log(`[Worker] Job ${job?.id} failed:`, err.message)
  if (job && job.attemptsMade >= (job.opts.attempts ?? 3)) {
    console.log(`[Worker] Job ${job.id} exhausted all retries`)
  }
})

worker.on('failed', async (job, err) => {
  console.log(`[Worker] Job ${job?.id} failed:`, err.message)
  if (!job) return

  const exhausted = retriesExhausted(job)
  if (!exhausted) return

  try {
    const { ideaId, userId, clerkId } = job.data
    await prisma.idea.updateMany({
      where: { id: ideaId, status: 'PENDING' },
      data: { status: 'FAILED' },
    })
    await cache.invalidateIdeas(userId)
    await cache.publishEnrichmentFailed(clerkId, ideaId)
    console.log(`[Worker] Idea ${ideaId} marked FAILED after ${job.attemptsMade} attempts`)
  } catch (e) {
    console.log('[Worker] Could not mark idea as FAILED:', e)
  }
})

console.log(`[Worker] Enrichment worker started, waiting for jobs...`)