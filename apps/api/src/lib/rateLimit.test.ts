import { describe, it, expect } from 'vitest'
import { checkRateLimit } from './rateLimit'

const returning = (count: number) => ({ eval: async () => count })

describe('checkRateLimit', () => {
  it('allows the tenth request and blocks the eleventh', async () => {
    expect((await checkRateLimit(returning(10), 'u')).allowed).toBe(true)
    expect((await checkRateLimit(returning(11), 'u')).allowed).toBe(false)
  })

  it('allows the request when Redis is down', async () => {
    const down = { eval: async () => { throw new Error('down') } }
    expect((await checkRateLimit(down, 'u')).allowed).toBe(true)
  })
})
