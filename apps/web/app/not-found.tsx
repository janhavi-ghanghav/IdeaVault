import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
      <div className="text-center">
        <p className="text-xs font-mono text-[var(--text-2)] mb-2">404</p>
        <h1 className="text-xl font-bold text-[var(--text-1)] mb-2">Page not found</h1>
        <p className="text-sm text-[var(--text-2)] mb-6">
          This page doesn't exist or was moved.
        </p>
        <Link
          href="/"
          className="px-4 py-2 bg-[var(--em)] text-[var(--bg)] text-sm rounded-lg hover:opacity-90"
        >
          Go home
        </Link>
      </div>
    </div>
  )
}