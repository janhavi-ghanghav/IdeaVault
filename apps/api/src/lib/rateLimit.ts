import { withTimeout } from './timeout'

export const RATE_LIMIT = { max: 10, windowSec: 3600 }

// One script, so the count and its expiry cannot be separated by a crash.
// The TTL check also repairs a key that was left without an expiry.
export const RATE_LIMIT_SCRIPT = `
local count = redis.call('INCR', KEYS[1])
if count == 1 or redis.call('TTL', KEYS[1]) < 0 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return count
`

interface ScriptRunner {
  eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<unknown>
}

export async function checkRateLimit(client: ScriptRunner, userId: string, timeoutMs = 1000) {
  try {
    const count = Number(await withTimeout(
      client.eval(RATE_LIMIT_SCRIPT, 1, `ratelimit:enrichment:${userId}`, RATE_LIMIT.windowSec),
      timeoutMs
    ))
    return { allowed: count <= RATE_LIMIT.max }
  } catch (err) {
    // Let the idea be saved when Redis is down
    console.error('[RateLimit] Redis unavailable:', err)
    return { allowed: true }
  }
}
