'use client'

import { m } from 'framer-motion'

interface StatCardProps {
  label: string
  value: number
  total: number
  icon: React.ReactNode
  /** Fill of the progress bar: a chart or gender token, e.g. 'bg-chart-1'. */
  color: string
  delay?: number
}

function StatCard({
  label,
  value,
  total,
  icon,
  color,
  delay = 0
}: StatCardProps) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0

  return (
    <m.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className='rounded-lg bg-raised p-5 shadow-sm'>
      <div className='mb-3 flex items-start justify-between'>
        <div className='rounded-md bg-sunken p-2.5'>{icon}</div>
        <span className='vui-tag tabular-nums'>{pct}%</span>
      </div>

      <p className='text-sm font-medium text-ink'>{value}</p>
      <p className='mt-0.5 text-sm font-medium text-ink-muted'>{label}</p>

      {/* Progress bar */}
      <div className='mt-3 h-1.5 overflow-hidden rounded-full bg-sunken'>
        <m.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, delay: delay + 0.2, ease: 'easeOut' }}
          style={{ width: `${pct}%` }}
          className={`h-full origin-left rounded-full ${color}`}
        />
      </div>
    </m.div>
  )
}

// Generation breakdown row

export default StatCard
