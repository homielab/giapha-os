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
    <div className='rounded-lg border border-line bg-raised p-4 sm:p-6'>
      <div className='mb-4'>
        <div className='flex items-center gap-3'>
          <div
            className={`shrink-0 rounded-lg p-2.5 ${
              accent === 'primary'
                ? 'bg-primary-soft text-primary'
                : 'bg-danger-soft text-danger'
            }`}
            aria-hidden='true'>
            {icon}
          </div>
          <h3 className='font-display text-lg font-semibold text-ink'>
            {title}
          </h3>
        </div>
        {/* Full width under the title, so phones keep their few columns */}
        <p className='mt-3 text-sm text-ink-muted'>{description}</p>
      </div>

      {children}
    </div>
  )
}
