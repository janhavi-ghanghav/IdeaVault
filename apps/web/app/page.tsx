import Link from 'next/link'
import { auth } from '@clerk/nextjs/server'
import { LandingFaq } from '@/components/LandingFaq'
import { FAQS, FEATURES, PROBLEMS, SOLUTIONS } from '@/lib/landingData'

export default async function HomePage() {
  const { userId } = await auth()

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg)',
        color: 'var(--text-1)',
      }}
    >
      <div
        style={{
          maxWidth: 960,
          margin: '0 auto',
          padding: '24px 20px 72px',
        }}
      >
        {/* Top Bar */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            paddingBottom: 24,
            borderBottom: '0.5px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 18,
                fontWeight: 500,
                letterSpacing: '-0.3px',
                color: 'var(--text-1)',
              }}
            >
              IdeaVault
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-3)' }}>
              Personal Clarity OS
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {userId ? (
              <Link
                href="/dashboard"
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  background: 'var(--text-1)',
                  color: 'var(--bg)',
                  fontSize: 12,
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: '0.5px solid var(--border)',
                    background: 'var(--surface)',
                    color: 'var(--text-2)',
                    fontSize: 12,
                    fontWeight: 500,
                    textDecoration: 'none',
                  }}
                >
                  Sign In
                </Link>
                <Link
                  href="/dashboard"
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    background: 'var(--text-1)',
                    color: 'var(--bg)',
                    fontSize: 12,
                    fontWeight: 500,
                    textDecoration: 'none',
                  }}
                >
                  Go to Features
                </Link>
              </>
            )}
          </div>
        </header>

        {/* Hero */}
        <section style={{ padding: '56px 0 48px' }}>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(30px, 5vw, 44px)',
              fontWeight: 500,
              lineHeight: 1.15,
              letterSpacing: '-0.8px',
              color: 'var(--text-1)',
              maxWidth: 680,
              margin: '0 0 16px',
            }}
          >
            Capture messy ideas fast. Pick up where you left off.
          </h1>

          <p
            style={{
              fontSize: 15,
              lineHeight: 1.65,
              color: 'var(--text-2)',
              maxWidth: 600,
              margin: '0 0 28px',
            }}
          >
            Dump raw thoughts in seconds, let background AI organize and connect
            them, pick one focus for the week, and review learning goals at a
            calm pace.
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 10,
              marginBottom: 24,
            }}
          >
            <Link
              href="/dashboard"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 18px',
                borderRadius: 9,
                background: 'var(--text-1)',
                color: 'var(--bg)',
                fontSize: 13,
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              Go to Features →
            </Link>

            {FEATURES.map((feature) => (
              <Link
                key={feature.id}
                href={feature.href}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '9px 14px',
                  borderRadius: 9,
                  background: 'var(--surface)',
                  border: '0.5px solid var(--border)',
                  color: 'var(--text-2)',
                  fontSize: 13,
                  fontWeight: 500,
                  textDecoration: 'none',
                }}
              >
                {feature.title}
              </Link>
            ))}
          </div>
        </section>

        {/* Problem & Solution */}
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 16,
            paddingBottom: 52,
          }}
        >
          <div
            style={{
              background: 'var(--surface)',
              border: '0.5px solid var(--border)',
              borderRadius: 'var(--radius-lg, 14px)',
              padding: 24,
            }}
          >
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 17,
                fontWeight: 500,
                color: 'var(--text-1)',
                margin: '0 0 14px',
              }}
            >
              The Problem
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                fontSize: 13.5,
                lineHeight: 1.6,
                color: 'var(--text-2)',
              }}
            >
              {PROBLEMS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div
            style={{
              background: 'var(--surface)',
              border: '0.5px solid var(--border)',
              borderRadius: 'var(--radius-lg, 14px)',
              padding: 24,
            }}
          >
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 17,
                fontWeight: 500,
                color: 'var(--text-1)',
                margin: '0 0 14px',
              }}
            >
              How We Solved It
            </h2>
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                fontSize: 13.5,
                lineHeight: 1.6,
                color: 'var(--text-2)',
              }}
            >
              {SOLUTIONS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Features */}
        <section style={{ paddingBottom: 52 }}>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 20,
              fontWeight: 500,
              letterSpacing: '-0.3px',
              color: 'var(--text-1)',
              margin: '0 0 16px',
            }}
          >
            Features
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16,
            }}
          >
            {FEATURES.map((feature) => (
              <div
                key={feature.id}
                style={{
                  background: 'var(--surface)',
                  border: '0.5px solid var(--border)',
                  borderRadius: 'var(--radius-lg, 14px)',
                  padding: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 18,
                }}
              >
                <div>
                  <h3
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 16,
                      fontWeight: 500,
                      color: 'var(--text-1)',
                      margin: '0 0 8px',
                    }}
                  >
                    {feature.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 13.5,
                      lineHeight: 1.6,
                      color: 'var(--text-2)',
                      margin: 0,
                    }}
                  >
                    {feature.description}
                  </p>
                </div>

                <div>
                  <Link
                    href={feature.href}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 14px',
                      borderRadius: 8,
                      background: 'var(--surface-2)',
                      border: '0.5px solid var(--border)',
                      color: 'var(--text-1)',
                      fontSize: 12.5,
                      fontWeight: 500,
                      textDecoration: 'none',
                    }}
                  >
                    {feature.ctaLabel} →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section style={{ paddingBottom: 44 }}>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 20,
              fontWeight: 500,
              letterSpacing: '-0.3px',
              color: 'var(--text-1)',
              margin: '0 0 16px',
            }}
          >
            Frequently Asked Questions
          </h2>

          <LandingFaq items={FAQS} />
        </section>

        {/* Minimal Footer */}
        <footer
          style={{
            paddingTop: 20,
            borderTop: '0.5px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: 12.5,
            color: 'var(--text-3)',
          }}
        >
          <span>IdeaVault</span>
          <Link
            href="/dashboard"
            style={{ color: 'var(--text-2)', textDecoration: 'none' }}
          >
            Open Workspace →
          </Link>
        </footer>
      </div>
    </div>
  )
}