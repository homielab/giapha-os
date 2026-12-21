'use client'

import { ReactNode } from 'react'

interface DataCardProps {
  icon: ReactNode
  title: string
  description: ReactNode
  accent: 'amber' | 'rose'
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
    <div className='group relative rounded-lg border border-line bg-raised/80 p-6 transition-shadow'>
      {/* Background Decor */}
      <div className='pointer-events-none absolute inset-0 overflow-hidden rounded-lg'>
        <div
          className={`absolute top-0 right-0 -mt-16 -mr-16 h-32 w-32 rounded-full blur-2xl transition-colors ${
            accent === 'amber'
              ? 'bg-primary-soft/20 group-hover:bg-primary/30'
              : 'bg-danger-soft/20 group-hover:bg-danger/30'
          }`}
        />
      </div>

      <div className='relative z-10 mb-4 flex items-start gap-4'>
        <div className='rounded-lg bg-sunken p-3 text-ink-muted'>{icon}</div>
        <div>
          <h3 className='text-lg font-semibold text-ink'>{title}</h3>
          <p className='mt-1 text-sm text-ink-muted'>{description}</p>
        </div>
      </div>

      {children}
    </div>
  )
}
