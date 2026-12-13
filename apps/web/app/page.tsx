import Link from 'next/link'
import { auth } from '@clerk/nextjs/server'
import { ThemeToggle } from '@/components/ThemeToggle'
import { HeroDemo } from '@/components/HeroDemo'
import { FeatureShowcase } from '@/components/FeatureShowcase'
import { LandingFaq } from '@/components/LandingFaq'
import { DEMO_VIDEO, PIPELINE, SCREENSHOTS, STACK, STEPS, dom } from '@/lib/landingData'

const btnPrimary =
  'inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--em)] px-5 py-2.5 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90'
const btnGhost =
  'inline-flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--border-2)] bg-[var(--surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-1)] transition-colors hover:border-[var(--em)]'

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.7px] text-[var(--text-2)]">
      {children}
    </p>
  )
}

export default async function Home() {
  const { userId } = await auth()
  const signedIn = !!userId
  const startHref = signedIn ? '/dashboard' : '/sign-up'
  const startLabel = signedIn ? 'Open your dashboard' : 'Get started'

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text-1)]">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface-card)]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link href="/" className="font-display text-[15px] font-medium tracking-tight">
            IdeaVault
          </Link>
          <nav className="hidden items-center gap-5 text-[13px] text-[var(--text-2)] sm:flex">
            <a href="#features" className="hover:text-[var(--text-1)]">Features</a>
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
        {/* Hero: copy left, live demo right */}
        <section className="relative grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1fr_1.05fr]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[-20px] top-0 h-full"
            style={{
              backgroundImage: 'radial-gradient(var(--border-2) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              maskImage: 'linear-gradient(to bottom, black 20%, transparent)',
              WebkitMaskImage: 'linear-gradient(to bottom, black 20%, transparent)',
              opacity: 0.5,
            }}
          />

          <div className="fade-up relative">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.8px] text-[var(--text-2)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--em)]" />
              Personal Clarity OS
            </p>
            <h1 className="font-display text-4xl font-medium leading-[1.08] tracking-[-1.2px] sm:text-5xl">
              Your messy ideas, turned into plans.
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-[var(--text-2)]">
              Paste a half-formed thought. IdeaVault saves it instantly, then adds a summary, a rough
              plan and next steps in the background, and links it to ideas you already have.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={startHref} className={btnPrimary}>{startLabel}</Link>
              <a href="#architecture" className={btnGhost}>Watch walkthrough</a>
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {STACK.map(s => (
                <span key={s} className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-2)]">
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="relative pr-3 pb-3">
            <HeroDemo />
          </div>
        </section>

        {/* Four things it does (also direct links) */}
        <section id="features" className="scroll-mt-20 pb-20">
          <SectionLabel>What it does</SectionLabel>
          <h2 className="font-display mb-6 text-2xl font-medium tracking-tight">
            Four things, in the order you need them.
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(s => (
              <Link
                key={s.n}
                href={s.href}
                className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--border-2)] hover:shadow-lg"
              >
                <div className="h-[3px]" style={{ background: dom(s.domain, 'accent') }} />
                <div className="flex flex-1 flex-col p-4">
                  <p className="font-mono text-[10px]" style={{ color: dom(s.domain, 'text') }}>{s.n}</p>
                  <h3 className="font-display mt-1 text-[16px] font-medium text-[var(--text-1)]">{s.title}</h3>
                  <p className="mt-2 flex-1 text-[12.5px] leading-6 text-[var(--text-2)]">{s.text}</p>
                  <p className="mt-4 font-mono text-[10px] text-[var(--text-2)] transition-colors group-hover:text-[var(--em)]">
                    {s.open} →
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Interactive showcase */}
        <section id="showcase" className="scroll-mt-20 pb-20">
          <SectionLabel>Try it</SectionLabel>
          <h2 className="font-display mb-6 text-2xl font-medium tracking-tight">
            Click through. Then open the real thing.
          </h2>
          <FeatureShowcase />
        </section>

        {/* Real screenshots: hidden until you add some in landingData.ts */}
        {SCREENSHOTS.length > 0 && (
          <section className="pb-20">
            <SectionLabel>In the real app</SectionLabel>
            <div className="grid gap-4 md:grid-cols-2">
              {SCREENSHOTS.map(s => (
                <figure key={s.src} className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
                  <div className="flex items-center gap-1.5 border-b border-[var(--border)] bg-[var(--surface-2)] px-3 py-2" aria-hidden>
                    <span className="h-2 w-2 rounded-full bg-[var(--border-2)]" />
                    <span className="h-2 w-2 rounded-full bg-[var(--border-2)]" />
                    <span className="h-2 w-2 rounded-full bg-[var(--border-2)]" />
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.src} alt={s.alt} className="block h-auto w-full" loading="lazy" />
                  <figcaption className="px-4 py-3 text-[12px] text-[var(--text-2)]">{s.caption}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        )}

        {/* Architecture + video */}
        <section id="architecture" className="scroll-mt-20 pb-20">
          <SectionLabel>Architecture &amp; demo</SectionLabel>
          <h2 className="font-display mb-6 text-2xl font-medium tracking-tight">{DEMO_VIDEO.title}</h2>
          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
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
                      <p className="text-[10px] text-[var(--text-2)]">{p.sub}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </a>

            <div className="flex flex-col justify-between gap-5">
              <div>
                <p className="text-[14px] leading-7 text-[var(--text-2)]">{DEMO_VIDEO.subtitle}</p>
                <p className="mb-2 mt-5 font-mono text-[10px] uppercase tracking-[0.8px] text-[var(--text-2)]">What it covers</p>
                <ul className="flex flex-col gap-2">
                  {DEMO_VIDEO.highlights.map(h => (
                    <li key={h} className="flex gap-2 text-[13px] leading-6 text-[var(--text-2)]">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[var(--em)]" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
              <a href={DEMO_VIDEO.url} target="_blank" rel="noopener noreferrer" className={btnPrimary}>
                {DEMO_VIDEO.ctaLabel} →
              </a>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 pb-20">
          <SectionLabel>FAQ</SectionLabel>
          <h2 className="font-display mb-6 text-2xl font-medium tracking-tight">Straight answers</h2>
          <LandingFaq />
        </section>

        {/* Final CTA */}
        <section className="pb-20">
          <div
            className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] px-6 py-10 text-center"
            style={{
              backgroundImage: 'radial-gradient(var(--border-2) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          >
            <h2 className="font-display text-2xl font-medium tracking-tight">Got an idea in your head right now?</h2>
            <p className="mx-auto mt-2 max-w-md text-[14px] leading-6 text-[var(--text-2)]">
              Dump it. The structure comes after.
            </p>
            <div className="mt-6 flex justify-center">
              <Link href={startHref} className={btnPrimary}>{startLabel}</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-[12px] text-[var(--text-2)]">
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