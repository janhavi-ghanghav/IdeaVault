import { describe, it, expect, vi } from 'vitest'
import { enqueueOrMarkFailed } from './enqueue'

describe('enqueueOrMarkFailed', () => {
  it('leaves the idea alone when queueing works', async () => {
    const markFailed = vi.fn(async () => {})
    expect(await enqueueOrMarkFailed(async () => {}, markFailed)).toBe(true)
    expect(markFailed).not.toHaveBeenCalled()
  })

  it('marks the idea failed when the queue rejects', async () => {
    const markFailed = vi.fn(async () => {})
    const add = async () => { throw new Error('queue down') }
    expect(await enqueueOrMarkFailed(add, markFailed)).toBe(false)
    expect(markFailed).toHaveBeenCalledOnce()
  })

  it('marks the idea failed when the queue never answers', async () => {
    const markFailed = vi.fn(async () => {})
    const add = () => new Promise(() => {})
    expect(await enqueueOrMarkFailed(add, markFailed, 20)).toBe(false)
    expect(markFailed).toHaveBeenCalledOnce()
  })
})
