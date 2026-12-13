import { FAQS } from '@/lib/landingData'

// Native <details>: no JS, keyboard + screen-reader friendly by default.
export function LandingFaq() {
  return (
    <div className="divide-y divide-[var(--border)] rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)]">
      {FAQS.map(item => (
        <details key={item.q} className="group px-5 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-[var(--text-1)] [&::-webkit-details-marker]:hidden">
            {item.q}
            <span
              aria-hidden
              className="text-lg leading-none text-[var(--text-3)] transition-transform duration-150 group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-2.5 text-[13px] leading-6 text-[var(--text-2)]">{item.a}</p>
        </details>
      ))}
    </div>
  )
}