'use client'

import { Card } from '@homielab/vui-react/card'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger
} from '@homielab/vui-react/collapsible'
import type { IconProps } from '@homielab/vui-react/icon'
import type { ComponentType, ReactNode } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'

interface DataToolProps {
  icon: ComponentType<IconProps>
  title: string
  /** One line: what the tool is for. The rest goes into `details`. */
  description: string
  /** Facts about the tool, closed by default. */
  details: string[]
  /** Results, options and messages, under the tool. */
  children?: ReactNode
}

/** A tool with a card of its own: its controls sit under the description. */
export function DataCard({
  icon,
  title,
  description,
  details,
  children
}: DataToolProps) {
  return (
    <Card role='none' className='*:gap-0 *:p-4 sm:*:p-5'>
      <ToolHeading icon={icon} title={title} description={description} />
      <div className='mt-4'>{children}</div>
      <ToolDetails title={title} facts={details} />
    </Card>
  )
}

/** One of several tools sharing a card: a row with its button at the end. */
export function DataRow({
  icon,
  title,
  description,
  details,
  action,
  children
}: DataToolProps & { action: ReactNode }) {
  return (
    <div className='p-4 sm:px-5'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
        <ToolHeading icon={icon} title={title} description={description} />
        <div className='flex shrink-0 flex-col sm:min-w-32'>{action}</div>
      </div>
      <ToolDetails title={title} facts={details} />
      {children}
    </div>
  )
}

function ToolHeading({
  icon: Icon,
  title,
  description
}: Pick<DataToolProps, 'icon' | 'title' | 'description'>) {
  return (
    <div className='min-w-0'>
      <h3 className='flex items-center gap-2 font-display text-lg font-semibold text-ink'>
        <Icon className='size-5 shrink-0 text-ink-muted' aria-hidden='true' />
        {title}
      </h3>
      <p className='mt-1 text-sm text-ink-muted'>{description}</p>
    </div>
  )
}

function ToolDetails({ title, facts }: { title: string; facts: string[] }) {
  const { t } = useI18n()
  return (
    <Collapsible className='-mb-2'>
      <CollapsibleTrigger className='text-sm'>
        {t('dataDetails')}
        <span className='sr-only'>: {title}</span>
      </CollapsibleTrigger>
      <CollapsiblePanel hiddenUntilFound className='p-0'>
        <ul className='list-disc space-y-1 pb-2 pl-5 text-sm text-ink-muted'>
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </CollapsiblePanel>
    </Collapsible>
  )
}
