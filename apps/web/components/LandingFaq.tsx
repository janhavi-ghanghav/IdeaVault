'use client'

import { useState } from 'react'
import type { FaqItem } from '@/lib/landingData'

interface Props {
  items: FaqItem[]
}

export function LandingFaq({ items }: Props) {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      {items.map((item, idx) => {
        const isOpen = openIndex === idx
        return (
          <div
            key={item.question}
            style={{
              background: 'var(--surface)',
              border: '0.5px solid var(--border)',
              borderRadius: 'var(--radius-lg, 14px)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                padding: '16px 20px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textAlign: 'left',
                color: 'var(--text-1)',
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              <span>{item.question}</span>
              <span
                aria-hidden="true"
                style={{
                  color: 'var(--text-3)',
                  fontSize: 16,
                  lineHeight: 1,
                  flexShrink: 0,
                }}
              >
                {isOpen ? '−' : '+'}
              </span>
            </button>

            {isOpen && (
              <div
                style={{
                  padding: '0 20px 16px',
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: 'var(--text-2)',
                }}
              >
                {item.answer}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}