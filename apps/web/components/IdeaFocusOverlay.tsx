'use client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Idea } from '@idea-vault/types'
import { useApi } from '@/hooks/useApi'
import { useApiError } from '@/hooks/useApiError'
import { getDomain } from '@/lib/domainConfig'
import { ErrorBanner } from './ErrorBanner'

interface Props {
  idea: Idea
  onClose: () => void
  onDelete: (id: string) => void | Promise<void>
  onStatusChange: (id: string, status: string) => void
  onRetry?: (id: string) => void | Promise<void>
  onOpenIdea?: (id: string) => void | Promise<void>
}

interface Similar { id: string; title: string; domain: string; similarity: number }

const CYCLE = ['ACTIVE', 'PARKED', 'ARCHIVED'] as const

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  PARKED: 'bg-sky-500/10 text-sky-500 border-sky-500/20',
  ARCHIVED: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
  PENDING: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  ENRICHED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
  FAILED: 'bg-red-500/10 text-red-500 border-red-500/20',
}

export function IdeaFocusOverlay({
  idea, onClose, onDelete, onStatusChange, onRetry, onOpenIdea,
}: Props) {
  const api = useApi()
  const { error, handleError, clearError } = useApiError()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [similar, setSimilar] = useState<Similar[]>([])

  const dialogRef = useRef<HTMLDivElement>(null)

  // Move focus into the popup, and give it back to the card on close
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    dialogRef.current?.focus()
    return () => previous?.focus()
  }, [])

  const keepFocusInside = (ev: React.KeyboardEvent) => {
    if (ev.key !== 'Tab') return
    const items = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), a[href], input, textarea, select'
    )
    if (!items?.length) return
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (ev.shiftKey && (active === first || active === dialogRef.current)) {
      ev.preventDefault()
      last.focus()
    } else if (!ev.shiftKey && active === last) {
      ev.preventDefault()
      first.focus()
    }
  }

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [onClose])

  useEffect(() => {
    if (!api.isLoaded || !api.isSignedIn) return
    let cancelled = false
    setSimilar([])
    api.getSimilar(idea.id)
      .then((r: { similar?: Similar[] }) => { if (!cancelled) setSimilar(r.similar ?? []) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [idea.id, api.isLoaded, api.isSignedIn])

  const e = idea.enrichment
  const phases = Array.isArray(e?.phases) ? (e!.phases as any[]) : []
  const steps = Array.isArray(e?.nextSteps) ? (e!.nextSteps as any[]) : []
  const meta =
    e?.domainMeta && typeof e.domainMeta === 'object'
      ? Object.entries(e.domainMeta as Record<string, unknown>)
      : []
  const domain = getDomain(idea.domain)

  return (
    <div
      onClick={ev => { if (ev.target === ev.currentTarget) onClose() }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xl sm:p-6"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        role="dialog"
        aria-modal="true"
        aria-label={idea.title}
        className="relative flex max-h-[88vh] w-full max-w-[900px] flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] shadow-[0_32px_80px_rgba(0,0,0,0.25)] md:flex-row"
      >
        {/* LEFT: the idea */}
        <div className="themed-scrollbar flex flex-[55] flex-col gap-5 overflow-y-auto border-[var(--border)] p-6 md:border-r">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div
                className="mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1"
                style={{ background: domain.bg }}
              >
                <div className="h-1.5 w-1.5 rounded-full" style={{ background: domain.accent }} />
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.8px]" style={{ color: domain.text }}>
                  {idea.domain}
                </span>
              </div>
              <h1 className="font-display mb-2 text-[24px] font-medium leading-[1.15] tracking-[-0.6px] text-[var(--text-1)]">
                {idea.title}
              </h1>
              <p className="font-mono text-[11px] text-[var(--text-2)]">
                {new Date(idea.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-2)] transition-colors hover:text-[var(--text-1)]"
            >
              ✕
            </button>
          </div>

          <Card>
            <SectionTitle>Raw capture</SectionTitle>
            <p className="whitespace-pre-wrap text-sm leading-7 text-[var(--text-2)]">{idea.rawDump}</p>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[idea.status] ?? STATUS_STYLES.PENDING}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {idea.status}
              </span>
              <div className="flex items-center gap-2">
                {CYCLE.map(status => (
                  <button
                    key={status}
                    onClick={() => onStatusChange(idea.id, status)}
                    aria-pressed={idea.status === status}
                    className={`rounded-[var(--radius-sm)] border px-2.5 py-1 text-xs font-medium text-[var(--text-1)] ${idea.status === status ? 'border-[var(--em)] bg-[var(--em-light)]' : 'border-[var(--border)] bg-[var(--surface-2)]'}`}
                  >
                    {status.charAt(0) + status.slice(1).toLowerCase()}
                  </button>
                ))}
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  aria-label="Delete idea"
                  className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-red-500/20 bg-red-500/5 text-red-500 transition-all hover:border-red-500/40 hover:bg-red-500/10"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" /></svg>
                </button>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT: AI output */}
        <div className="themed-scrollbar flex flex-[45] flex-col gap-3 overflow-y-auto bg-[var(--surface-2)] p-5">
          {e ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                <Chip>{e.category}</Chip>
                {e.estimatedHours ? <Chip>~{e.estimatedHours}h</Chip> : null}
              </div>

              <Card>
                <SectionTitle>Summary</SectionTitle>
                <p className="text-[13px] leading-6 text-[var(--text-2)]">{e.summary}</p>
              </Card>

              <Card>
                <SectionTitle>Viability</SectionTitle>
                <p className="text-[13px] leading-6 text-[var(--text-2)]">{e.viabilityNote}</p>
              </Card>

              {phases.length > 0 && (
                <Card>
                  <SectionTitle>Phases</SectionTitle>
                  <div className="flex flex-col gap-2.5">
                    {phases.map((p, i) => (
                      <div key={i} className="border-l-2 pl-3" style={{ borderColor: domain.accent }}>
                        <p className="font-mono text-[10px] font-semibold text-[var(--text-1)]">
                          {p?.phase}{p?.duration ? ` · ${p.duration}` : ''}
                        </p>
                        <p className="text-[12px] leading-5 text-[var(--text-2)]">{p?.description}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {steps.length > 0 && (
                <Card>
                  <SectionTitle>Next steps</SectionTitle>
                  <ol className="list-decimal pl-4 text-[13px] leading-6 text-[var(--text-2)]">
                    {steps.map((s, i) => <li key={i}>{String(s)}</li>)}
                  </ol>
                </Card>
              )}

              {meta.length > 0 && (
                <Card>
                  <SectionTitle>Insights</SectionTitle>
                  <div className="flex flex-col gap-2">
                    {meta.map(([k, v]) => (
                      <div key={k}>
                        <p className="font-mono text-[9px] uppercase tracking-[0.6px] text-[var(--text-2)]">{k.replace(/_/g, ' ')}</p>
                        <p className="text-[13px] leading-6 text-[var(--text-1)]">{String(v)}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </>
          ) : idea.status === 'FAILED' ? (
            <Card>
              <SectionTitle>AI insight</SectionTitle>
              <p className="text-[13px] text-red-500">Enrichment failed.</p>
              {onRetry && (
                <button
                  onClick={() => onRetry(idea.id)}
                  className="mt-3 rounded-[var(--radius-sm)] bg-[var(--em)] px-3 py-1.5 text-xs font-medium text-[var(--bg)]"
                >
                  Retry enrichment
                </button>
              )}
            </Card>
          ) : (
            <Card>
              <SectionTitle>AI insight</SectionTitle>
              <p className="text-[13px] italic text-[var(--text-2)]">Enrichment in progress...</p>
            </Card>
          )}

          {similar.length > 0 && (
            <Card>
              <SectionTitle>Similar ideas</SectionTitle>
              <div className="flex flex-col gap-1.5">
                {similar.map(s => (
                  <button
                    key={s.id}
                    onClick={() => onOpenIdea?.(s.id)}
                    disabled={!onOpenIdea}
                    className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-left transition-colors hover:border-[var(--em)] disabled:cursor-default"
                  >
                    <span className="truncate text-[12.5px] text-[var(--text-1)]">{s.title}</span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--em-text)]">
                      {Math.round(Number(s.similarity) * 100)}%
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>

        {showDeleteConfirm && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-[var(--text-1)]">Delete idea?</h3>
              <p className="mt-2 text-sm text-[var(--text-2)]">This action cannot be undone.</p>
              {error && (
                <div style={{ marginTop: 12 }}>
                  <ErrorBanner error={error} onDismiss={clearError} />
                </div>
              )}
              <div className="mt-6 flex justify-end gap-2">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="rounded-[var(--radius-md)] border border-[var(--border)] px-4 py-2 text-sm text-[var(--text-2)] hover:bg-[var(--surface-2)]"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    clearError()
                    try {
                      await onDelete(idea.id)
                      onClose()
                    } catch (err) {
                      handleError(err)
                    }
                  }}
                  className="rounded-[var(--radius-md)] bg-red-500 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] px-[18px] py-4">
      {children}
    </div>
  )
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <p className="mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.8px] text-[var(--text-2)]">
      {children}
    </p>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-2)]">
      {children}
    </span>
  )
}