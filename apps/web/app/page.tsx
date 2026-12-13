import Link from 'next/link'
import { auth } from '@clerk/nextjs/server'
import { ThemeToggle } from '@/components/ThemeToggle'
import { FeatureShowcase } from '@/components/FeatureShowcase'
import { LandingFaq } from '@/components/LandingFaq'
import { DEMO_VIDEO, FEATURES, PIPELINE, PROBLEMS, SOLUTIONS, STACK, dom } from '@/lib/landingData'

const btnPrimary =
  'inline-flex items-center rounded-[var(--radius-md)] bg-[var(--em)] px-5 py-2.5 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90'
const btnGhost =
  'inline-flex items-center rounded-[var(--radius-md)] border border-[var(--border-2)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-1)] transition-colors hover:border-[var(--em)]'

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.7px] text-[var(--text-3)]">
      {children}
    </p>
  )
}

export default async function Home() {
  const { userId } = await auth()
  const signedIn = !!userId

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-1)]">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface-card)]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link href="/" className="font-display text-[15px] font-medium tracking-tight">
            IdeaVault
          </Link>
          <nav className="hidden items-center gap-5 text-[13px] text-[var(--text-2)] sm:flex">
            <a href="#showcase" className="hover:text-[var(--text-1)]">Features</a>
            <a href="#architecture" className="hover:text-[var(--text-1)]">Architecture</a>
            <a href="#faq" className="hover:text-[var(--text-1)]">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {signedIn ? (
              <Link href="/dashboard" className="rounded-[var(--radius-sm)] bg-[var(--em)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg)]">
                Dashboard
              </Link>
            ) : (
              <Link href="/sign-in" className="rounded-[var(--radius-sm)] border border-[var(--border-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-1)] hover:border-[var(--em)]">
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5">
        {/* Hero */}
        <section className="relative py-16 sm:py-24">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[-20px] top-0 h-full"
            style={{
              backgroundImage: 'radial-gradient(var(--border-2) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              maskImage: 'linear-gradient(to bottom, black 30%, transparent)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 30%, transparent)',
              opacity: 0.6,
            }}
          />
          <div className="relative max-w-2xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.8px] text-[var(--text-2)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--em)]" />
              Personal Clarity OS
            </p>
            <h1 className="font-display text-4xl font-medium leading-[1.08] tracking-[-1.2px] sm:text-5xl">
              Dump the idea.
              <br />
              Clarity shows up later.
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-7 text-[var(--text-2)]">
              IdeaVault saves your raw thoughts instantly, enriches them in the background,
              links related ideas by meaning, and tells you the one thing to work on this week.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={signedIn ? '/dashboard' : '/sign-up'} className={btnPrimary}>
                {signedIn ? 'Open your dashboard' : 'Get started'}
              </Link>
              <a href="#architecture" className={btnGhost}>See how it works</a>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {STACK.map(s => (
                <span key={s} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-3)]">
                  {s}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Showcase */}
        <section id="showcase" className="scroll-mt-20 pb-20">
          <SectionLabel>Try the four features</SectionLabel>
          <h2 className="font-display mb-6 text-2xl font-medium tracking-tight">
            Click through. Then open the real thing.
          </h2>
          <FeatureShowcase />
        </section>

        {/* Problem / Solution */}
        <section className="pb-20">
          <SectionLabel>Why it exists</SectionLabel>
          <div className="grid gap-3">
            {PROBLEMS.map((problem, i) => (
              <div key={problem} className="grid overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] sm:grid-cols-2">
                <div className="bg-[var(--surface-2)] p-4 text-[13px] leading-6 text-[var(--text-3)]">
                  <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.7px]">Problem</span>
                  {problem}
                </div>
                <div className="border-t border-[var(--border)] bg-[var(--surface)] p-4 text-[13px] leading-6 text-[var(--text-1)] sm:border-l sm:border-t-0">
                  <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.7px] text-[var(--em-text)]">Fix</span>
                  {SOLUTIONS[i]}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Architecture + video */}
        <section id="architecture" className="scroll-mt-20 pb-20">
          <SectionLabel>Architecture &amp; demo</SectionLabel>
          <h2 className="font-display mb-6 text-2xl font-medium tracking-tight">{DEMO_VIDEO.title}</h2>
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            {/* Frame: a real link, not a fake player */}
            <a
              href={DEMO_VIDEO.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${DEMO_VIDEO.ctaLabel} (opens in a new tab)`}
              className="group block overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-2)] hover:shadow-lg"
            >
              <div
                className="relative p-5"
                style={{
                  backgroundImage: 'radial-gradient(var(--border-2) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[var(--em)] px-3 py-1 text-[11px] font-medium text-[var(--bg)]">
                    <svg width="9" height="10" viewBox="0 0 9 10" aria-hidden><path d="M0 0l9 5-9 5z" fill="currentColor" /></svg>
                    Video walkthrough
                  </span>
                  <div className="flex gap-1.5">
                    {DEMO_VIDEO.tags.map(t => (
                      <span key={t} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[9px] text-[var(--text-2)]">{t}</span>
                    ))}
                    {DEMO_VIDEO.duration && (
                      <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[9px] text-[var(--text-2)]">{DEMO_VIDEO.duration}</span>
                    )}
                  </div>
                </div>
                <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PIPELINE.map((p, i) => (
                    <li key={p.label} className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-3">
                      <p className="font-mono text-[9px] text-[var(--text-3)]">0{i + 1}</p>
                      <p className="mt-0.5 text-[13px] font-medium text-[var(--text-1)]">{p.label}</p>
                      <p className="text-[10px] text-[var(--text-3)]">{p.sub}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </a>

            <div className="flex flex-col justify-between gap-5">
              <div>
                <p className="text-[14px] leading-7 text-[var(--text-2)]">{DEMO_VIDEO.subtitle}</p>
                <p className="mb-2 mt-5 font-mono text-[10px] uppercase tracking-[0.8px] text-[var(--text-3)]">What it covers</p>
                <ul className="flex flex-col gap-2">
                  {DEMO_VIDEO.highlights.map(h => (
                    <li key={h} className="flex gap-2 text-[13px] leading-6 text-[var(--text-2)]">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--em)]" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
              <a href={DEMO_VIDEO.url} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} justify-center`}>
                {DEMO_VIDEO.ctaLabel} →
              </a>
            </div>
          </div>
        </section>

        {/* Feature cards: direct links */}
        <section className="pb-20">
          <SectionLabel>Jump straight in</SectionLabel>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(f => (
              <Link
                key={f.id}
                href={f.href}
                className="group overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-2)] hover:shadow-md"
              >
                <div className="h-[3px]" style={{ background: dom(f.domain, 'accent') }} />
                <div className="p-4">
                  <h3 className="font-display text-[15px] font-medium text-[var(--text-1)]">{f.title}</h3>
                  <p className="mt-1.5 text-[12px] leading-5 text-[var(--text-3)]">{f.blurb}</p>
                  <p className="mt-4 font-mono text-[10px] text-[var(--text-2)] transition-colors group-hover:text-[var(--em)]">
                    {f.href} →
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 pb-20">
          <SectionLabel>FAQ</SectionLabel>
          <h2 className="font-display mb-6 text-2xl font-medium tracking-tight">Straight answers</h2>
          <LandingFaq />
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-[12px] text-[var(--text-3)]">
          <p>Built by Janhavi</p>
          <div className="flex gap-4">
            <a href="https://github.com/quynx-dot" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--text-1)]">GitHub</a>
            <a href="https://linkedin.com/in/janhavi-ghanghav" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--text-1)]">LinkedIn</a>
          </div>
        </div>
      </footer>
    </div>
  )
}