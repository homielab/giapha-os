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
      className='vui-stat vui-card'>
      <dt className='vui-stat-label'>
        <span className='vui-stat-icon bg-fill' aria-hidden='true'>
          {icon}
        </span>
        {label}
      </dt>
      <dd className='vui-stat-value'>{value}</dd>
      <dd className='vui-stat-desc tabular-nums'>{pct}%</dd>

      <dd
        aria-hidden='true'
        className='mt-1 -mr-10 h-1.5 overflow-hidden rounded-full bg-fill'>
        <m.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, delay: delay + 0.2, ease: 'easeOut' }}
          style={{ width: `${pct}%` }}
          className={`h-full origin-left rounded-full ${color}`}
        />
      </dd>
    </m.div>
  )
}

export default StatCard
