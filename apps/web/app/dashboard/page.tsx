'use client'

import { useEffect, useRef, useState } from 'react'
import { UserButton } from '@clerk/nextjs'
import { useApi } from '@/hooks/useApi'
import { KanbanBoard } from '@/components/KanbanBoard'
import { CreateIdeaForm } from '@/components/CreateIdeaForm'
import { Sidebar } from '@/components/Sidebar'
import { Idea, Domain, DOMAINS } from '@idea-vault/types'
import { useSocket } from '@/hooks/useSocket'
import { ThemeToggle } from '@/components/ThemeToggle'
import Link from 'next/link'
import { ErrorBanner } from '@/components/ErrorBanner'
import { RecentCaptures } from '@/components/RecentCaptures'
import { IdeaFocusOverlay } from '@/components/IdeaFocusOverlay'
import { useApiError } from '@/hooks/useApiError'

export default function DashboardPage() {
  const api = useApi()
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [loading, setLoading] = useState(true)
  const [domainFilter, setDomainFilter] = useState<Domain | 'ALL'>('ALL')
  const [dueGoals, setDueGoals] = useState<any[]>([])
  const [createOpen, setCreateOpen] = useState(false)
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null)

  const { error: fetchError, handleError, clearError } = useApiError()

  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  // Used to drop responses that arrive after the domain filter has changed
  const activeFilter = useRef(domainFilter)
  activeFilter.current = domainFilter

  const fetchIdeas = async () => {
    try {
      const res = await api.getIdeas(
        domainFilter !== 'ALL' ? { domain: domainFilter } : undefined
      )
      if (activeFilter.current !== domainFilter) return
      setIdeas(res.data)
      setHasMore(res.hasNextPage)
    } catch (err) {
      handleError(err)
    } finally {
      setLoading(false)
    }
  }

  const loadMore = async () => {
    // Take the cursor from the list itself, so it is never a deleted idea
    const cursor = ideas[ideas.length - 1]?.id
    if (!cursor) return fetchIdeas()
    setLoadingMore(true)
    clearError()
    try {
      const res = await api.getIdeas({
        cursor,
        ...(domainFilter !== 'ALL' && { domain: domainFilter }),
      })
      if (activeFilter.current !== domainFilter) return
      setIdeas(prev => [
        ...prev,
        ...res.data.filter((n: Idea) => !prev.some(p => p.id === n.id)),
      ])
      setHasMore(res.hasNextPage)
    } catch (err) {
      handleError(err)
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    if (!api.isLoaded || !api.isSignedIn) return
    setHasMore(false)
    fetchIdeas()
  }, [domainFilter, api.isLoaded, api.isSignedIn])

  useSocket({
    onEnrichmentComplete: (data: { ideaId: string; enrichment: any }) => {
  setIdeas(prev => prev.map(i =>
    i.id === data.ideaId
      ? {
          ...i,
          // only upgrade PENDING; keep any status the user already chose
          status: i.status === 'PENDING' ? ('ENRICHED' as any) : i.status,
          enrichment: data.enrichment,
        }
      : i
  ))
},

    onGoalsDue: data => setDueGoals(data.goals),
        onEnrichmentFailed: (data) => {
      setIdeas(prev => prev.map(i =>
        i.id === data.ideaId && i.status === 'PENDING' ? { ...i, status: 'FAILED' as any } : i
      ))
    },
  })

  const handleCreated = (newIdea?: any) => {
    if (newIdea) setIdeas(prev => [{ ...newIdea, enrichment: null }, ...prev])
    else fetchIdeas()
  }

  const handleIdeaCreated = (ideaId: string) => {
    ;[5000, 15000].forEach(delay =>
      setTimeout(async () => {
        try {
          const idea = await api.getIdea(ideaId)
          if (idea.enrichment) {
            setIdeas(prev =>
              prev.map(i =>
                i.id === ideaId
                  ? { ...i, status: 'ENRICHED' as any, enrichment: idea.enrichment }
                  : i
              )
            )
          }
        } catch {}
      }, delay)
    )
  }

  const handleDelete = async (id: string) => {
    await api.deleteIdea(id)
    setIdeas(prev => prev.filter(i => i.id !== id))
  }
    const handleOpenIdea = async (id: string) => {
    try {
      setSelectedIdea(await api.getIdea(id))
    } catch (err) {
      handleError(err)
    }
  }
    const handleRetry = async (id: string) => {
    clearError()
    try {
      await api.retryIdea(id)
      setIdeas(prev => prev.map(i =>
        i.id === id ? { ...i, status: 'PENDING' as any, enrichment: null } : i
      ))
    } catch (err) {
      handleError(err)
    }
  }
  const handleStatusChange = async (id: string, status: string) => {
    clearError()
    try {
      await api.updateIdea(id, { status })
    } catch (err) {
      handleError(err)
      return false
    }
    setIdeas(prev =>
      prev.map(i => (i.id === id ? { ...i, status: status as any } : i))
    )
    return true
  }

  const filteredIdeas =
    domainFilter === 'ALL'
      ? ideas
      : ideas.filter(i => i.domain === domainFilter)

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        background: 'var(--bg)',
        alignItems: 'flex-start',
      }}
    >
      <Sidebar />

      <main
        style={{
          flex: 1,
          minWidth: 0,
          padding: '36px 32px',
          overflowX: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            marginBottom: 24,
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 500,
                letterSpacing: '-0.4px',
                color: 'var(--text-1)',
                marginBottom: 3,
              }}
            >
              Ideas
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-3)' }}>
              {loading
                ? '...'
                : `${ideas.length}${hasMore ? '+' : ''} idea${ideas.length !== 1 ? 's' : ''} · dump raw, AI enriches`}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ThemeToggle />
            <UserButton />
          </div>
        </div>

        {/* Due goals banner */}
        {dueGoals.length > 0 && (
          <div
            style={{
              background: 'rgba(5,150,105,0.08)',
              border: '0.5px solid var(--border-2)',
              borderRadius: 12,
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 20,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: 'var(--em)',
                  flexShrink: 0,
                  animation: 'pulse 1.5s ease-in-out infinite',
                }}
              />
              <div>
                <p
                  style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: 'var(--text-1)',
                  }}
                >
                  {dueGoals.length} goal{dueGoals.length > 1 ? 's' : ''} due for
                  review
                </p>
                <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
                  {dueGoals.map(g => g.title).join(', ')}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link
                href="/goals"
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  background: 'var(--em)',
                  color: '#fff',
                  padding: '5px 12px',
                  borderRadius: 6,
                  textDecoration: 'none',
                }}
              >
                Review now
              </Link>
              <button
                onClick={() => setDueGoals([])}
                style={{
                  fontSize: 11,
                  color: 'var(--text-3)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Domain filters */}
        <div
          style={{
            display: 'flex',
            gap: 6,
            flexWrap: 'wrap',
            marginBottom: 20,
          }}
        >
          {(['ALL', ...DOMAINS] as const).map(d => (
            <button
              key={d}
              onClick={() => setDomainFilter(d)}
              style={{
                padding: '4px 12px',
                borderRadius: 20,
                fontSize: 11,
                fontWeight: domainFilter === d ? 500 : 400,
                cursor: 'pointer',
                border: `0.5px solid ${
                  domainFilter === d ? 'var(--em)' : 'var(--border)'
                }`,
                background:
                  domainFilter === d ? 'var(--em)' : 'rgba(255,255,255,0.4)',
                color: domainFilter === d ? '#fff' : 'var(--text-2)',
                backdropFilter: 'blur(4px)',
                transition: 'all 0.15s',
              }}
            >
              {d === 'ALL' ? 'All' : d.charAt(0) + d.slice(1).toLowerCase()}
            </button>
          ))}
        </div>

        {fetchError && (
          <div style={{ marginBottom: 16 }}>
            <ErrorBanner error={fetchError} onDismiss={clearError} />
          </div>
        )}

        {/* Capture trigger */}
        {!createOpen && (
          <button
            onClick={() => setCreateOpen(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              width: '100%',
              maxWidth: 420,
              background: 'rgba(255,255,255,0.4)',
              backdropFilter: 'blur(8px)',
              border: '0.5px dashed var(--border-2)',
              borderRadius: 12,
              padding: '12px 16px',
              cursor: 'pointer',
              marginBottom: 24,
              transition: 'all 0.15s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(209,250,229,0.3)'
              e.currentTarget.style.borderColor = 'var(--em)'
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.4)'
              e.currentTarget.style.borderColor = 'var(--border-2)'
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: 'var(--em-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path
                  d="M7 2v10M2 7h10"
                  stroke="var(--em)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div>
              <p style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-2)' }}>
                Capture an idea
              </p>
              <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 1 }}>
                Dump whatever&apos;s in your head
              </p>
            </div>
          </button>
        )}

        {createOpen && (
          <div style={{ marginBottom: 24, maxWidth: 520 }}>
            <CreateIdeaForm
              onCreated={idea => {
                handleCreated(idea)
                setCreateOpen(false)
              }}
              onIdeaCreated={handleIdeaCreated}
              onCancel={() => setCreateOpen(false)}
            />
          </div>
        )}

        {/* Zone 1 — Recent Captures */}
        <RecentCaptures
          ideas={filteredIdeas}
          onCardClick={setSelectedIdea}
          onDelete={handleDelete}
          onRetry={handleRetry}
        />

        {/* Zone 2 — Workspace */}
        <KanbanBoard
          ideas={filteredIdeas}
          loading={loading}
          onCardClick={setSelectedIdea}
          onStatusChange={handleStatusChange}
          onDelete={handleDelete}
          onCaptureClick={() => setCreateOpen(true)}
        />

        {hasMore && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16 }}>
            <button
              onClick={loadMore}
              disabled={loadingMore}
              style={{
                padding: '8px 18px',
                borderRadius: 8,
                fontSize: 12,
                cursor: loadingMore ? 'default' : 'pointer',
                border: '0.5px solid var(--border-2)',
                background: 'var(--surface)',
                color: 'var(--text-2)',
              }}
            >
              {loadingMore ? 'Loading…' : 'Load more'}
            </button>
          </div>
        )}

        {selectedIdea && (
          <IdeaFocusOverlay
            idea={selectedIdea}
            onClose={() => setSelectedIdea(null)}
            onDelete={handleDelete}
            onStatusChange={async (id, status) => {
              if (await handleStatusChange(id, status)) {
                setSelectedIdea((p: any) => (p ? { ...p, status } : p))
              }
            }}
          onOpenIdea={async (id) => {
            try { setSelectedIdea(await api.getIdea(id)) } catch {}
          }}
          />
        )}
      </main>
    </div>
  )
}