import { withTimeout } from './timeout'
import { redis } from '../queue'
import IORedis from 'ioredis'

//separate connection for pub/sub
export const subscriber = new IORedis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    maxRetriesPerRequest: null
}
)

const TTL = {
    IDEAS_LIST: 60 * 5
}

export const cache = {
    // Get ideas list for a user
    // The cache is optional: a Redis problem must not break a request
    async getIdeas(userId: string) {
        try {
            const cached = await withTimeout(redis.get(`ideas:${userId}`), 500)
            return cached ? JSON.parse(cached) : null
        } catch {
            return null
        }
    },

    async setIdeas(userId: string, data: any) {
        await withTimeout(redis.setex(`ideas:${userId}`, TTL.IDEAS_LIST, JSON.stringify(data)), 500).catch(() => {})
    },

    async invalidateIdeas(userId: string) {
        await withTimeout(redis.del(`ideas:${userId}`), 500).catch(() => {})
    },

    async publishEnrichmentComplete(clerkId: string, ideaId: string, enrichment: any) {
        const payload = JSON.stringify({ clerkId, ideaId, enrichment })
        await redis.publish('enrichment:complete', payload)
        console.log(`[PubSub] Published enrichment:complete for idea ${ideaId}`)
    },

    // Publish goals due for review event
    async publishGoalsDue(clerkId: string, goals: any[]) {
        const payload = JSON.stringify({ clerkId, goals })
        await redis.publish('goals:due', payload)
        console.log(`[PubSub] Published goals:due for user ${clerkId} — ${goals.length} goals`)
    },
        // Publish enrichment failed event
    async publishEnrichmentFailed(clerkId: string, ideaId: string) {
        await redis.publish('enrichment:failed', JSON.stringify({ clerkId, ideaId }))
        console.log(`[PubSub] Published enrichment:failed for idea ${ideaId}`)
    }
}