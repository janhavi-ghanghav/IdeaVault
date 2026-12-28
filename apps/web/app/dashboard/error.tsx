'use client'
import { useEffect } from 'react'
import Link from 'next/link'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('[Dashboard Error]', error)
  }, [error])

  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
      <div className="text-center">
        <p className="text-xs font-mono text-[var(--text-2)] mb-2">Error</p>
        <h1 className="text-xl font-bold text-[var(--text-1)] mb-2">Dashboard failed to load</h1>
        <p className="text-sm text-[var(--text-2)] mb-6">
          Your ideas are safe. Try refreshing.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-4 py-2 bg-[var(--em)] text-[var(--bg)] text-sm rounded-lg hover:opacity-90"
          >
            Try again
          </button>
          <Link
            href="/"
            className="px-4 py-2 border border-[var(--border-2)] text-[var(--text-1)] text-sm rounded-lg hover:border-[var(--em)]"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  )
}