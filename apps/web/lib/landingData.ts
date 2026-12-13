export type FeatureId = 'ideas' | 'graph' | 'focus' | 'goals'

/** CSS-var helper so every domain color follows light/dark theme. */
export const dom = (domain: string, part: 'accent' | 'bg' | 'text') =>
  `var(--dom-${domain.toLowerCase()}-${part})`

// ─── Video ───────────────────────────────────────────────────────────────────
export const DEMO_VIDEO = {
  title: 'How IdeaVault works, end to end',
  subtitle:
    'A walkthrough of the architecture and a live demo: from a raw idea dump to a real-time enriched card.',
  // Set NEXT_PUBLIC_DEMO_VIDEO_URL in apps/web/.env (YouTube unlisted / Loom recommended).
  url:
    process.env.NEXT_PUBLIC_DEMO_VIDEO_URL ??
    'https://drive.google.com/file/d/12ll_RisEnZhDj9ryPUFW8hzOBATpBPkV/view?usp=sharing',
  ctaLabel: 'Watch Architecture & Demo Video',
  tags: ['Architecture', 'Live demo'],
  duration: undefined as string | undefined, // e.g. '6 min'. Left empty on purpose.
  highlights: [
    'How a raw dump is saved instantly, then enriched in the background',
    'Queue, worker and AI service: where retries and tracing fit',
    'Local embeddings + pgvector powering the Idea Graph',
    'Live push to the browser over Redis pub/sub and Socket.io',
    'Weekly Focus and spaced-repetition goals',
  ],
}

export const PIPELINE = [
  { label: 'Capture', sub: 'POST /ideas' },
  { label: 'Queue', sub: 'BullMQ + Redis' },
  { label: 'Worker', sub: 'Node, retries' },
  { label: 'AI + embed', sub: 'Groq · fastembed' },
  { label: 'Store', sub: 'Postgres + pgvector' },
  { label: 'Live push', sub: 'Pub/sub → Socket.io' },
]

export const STACK = ['Next.js', 'Fastify', 'BullMQ', 'FastAPI', 'pgvector', 'Socket.io']

// ─── Features ────────────────────────────────────────────────────────────────
export const FEATURES: {
  id: FeatureId
  title: string
  href: string
  blurb: string
  cta: string
  domain: string
}[] = [
  {
    id: 'ideas',
    title: 'Ideas',
    href: '/dashboard',
    blurb: 'Dump raw thoughts. AI adds a summary, viability note, phases and next steps.',
    cta: 'Open Ideas',
    domain: 'DEV',
  },
  {
    id: 'graph',
    title: 'Idea Graph',
    href: '/graph',
    blurb: 'Ideas that mean similar things get linked, even when the words differ.',
    cta: 'Open Idea Graph',
    domain: 'CREATIVE',
  },
  {
    id: 'focus',
    title: 'Weekly Focus',
    href: '/focus',
    blurb: 'Tell it your hours and energy. Get one thing to focus on and a first action.',
    cta: 'Open Weekly Focus',
    domain: 'BUSINESS',
  },
  {
    id: 'goals',
    title: 'Learning Goals',
    href: '/goals',
    blurb: 'Spaced repetition (SM-2) decides when each goal is due for review.',
    cta: 'Open Learning Goals',
    domain: 'LEARNING',
  },
]

// ─── Problem / Solution (rendered side by side, paired by index) ─────────────
export const PROBLEMS = [
  'Ideas get lost in notes apps, chats and your head.',
  'Raw thoughts stay vague. You never get to a plan.',
  'Related ideas sit in different places and you forget you had them.',
  'Too many options each week, no clear priority.',
]
export const SOLUTIONS = [
  'Capture saves instantly. Nothing waits on AI.',
  'Background enrichment returns a summary, phases, hours and next steps.',
  'Local embeddings link similar ideas in a visual graph.',
  'A weekly check-in returns one focus and one first action.',
]

// ─── FAQ ─────────────────────────────────────────────────────────────────────
export const FAQS = [
  {
    q: 'Is IdeaVault live to try?',
    a: 'Not hosted yet. It runs locally with Docker Compose, and the code is on GitHub. The video walkthrough shows it running end to end.',
  },
  {
    q: 'Why does enrichment appear a moment after I save?',
    a: 'On purpose. Saving never waits on the AI. A background queue handles enrichment with retries, then the result is pushed to your open page live.',
  },
  {
    q: 'How are ideas connected?',
    a: 'Each idea is turned into a 384-dimension vector by a local embedding model and stored in Postgres with pgvector. Two ideas are linked when their cosine similarity is above 0.65.',
  },
  {
    q: 'Does my text go to an external AI?',
    a: 'Enrichment and weekly focus use a hosted LLM through Groq. Embeddings are computed locally, with no external call.',
  },
  {
    q: 'Is there a limit on AI use?',
    a: 'Yes. Each user gets 10 enrichments per hour, enforced in Redis.',
  },
  {
    q: 'How does "cognitive load" work for goal reminders?',
    a: 'A daily job only surfaces due goals if you captured fewer than 5 ideas in the last 7 days. It is a simple proxy, not a mind reader.',
  },
]

// ─── Sample data for the interactive previews (clearly labelled as samples) ──
export const SAMPLE_IDEA = {
  title: 'Offline-first habit tracker',
  domain: 'DEV',
  rawDump:
    'what if a habit tracker worked fully offline and synced later? i keep losing streaks when the train has no signal. maybe local db + sync when online. not sure about conflicts',
  enrichment: {
    category: 'Local-first mobile app',
    summary:
      'A habit tracker that stores everything on-device and syncs in the background when a connection returns, so streaks never break from bad signal.',
    viabilityNote:
      'Feasible for an MVP. The hard part is conflict resolution when two devices edit the same day.',
    phases: [
      { phase: 'MVP', duration: '2 wks', description: 'On-device storage, daily check-ins' },
      { phase: 'V1', duration: '4 wks', description: 'Background sync, last-write-wins' },
      { phase: 'V2', duration: '6 wks', description: 'Proper conflict handling' },
    ],
    estimatedHours: 60,
    nextSteps: [
      'Pick the local store (SQLite vs IndexedDB)',
      'Sketch the data model for one habit and one day',
      'Decide the sync conflict rule',
    ],
  },
}

export const SAMPLE_GRAPH = {
  nodes: [
    { id: 'a', label: 'Offline-first habit tracker', domain: 'DEV', x: 230, y: 150 },
    { id: 'b', label: 'Local-first sync engine', domain: 'DEV', x: 90, y: 70 },
    { id: 'c', label: 'Weekly review ritual', domain: 'LIFE', x: 370, y: 70 },
    { id: 'd', label: 'Newsletter on sync', domain: 'BUSINESS', x: 90, y: 235 },
    { id: 'e', label: 'Spaced repetition for guitar', domain: 'LEARNING', x: 385, y: 230 },
    { id: 'f', label: 'Trip to Hampi', domain: 'TRAVEL', x: 235, y: 268 },
  ],
  edges: [
    { s: 'a', t: 'b', sim: 82 },
    { s: 'a', t: 'c', sim: 71 },
    { s: 'a', t: 'e', sim: 68 },
    { s: 'b', t: 'd', sim: 66 },
  ],
}

export const SAMPLE_FOCUS = {
  hours: 14,
  energy: 3,
  energyLabel: 'Steady',
  leaning: 'Dev',
  focus: 'Offline-first habit tracker',
  rationale:
    'It is your most developed active idea and fits 14 hours. Finishing the MVP makes the other two ideas easier to judge.',
  firstAction: 'Write the data model for one habit and one day, today.',
}
export const STEPS: {
  n: string
  title: string
  href: string
  open: string
  domain: string
  text: string
}[] = [
  {
    n: '01',
    title: 'Capture',
    href: '/dashboard',
    open: 'Open dashboard',
    domain: 'DEV',
    text: 'Dump a raw thought. It saves instantly. A summary, rough plan and next steps are added in the background.',
  },
  {
    n: '02',
    title: 'Connect',
    href: '/graph',
    open: 'Open Idea Graph',
    domain: 'CREATIVE',
    text: 'Ideas that mean similar things get linked, even when the words are different.',
  },
  {
    n: '03',
    title: 'Focus',
    href: '/focus',
    open: 'Open Weekly Focus',
    domain: 'BUSINESS',
    text: 'Share your hours and energy. Get one thing to focus on this week, and how to start.',
  },
  {
    n: '04',
    title: 'Remember',
    href: '/goals',
    open: 'Open Learning Goals',
    domain: 'LEARNING',
    text: 'Learning goals come back on a spaced-repetition schedule, so they stick.',
  },
]

/**
 * Real screenshots/GIFs of the running app. Put files in apps/web/public/
 * (for example /screens/dashboard.png) and add them here. While this array
 * is empty, the section is hidden.
 */
export const SCREENSHOTS: { src: string; alt: string; caption: string }[] = []