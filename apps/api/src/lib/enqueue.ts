import { withTimeout } from './timeout'

// Returns false if the job could not be queued, after marking the idea as failed
export async function enqueueOrMarkFailed(
  add: () => Promise<unknown>,
  markFailed: () => Promise<unknown>,
  timeoutMs = 3000
): Promise<boolean> {
  try {
    await withTimeout(add(), timeoutMs)
    return true
  } catch (err) {
    console.error('[Queue] Could not queue enrichment:', err)
    await markFailed()
    return false
  }
}
