'use client'
import { useEffect, useState } from 'react'
import { dom } from '@/lib/landingData'

const TITLE = 'Offline-first habit tracker'
const DUMP =
  'what if a habit tracker worked fully offline and synced later? i keep losing streaks when the train has no signal'

const RANK = { typing: 0, saved: 1, enriching: 2, done: 3 } as const
type Stage = keyof typeof RANK

export function HeroDemo() {
  const [reduced, setReduced] = useState(false)
  const [cycle, setCycle] = useState(0)
  const [stage, setStage] = useState<Stage>('done')
  const [titleLen, setTitleLen] = useState(TITLE.length)
  const [dumpLen, setDumpLen] = useState(DUMP.length)

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  useEffect(() => {
    // Show the finished result until the visitor asks to watch it
    if (reduced || cycle === 0) {
      setStage('done')
      setTitleLen(TITLE.length)
      setDumpLen(DUMP.length)
      return
    }

    let cancelled = false
    const timers: ReturnType<typeof setTimeout>[] = []
    const wait = (ms: number) =>
      new Promise<void>(resolve => {
        timers.push(setTimeout(resolve, ms))
      })

    ;(async () => {
      setStage('typing')
      setTitleLen(0)
      setDumpLen(0)
      await wait(500)

      for (let i = 1; i <= TITLE.length; i++) {
        await wait(45)
        if (cancelled) return
        setTitleLen(i)
      }
      await wait(250)
      for (let i = 2; i <= DUMP.length + 1; i += 2) {
        await wait(26)
        if (cancelled) return
        setDumpLen(Math.min(i, DUMP.length))
      }
      setDumpLen(DUMP.length)
      await wait(500)
      if (cancelled) return
      setStage('saved')
      await wait(900)
      if (cancelled) return
      setStage('enriching')
      await wait(1700)
      if (cancelled) return
      setStage('done')
    })()

    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
    }
  }, [cycle, reduced])

  const r = RANK[stage]
  const typingTitle = r === 0 && titleLen < TITLE.length
  const typingDump = r === 0 && titleLen === TITLE.length && dumpLen < DUMP.length

  return (
    <div
      className="relative"
      role="group"
      aria-label="Animated sample: a raw idea is saved, then enriched with a summary and plan, then linked to a related idea."
    >
      <div className="relative">
      {/* stacked-paper layers for a tactile feel */}
      <div aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface-2)]" />
      <div aria-hidden className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)]" />

      <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-2)] bg-[var(--surface)] shadow-[0_20px_50px_rgba(0,0,0,0.08)]">
        <div className="h-[3px]" style={{ background: dom('DEV', 'accent') }} />

        <div className="min-h-[430px] p-5">
          {/* domain pills */}
          <div className="mb-4 flex flex-wrap gap-1.5" aria-hidden>
            {['DEV', 'BUSINESS', 'LEARNING', 'LIFE'].map(d => {
              const on = d === 'DEV'
              return (
                <span
                  key={d}
                  className="rounded-full px-2.5 py-0.5 text-[10px]"
                  style={{
                    background: on ? dom(d, 'bg') : 'transparent',
                    color: on ? dom(d, 'text') : 'var(--text-3)',
                    border: on ? 'none' : '0.5px solid var(--border)',
                    fontWeight: on ? 500 : 400,
                  }}
                >
                  {d}
                </span>
              )
            })}
          </div>

          {/* title + raw dump */}
          <p className="font-display min-h-[28px] text-lg font-medium text-[var(--text-1)]">
            {titleLen === 0 ? (
              <span className="text-[var(--text-3)]">What&apos;s the idea?</span>
            ) : (
              TITLE.slice(0, titleLen)
            )}
            {typingTitle && <span className="caret ml-px inline-block h-[1em] w-[2px] translate-y-[2px] bg-[var(--em)]" />}
          </p>
          <p className="mt-2 min-h-[72px] text-[13px] leading-6 text-[var(--text-2)]">
            {DUMP.slice(0, dumpLen)}
            {typingDump && <span className="caret ml-px inline-block h-[1em] w-[2px] translate-y-[2px] bg-[var(--em)]" />}
          </p>

          {/* status */}
          <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3">
            <div className="text-[12px]">
              {r === 0 && <span className="text-[var(--text-3)]">Brain dump, no structure needed</span>}
              {r === 1 && (
                <span className="fade-up inline-flex items-center gap-2 text-[var(--em-text)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--em)]" />
                  Saved
                </span>
              )}
              {r === 2 && (
                <span className="fade-up inline-flex items-center gap-2 text-[var(--text-2)]">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F59E0B]" />
                  AI enrichment in progress...
                </span>
              )}
              {r === 3 && (
                <span className="fade-up inline-flex items-center gap-2 text-[var(--em-text)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--em)]" />
                  Enriched
                </span>
              )}
            </div>
            <span
              className="rounded-[var(--radius-sm)] px-3 py-1.5 text-[11px] font-medium transition-colors"
              style={{
                background: r >= 1 ? 'var(--em-light)' : 'var(--em)',
                color: r >= 1 ? 'var(--em-text)' : 'var(--bg)',
              }}
              aria-hidden
            >
              {r >= 1 ? 'Saved ✓' : 'Save idea'}
            </span>
          </div>

          {/* enrichment */}
          {r >= 3 && (
            <div className="fade-up mt-4 flex flex-col gap-3 border-l-2 border-[var(--em)] pl-3.5">
              <div className="flex flex-wrap gap-1.5">
                {['Local-first mobile app', '~60h'].map(t => (
                  <span key={t} className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-2)]">
                    {t}
                  </span>
                ))}
              </div>
              <p className="text-[12.5px] leading-6 text-[var(--text-2)]">
                A habit tracker that stores everything on the device and syncs later, so streaks never
                break from bad signal.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['MVP · 2 wks', 'V1 · 4 wks', 'V2 · 6 wks'].map(p => (
                  <span key={p} className="rounded-[var(--radius-sm)] border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-2)]">
                    {p}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-2)]">
                <span className="font-mono text-[var(--em-text)]">⚡ Live</span>{' '}
                Pushed to this page over WebSocket. No refresh.
              </p>
              <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-[11.5px] text-[var(--text-2)]">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dom('DEV', 'accent') }} />
                Related to &ldquo;Local-first sync engine&rdquo; · 82% similar
              </div>
            </div>
          )}
        </div>
      </div>

      </div>

      <div className="relative mt-5 flex items-center justify-between text-[11px] text-[var(--text-2)]">
        <span>Sample data. This is what the real app does.</span>
        {!reduced && (
          <button
            onClick={() => setCycle(c => c + 1)}
            className="underline-offset-2 hover:text-[var(--text-1)] hover:underline"
          >
            {cycle === 0 ? 'Play example' : 'Replay'}
          </button>
        )}
      </div>
    </div>
  )
}