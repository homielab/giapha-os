'use client'

import { ReactNode } from 'react'

interface DataCardProps {
  icon: ReactNode
  title: string
  description: ReactNode
  accent: 'primary' | 'danger'
  children: ReactNode
}

export default function DataCard({
  icon,
  title,
  description,
  accent,
  children
}: DataCardProps) {
  return (
    <div className='rounded-lg border border-line bg-raised p-6'>
      <div className='mb-4 flex items-start gap-4'>
        <div
          className={`rounded-lg p-3 ${
            accent === 'primary'
              ? 'bg-primary-soft text-primary'
              : 'bg-danger-soft text-danger'
          }`}
          aria-hidden='true'>
          {icon}
        </div>
        <div>
          <h3 className='font-display text-lg font-semibold text-ink'>
            {title}
          </h3>
          <p className='mt-1 text-sm text-ink-muted'>{description}</p>
        </div>
      </div>

      {children}
    </div>
  )
}
