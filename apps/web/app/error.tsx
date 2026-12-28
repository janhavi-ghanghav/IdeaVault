'use client'
import { useEffect } from 'react'
import Link from 'next/link'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[Error Boundary]', error)
  }, [error])

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
      <div className="text-center">
        <p className="text-xs font-mono text-[var(--text-2)] mb-2">500</p>
        <h1 className="text-xl font-bold text-[var(--text-1)] mb-2">Something went wrong</h1>
        <p className="text-sm text-[var(--text-2)] mb-6">
          An unexpected error occurred. It has been logged.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-4 py-2 bg-[var(--em)] text-[var(--bg)] text-sm rounded-lg hover:opacity-90"
          >
            Try again
          </button>
          <Link
            href="/dashboard"
            className="px-4 py-2 border border-[var(--border-2)] text-[var(--text-1)] text-sm rounded-lg hover:border-[var(--em)]"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}