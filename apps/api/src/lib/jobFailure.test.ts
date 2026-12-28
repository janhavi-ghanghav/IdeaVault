import { describe, it, expect } from 'vitest'
import { retriesExhausted } from './jobFailure'

describe('retriesExhausted', () => {
  it('is false while retries remain', () => {
    expect(retriesExhausted({ attemptsMade: 2, opts: { attempts: 3 } })).toBe(false)
  })

  it('is true after the last attempt', () => {
    expect(retriesExhausted({ attemptsMade: 3, opts: { attempts: 3 } })).toBe(true)
  })
})
