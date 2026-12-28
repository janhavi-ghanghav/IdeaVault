import { FastifyInstance } from 'fastify'
import { prisma } from '../lib/prisma'
import { authenticate } from '../plugins/auth'
import { enrichmentQueue } from '../queue'
import { cache } from '../lib/cache'
import {redis} from '../queue'
import { CreateIdeaSchema, ListIdeasQuery, SearchSchema, UpdateIdeaSchema } from '../schemas/ideas'

import { checkRateLimit, RATE_LIMIT } from '../lib/rateLimit'
import { enqueueOrMarkFailed } from '../lib/enqueue'

export async function ideasRoutes(fastify: FastifyInstance) {

  fastify.get('/ideas', { preHandler: authenticate }, async (request, reply) => {
    const { cursor, limit, domain } = ListIdeasQuery.parse(request.query)
const take = limit
const isDefaultQuery = !cursor && !domain && take === 10

    if (isDefaultQuery) {
      const cached = await cache.getIdeas(request.userId)
      if (cached) {
        return reply.send(cached)
      }
    }

    const ideas = await prisma.idea.findMany({
      where: { userId: request.userId, ...(domain && { domain}) },
      include: { enrichment: true },
      take: take + 1,
      ...(cursor && { skip: 1, cursor: { id: cursor } }),
      orderBy: { createdAt: 'desc' },
    })
    const hasNextPage = ideas.length > take
    const data = hasNextPage ? ideas.slice(0, -1) : ideas
    const nextCursor = hasNextPage ? data[data.length - 1].id : null
    const result = { data, nextCursor, hasNextPage }
    if (isDefaultQuery) {
      await cache.setIdeas(request.userId, result)
    }
    return reply.send(result)
  })

  fastify.post('/ideas', { preHandler: authenticate }, async (request, reply) => {
          const { title, rawDump, domain } = CreateIdeaSchema.parse(request.body)
    if (!title || !rawDump || !domain) {
      return reply.status(400).send({ error: 'title, rawDump, and domain are required' })
    }

    const { allowed } = await checkRateLimit(redis, request.userId)

    if(!allowed){
      return reply.status(429).send({
        error: 'Rate limit exceeded',
        message: 'Maximum 10 AI enrichments per hour',
        retryAfter: RATE_LIMIT.windowSec
      })
    }
  
    const idea = await prisma.idea.create({
      data: { userId: request.userId, title, rawDump, domain: domain as any }
    })
    const user = await prisma.user.findUnique({
      where: { id: request.userId },
      select: { clerkId: true }
    })

    const queued = await enqueueOrMarkFailed(
      () => enrichmentQueue.add('enrich', {
      ideaId: idea.id,
      userId: idea.userId,
      clerkId: user!.clerkId,
      title,
      rawDump,
      domain,
    }),
      () => prisma.idea.updateMany({ where: { id: idea.id, status: 'PENDING' }, data: { status: 'FAILED' } })
    )
    await cache.invalidateIdeas(request.userId)

    console.log(`[API] Queued enrichment job for idea ${idea.id}`)
    // The idea is saved either way. A failed one shows a retry button.
    return reply.status(201).send({ ...idea, status: queued ? idea.status : 'FAILED', enrichment: null })
  })
    fastify.post('/ideas/:id/retry', { preHandler: authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const idea = await prisma.idea.findFirst({ where: { id, userId: request.userId } })
    if (!idea) return reply.status(404).send({ error: 'Idea not found' })
    if (idea.status !== 'FAILED') {
      return reply.status(409).send({ error: 'Only failed ideas can be retried' })
    }

    // Retries use the same hourly AI limit
    const { allowed } = await checkRateLimit(redis, request.userId)
    if (!allowed) {
      return reply.status(429).send({
        error: 'Rate limit exceeded',
        message: 'Maximum 10 AI enrichments per hour',
        retryAfter: RATE_LIMIT.windowSec,
      })
    }

    const user = await prisma.user.findUnique({
      where: { id: request.userId },
      select: { clerkId: true },
    })
    const updated = await prisma.idea.update({ where: { id }, data: { status: 'PENDING' } })

    const queued = await enqueueOrMarkFailed(
      () => enrichmentQueue.add('enrich', {
      ideaId: idea.id,
      userId: idea.userId,
      clerkId: user!.clerkId,
      title: idea.title,
      rawDump: idea.rawDump,
      domain: idea.domain,
    }),
      () => prisma.idea.updateMany({ where: { id: idea.id, status: 'PENDING' }, data: { status: 'FAILED' } })
    )
    await cache.invalidateIdeas(request.userId)

    if (!queued) {
      return reply.status(503).send({ error: 'Could not queue the idea. Please try again shortly.' })
    }
    return reply.send({ ...updated, enrichment: null })
  })
  fastify.get('/ideas/:id', { preHandler: authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const idea = await prisma.idea.findFirst({
      where: { id, userId: request.userId },
      include: { enrichment: true },
    })
    if (!idea) return reply.status(404).send({ error: 'Idea not found' })
    return reply.send(idea)
  })

  fastify.patch('/ideas/:id', { preHandler: authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const { title, status } = UpdateIdeaSchema.parse(request.body)
    const existing = await prisma.idea.findFirst({ where: { id, userId: request.userId } })
    if (!existing) return reply.status(404).send({ error: 'Idea not found' })
    const idea = await prisma.idea.update({
      where: { id },
      data: { ...(title && { title }), ...(status && { status: status as any }) }
    })
    await cache.invalidateIdeas(request.userId)
    return reply.send(idea)
  })

  fastify.delete('/ideas/:id', { preHandler: authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string }
    const existing = await prisma.idea.findFirst({ where: { id, userId: request.userId } })
    if (!existing) return reply.status(404).send({ error: 'Idea not found' })
    await prisma.idea.delete({ where: { id } })
    await cache.invalidateIdeas(request.userId)
    return reply.status(204).send()
  })

  fastify.get('/ideas/:id/similar', { preHandler: authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string }

    const idea = await prisma.idea.findFirst({
      where: { id, userId: request.userId }
    })
    if (!idea) return reply.status(404).send({ error: 'Idea not found' })

    const embeddingCheck = await prisma.$queryRaw<{ has_embedding: boolean }[]>`
      SELECT (embedding IS NOT NULL) AS has_embedding FROM "Idea" WHERE id = ${id}
    `
    if (!embeddingCheck[0]?.has_embedding) {
      return reply.send({ similar: [] })
    }

    const similar = await prisma.$queryRaw<{
      id: string
      title: string
      domain: string
      createdAt: Date
      similarity: number
    }[]>`
      SELECT
        i.id,
        i.title,
        i.domain,
        i."createdAt",
        1 - (i.embedding <=> (
          SELECT embedding FROM "Idea" WHERE id = ${id}
        )) AS similarity
      FROM "Idea" i
      WHERE
        i."userId" = ${request.userId}
        AND i.id != ${id}
        AND i.embedding IS NOT NULL
        AND 1 - (i.embedding <=> (
          SELECT embedding FROM "Idea" WHERE id = ${id}
        )) > 0.65
      ORDER BY similarity DESC
      LIMIT 3
    `

    return reply.send({ similar })
  })

  fastify.post('/ideas/search', { preHandler: authenticate }, async (request, reply) => {
const { query } = SearchSchema.parse(request.body) 
   if (!query?.trim()) return reply.status(400).send({ error: 'query is required' })

    const embedRes = await fetch(
      `${process.env.AI_WORKER_URL ?? 'http://localhost:8000'}/embed`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-worker-secret': process.env.AI_WORKER_SECRET ?? '' },
        body: JSON.stringify({ text: query }),
        signal: AbortSignal.timeout(10000),
      }
    )
    if (!embedRes.ok) return reply.status(500).send({ error: 'Embedding failed' })

    const { embedding } = await embedRes.json() as { embedding: number[] }
    const vectorLiteral = `[${embedding.join(',')}]`

    const results = await prisma.$queryRaw<{
      id: string
      title: string
      domain: string
      createdAt: Date
      similarity: number
    }[]>`
      SELECT
        i.id,
        i.title,
        i.domain,
        i."createdAt",
        1 - (i.embedding <=> ${vectorLiteral}::vector) AS similarity
      FROM "Idea" i
      WHERE
        i."userId" = ${request.userId}
        AND i.embedding IS NOT NULL
        AND 1 - (i.embedding <=> ${vectorLiteral}::vector) > 0.65
      ORDER BY similarity DESC
      LIMIT 10
    `

    return reply.send({ results })
  })
}
