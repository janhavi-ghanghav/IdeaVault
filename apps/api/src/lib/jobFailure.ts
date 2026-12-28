interface FailedJob {
  attemptsMade: number
  opts: { attempts?: number }
}

// True once BullMQ has no retries left
export function retriesExhausted(job: FailedJob): boolean {
  return job.attemptsMade >= (job.opts.attempts ?? 3)
}
