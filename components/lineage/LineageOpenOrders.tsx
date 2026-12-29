'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Link as VuiLink } from '@homielab/vui-react/link'
import Link from 'next/link'
import { useState } from 'react'

import type { LineagePreview } from '@/core/tree/lineageUpdates'
import { useI18n } from '@/lib/i18n/useI18n'
import { memberEditHref } from '@/utils/memberLinks'

const SHOWN = 20

/** The people whose birth order the tool leaves to the administrator, with their forms. */
export default function LineageOpenOrders({
  people
}: {
  people: LineagePreview['unclear']
}) {
  const { t } = useI18n()
  const [showAll, setShowAll] = useState(false)
  const shown = showAll ? people : people.slice(0, SHOWN)

  return (
    <Alert tone='accent'>
      <h3 className='text-base font-semibold text-ink'>
        {t('lineageOpenOrdersTitle', { count: people.length })}
      </h3>
      <p className='mt-1 text-sm'>{t('lineageOpenOrdersHint')}</p>
      <ul className='mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm'>
        {shown.map((person) => (
          <li key={person.id}>
            <VuiLink render={<Link href={memberEditHref(person.id)} />}>
              {person.full_name}
            </VuiLink>
          </li>
        ))}
      </ul>
      {people.length > SHOWN && (
        <Button
          variant='quiet'
          size='sm'
          onClick={() => setShowAll(!showAll)}
          className='mt-3'>
          {showAll
            ? t('collapse')
            : t('showAllMembers', { count: people.length })}
        </Button>
      )}
    </Alert>
  )
}
