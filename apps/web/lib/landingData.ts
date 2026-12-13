export interface LandingFeature {
  id: 'ideas' | 'graph' | 'focus' | 'goals'
  title: string
  description: string
  ctaLabel: string
  href: string
}

export interface FaqItem {
  question: string
  answer: string
}

export const FEATURES: LandingFeature[] = [
  {
    id: 'ideas',
    title: 'Ideas',
    description:
      'Capture rough thoughts fast and let background AI generate summaries, next steps, and domain metadata.',
    ctaLabel: 'Open Ideas',
    href: '/dashboard',
  },
  {
    id: 'graph',
    title: 'Idea Graph',
    description:
      'Explore how related ideas connect visually across domains so past thoughts do not stay buried.',
    ctaLabel: 'Open Graph',
    href: '/graph',
  },
  {
    id: 'focus',
    title: 'Weekly Focus',
    description:
      'Answer a short weekly check-in to choose one clear focus based on your time, energy, ideas, and goals.',
    ctaLabel: 'Open Focus',
    href: '/focus',
  },
  {
    id: 'goals',
    title: 'Learning Goals',
    description:
      'Keep learning steady with spaced repetition intervals instead of crowding your daily checklist.',
    ctaLabel: 'Open Goals',
    href: '/goals',
  },
]

export const PROBLEMS: string[] = [
  'Messy ideas get lost or delayed when saving feels slow.',
  'Related notes stay scattered across time and easy to forget.',
  'Too many open tasks and reminders make it hard to pick one next step.',
]

export const SOLUTIONS: string[] = [
  'Ideas save immediately while enrichment runs asynchronously in the background.',
  'Semantic connections and the visual graph bring overlapping ideas together.',
  'Weekly Focus narrows your week to one priority, while Learning Goals space out reviews.',
]

export const FAQS: FaqItem[] = [
  {
    question: 'Do I have to wait for AI when I save an idea?',
    answer:
      'No. Your raw idea saves right away, and structured AI insights appear in the background without blocking you.',
  },
  {
    question: 'How does IdeaVault connect ideas?',
    answer:
      'It compares ideas by meaning and domain so you can spot overlapping thoughts and inspect them in the Idea Graph.',
  },
  {
    question: 'Why does Weekly Focus pick one thing?',
    answer:
      'Choosing a single weekly focus keeps your week calm and actionable instead of turning into another long to-do list.',
  },
  {
    question: 'How do I jump straight to a built feature?',
    answer:
      'Click any feature button on this page to go directly to that view—or sign in if you want to save your own workspace.',
  },
]