'use client'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import Link from 'next/link'
import {
  FEATURES,
  SAMPLE_FOCUS,
  SAMPLE_GRAPH,
  SAMPLE_IDEA,
  dom,
  type FeatureId,
} from '@/lib/landingData'

// ─── SM-2: same formula as apps/api/src/lib/sm2.ts (duplicated on purpose,
// the web app cannot import from the api app) ───────────────────────────────
interface SM2State { repetitions: number; easeFactor: number; interval: number }

function nextSM2(quality: number, s: SM2State): SM2State {
  if (quality < 3) {
    return { repetitions: 0, easeFactor: s.easeFactor, interval: 1 }
  }
  const interval =
    s.repetitions === 0 ? 1 : s.repetitions === 1 ? 6 : Math.round(s.interval * s.easeFactor)
  const ef = Math.max(
    1.3,
    s.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  )
  return { repetitions: s.repetitions + 1, easeFactor: ef, interval }
}

const QUALITY_LABELS = ['Blackout', 'Wrong', 'Familiar', 'Hard recall', 'Correct', 'Perfect']

// ─── Shell ───────────────────────────────────────────────────────────────────
export function FeatureShowcase() {
  const [active, setActive] = useState<FeatureId>('ideas')
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const feature = FEATURES.find(f => f.id === active)!

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']
    if (!keys.includes(e.key)) return
    e.preventDefault()
    const i = FEATURES.findIndex(f => f.id === active)
    const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1
    const next = FEATURES[(i + dir + FEATURES.length) % FEATURES.length]
    setActive(next.id)
    tabRefs.current[next.id]?.focus()
  }

  return (
    <div className="grid gap-4 md:grid-cols-[240px_1fr]">
      {/* Tabs */}
      <div
        role="tablist"
        aria-label="IdeaVault features"
        onKeyDown={onKeyDown}
        className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible"
      >
        {FEATURES.map(f => {
          const on = f.id === active
          return (
            <button
              key={f.id}
              ref={el => { tabRefs.current[f.id] = el }}
              role="tab"
              id={`tab-${f.id}`}
              aria-selected={on}
              aria-controls={`panel-${f.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(f.id)}
              className="shrink-0 rounded-[var(--radius-md)] border px-4 py-3 text-left transition-all duration-150 hover:-translate-y-px md:shrink"
              style={{
                borderColor: on ? dom(f.domain, 'accent') : 'var(--border)',
                background: on ? dom(f.domain, 'bg') : 'var(--surface)',
              }}
            >
              <span
                className="block text-[13px] font-medium"
                style={{ color: on ? dom(f.domain, 'text') : 'var(--text-1)' }}
              >
                {f.title}
              </span>
              <span className="mt-0.5 hidden text-[11px] leading-snug text-[var(--text-3)] md:block">
                {f.blurb}
              </span>
            </button>
          )
        })}
      </div>

      {/* Panel */}
      <div
        role="tabpanel"
        id={`panel-${feature.id}`}
        aria-labelledby={`tab-${feature.id}`}
        className="flex min-h-[440px] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="h-[3px]" style={{ background: dom(feature.domain, 'accent') }} />
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.8px] text-[var(--text-3)]">
            {feature.title} · sample data
          </span>
          <Link
            href={feature.href}
            className="rounded-[var(--radius-sm)] bg-[var(--em)] px-3 py-1.5 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
          >
            {feature.cta} →
          </Link>
        </div>
        <div className="flex-1 p-5">
          {active === 'ideas' && <IdeaPreview />}
          {active === 'graph' && <GraphPreview />}
          {active === 'focus' && <FocusPreview />}
          {active === 'goals' && <GoalsPreview />}
        </div>
      </div>
    </div>
  )
}

// ─── Ideas ───────────────────────────────────────────────────────────────────
function IdeaPreview() {
  const [phase, setPhase] = useState<'raw' | 'loading' | 'done'>('raw')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  const run = () => {
    setPhase('loading')
    timer.current = setTimeout(() => setPhase('done'), 1100)
  }
  const e = SAMPLE_IDEA.enrichment

  return (
    <div className="flex flex-col gap-4">
      <div>
        <span
          className="inline-flex rounded-full px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.8px]"
          style={{ background: dom(SAMPLE_IDEA.domain, 'bg'), color: dom(SAMPLE_IDEA.domain, 'text') }}
        >
          {SAMPLE_IDEA.domain}
        </span>
        <h3 className="font-display mt-2 text-lg font-medium text-[var(--text-1)]">
          {SAMPLE_IDEA.title}
        </h3>
        <p className="mt-1 text-[13px] leading-6 text-[var(--text-3)]">{SAMPLE_IDEA.rawDump}</p>
      </div>

      {phase === 'raw' && (
        <button
          onClick={run}
          className="self-start rounded-[var(--radius-sm)] border border-[var(--border-2)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-medium text-[var(--text-1)] transition-colors hover:border-[var(--em)]"
        >
          Simulate background enrichment
        </button>
      )}

      {phase === 'loading' && (
        <div className="flex items-center gap-2 text-xs text-[var(--text-3)]">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#F59E0B]" />
          AI enrichment in progress...
        </div>
      )}

      {phase === 'done' && (
        <div className="flex flex-col gap-3 border-l-2 pl-3.5" style={{ borderColor: 'var(--em)' }}>
          <div className="flex flex-wrap items-center gap-2">
            <Pill>{e.category}</Pill>
            <Pill>~{e.estimatedHours}h</Pill>
            <Pill tone="em">Enriched</Pill>
          </div>
          <Field label="Summary">{e.summary}</Field>
          <Field label="Viability">{e.viabilityNote}</Field>
          <div className="grid gap-2 sm:grid-cols-3">
            {e.phases.map(p => (
              <div key={p.phase} className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-2)] p-2.5">
                <p className="font-mono text-[10px] font-semibold text-[var(--text-2)]">
                  {p.phase} · {p.duration}
                </p>
                <p className="mt-1 text-[11px] leading-snug text-[var(--text-3)]">{p.description}</p>
              </div>
            ))}
          </div>
          <Field label="Next steps">
            <ul className="list-disc pl-4">
              {e.nextSteps.map(s => <li key={s}>{s}</li>)}
            </ul>
          </Field>
          <button
            onClick={() => setPhase('raw')}
            className="self-start text-[11px] text-[var(--text-3)] underline-offset-2 hover:underline"
          >
            Reset
          </button>
        </div>
      )}
    </div>
  )
}

// ─── Graph ───────────────────────────────────────────────────────────────────
function GraphPreview() {
  const [hover, setHover] = useState<string | null>(null)
  const nodes = SAMPLE_GRAPH.nodes
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]))
  const linked = new Set<string>()
  if (hover) {
    linked.add(hover)
    SAMPLE_GRAPH.edges.forEach(ed => {
      if (ed.s === hover) linked.add(ed.t)
      if (ed.t === hover) linked.add(ed.s)
    })
  }

  return (
    <div>
      <div
        className="rounded-[var(--radius-md)] border border-[var(--border)]"
        style={{
          backgroundImage: 'radial-gradient(var(--border-2) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        <svg viewBox="0 0 480 300" className="h-auto w-full" role="img" aria-label="Sample idea graph">
          {SAMPLE_GRAPH.edges.map(ed => {
            const a = byId[ed.s]
            const b = byId[ed.t]
            const hot = hover && (ed.s === hover || ed.t === hover)
            return (
              <g key={ed.s + ed.t}>
                <line
                  x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                  style={{
                    stroke: hot ? 'var(--em)' : 'var(--border-2)',
                    strokeWidth: 1 + (ed.sim - 60) / 12,
                    opacity: hover && !hot ? 0.2 : 0.8,
                    transition: 'all 0.15s',
                  }}
                />
                <text
                  x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4}
                  textAnchor="middle" fontSize="9"
                  style={{ fill: 'var(--text-3)', opacity: hover && !hot ? 0 : 1 }}
                >
                  {ed.sim}%
                </text>
              </g>
            )
          })}
          {nodes.map(n => {
            const dim = hover && !linked.has(n.id)
            return (
              <g
                key={n.id}
                tabIndex={0}
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(n.id)}
                onBlur={() => setHover(null)}
                style={{ cursor: 'pointer', opacity: dim ? 0.25 : 1, transition: 'opacity 0.15s', outline: 'none' }}
              >
                <circle cx={n.x} cy={n.y} r={n.id === 'a' ? 17 : 12} style={{ fill: dom(n.domain, 'accent'), stroke: 'var(--surface)', strokeWidth: 1.5 }} />
                <text x={n.x} y={n.y + (n.id === 'a' ? 31 : 26)} textAnchor="middle" fontSize="10" style={{ fill: 'var(--text-2)' }}>
                  {n.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-[var(--text-3)]">
        Hover a node. Links appear when cosine similarity between embeddings is above 65%. The
        isolated node has no close match yet.
      </p>
    </div>
  )
}

// ─── Focus ───────────────────────────────────────────────────────────────────
function FocusPreview() {
  const f = SAMPLE_FOCUS
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        <Pill>{f.hours}h available</Pill>
        <Pill>Energy {f.energy}/5 · {f.energyLabel}</Pill>
        <Pill>Leaning: {f.leaning}</Pill>
      </div>
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--em-light)] p-5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.8px] text-[var(--em-text)]">
          Your one thing this week
        </p>
        <div className="my-3 h-[3px] w-8 rounded-full bg-[var(--em)]" />
        <h3 className="font-display text-xl font-medium leading-snug text-[var(--text-1)]">{f.focus}</h3>
        <p className="mt-2 text-[13px] leading-6 text-[var(--text-2)]">{f.rationale}</p>
      </div>
      <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-2)] p-4">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.8px] text-[var(--text-3)]">
          Start with this today
        </p>
        <p className="mt-1.5 text-sm font-medium text-[var(--text-1)]">{f.firstAction}</p>
      </div>
    </div>
  )
}

// ─── Goals (real SM-2) ───────────────────────────────────────────────────────
function GoalsPreview() {
  const start: SM2State = { repetitions: 0, easeFactor: 2.5, interval: 1 }
  const [s, setS] = useState<SM2State>(start)
  const [last, setLast] = useState<number | null>(null)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="font-display text-lg font-medium text-[var(--text-1)]">Learn Rust ownership</h3>
        <p className="mt-1 text-[12px] text-[var(--text-3)]">
          Rate how well you recalled it. This runs the same SM-2 formula as the real app.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Next review" value={`in ${s.interval}d`} />
        <Stat label="Ease factor" value={s.easeFactor.toFixed(2)} />
        <Stat label="Reviews" value={String(s.repetitions)} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {QUALITY_LABELS.map((label, q) => {
          const fail = q < 3
          return (
            <button
              key={q}
              onClick={() => { setS(nextSM2(q, s)); setLast(q) }}
              className="rounded-[var(--radius-md)] border bg-[var(--surface)] px-2 py-2.5 text-center transition-colors hover:bg-[var(--surface-2)]"
              style={{ borderColor: fail ? '#fca5a5' : '#6ee7b7' }}
            >
              <span className="block text-base font-medium text-[var(--text-1)]">{q}</span>
              <span className="block text-[10px] text-[var(--text-3)]">{label}</span>
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-[var(--text-3)]">
        <span>
          {last === null
            ? 'Try 4 a few times, then try 1.'
            : last < 3
              ? 'Failed: interval resets to 1 day, ease factor unchanged.'
              : 'Passed: interval grows, ease factor adjusts.'}
        </span>
        <button
          onClick={() => { setS(start); setLast(null) }}
          className="underline-offset-2 hover:underline"
        >
          Reset
        </button>
      </div>
    </div>
  )
}

// ─── Small bits ──────────────────────────────────────────────────────────────
function Pill({ children, tone }: { children: React.ReactNode; tone?: 'em' }) {
  return (
    <span
      className="rounded-full border px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-2)]"
      style={{
        borderColor: tone === 'em' ? 'var(--em)' : 'var(--border)',
        background: tone === 'em' ? 'var(--em-light)' : 'var(--surface-2)',
        color: tone === 'em' ? 'var(--em-text)' : undefined,
      }}
    >
      {children}
    </span>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.8px] text-[var(--text-3)]">{label}</p>
      <div className="mt-1 text-[13px] leading-6 text-[var(--text-2)]">{children}</div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface-2)] p-3">
      <p className="font-mono text-[9px] uppercase tracking-[0.8px] text-[var(--text-3)]">{label}</p>
      <p className="mt-1 text-lg font-medium text-[var(--text-1)]">{value}</p>
    </div>
  )
}