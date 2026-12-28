// Redis commands wait for a reconnect when Redis is down, so give up after a limit
export function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms}ms`)), ms)
  })
  return Promise.race([work, limit]).finally(() => clearTimeout(timer))
}
