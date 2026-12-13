import { describe, it, expect } from 'vitest'
import { CreateIdeaSchema, ListIdeasQuery, CheckinSchema } from './ideas'

describe('idea schemas', () => {
  it('rejects an unknown domain', () => {
    const r = CreateIdeaSchema.safeParse({ title: 'a', rawDump: 'b', domain: 'NOPE' })
    expect(r.success).toBe(false)
  })

  it('trims and accepts a valid idea', () => {
    const r = CreateIdeaSchema.parse({ title: '  hi  ', rawDump: 'text', domain: 'DEV' })
    expect(r.title).toBe('hi')
  })

  it('caps list limit at 50 and defaults to 10', () => {
    expect(ListIdeasQuery.safeParse({ limit: '500' }).success).toBe(false)
    expect(ListIdeasQuery.parse({}).limit).toBe(10)
  })

  it('rejects out-of-range check-in values', () => {
    expect(CheckinSchema.safeParse({ availableHours: 0, energyLevel: 3 }).success).toBe(false)
    expect(CheckinSchema.safeParse({ availableHours: 10, energyLevel: 9 }).success).toBe(false)
  })
})