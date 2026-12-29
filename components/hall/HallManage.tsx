'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { ArrowDownIcon, ArrowUpIcon, PlusIcon } from '@homielab/vui-react/icons'
import { buttonProps } from '@homielab/vui-react/vui'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { deleteHall, reorderHalls, type HallLink } from '@/services/hall'
import { hallEditHref, hallHref, movedHall } from '@/utils/hall/links'

/**
 * Below the form of a stored hall: the family's halls in their order (with several, each
 * can move up or down), the way to add one, and deleting this one. Every change here is
 * written at once, apart from the form. Admins only (the data source refuses others).
 */
export default function HallManage({
  hallId,
  halls: initial
}: {
  hallId: string
  halls: HallLink[]
}) {
  const { t } = useI18n()
  const router = useRouter()
  const { gateway } = useConnector()
  const [halls, setHalls] = useState(initial)
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const current = halls.find((hall) => hall.id === hallId)

  const move = async (from: number, to: number) => {
    const next = movedHall(halls, from, to)
    setIsBusy(true)
    setError(null)
    // Shown at once; when it was not written, what the database holds is shown instead
    // (part of the new order may be stored).
    setHalls(next)
    const result = await reorderHalls(
      gateway,
      next.map((hall) => hall.id)
    )
    if (!result.saved) {
      setHalls(result.stored ?? halls)
      setError(t('hallOrderFailed'))
    }
    setIsBusy(false)
  }

  const remove = async () => {
    if (!window.confirm(t('hallDeleteConfirm', { name: current?.name ?? '' })))
      return
    setIsBusy(true)
    setError(null)
    const result = await deleteHall(gateway, hallId)
    if (result === 'deleted') {
      router.push(hallHref())
      return
    }
    setError(t(result === 'missing' ? 'hallUpgrade' : 'hallDeleteFailed'))
    setIsBusy(false)
  }

  return (
    <Card role='none' className='mt-4 *:block *:p-4 sm:*:p-6'>
      <h2 className='font-display text-xl font-semibold text-ink'>
        {t('hallManageHeading')}
      </h2>
      <p className='mt-1 text-sm text-ink-muted'>{t('hallManageHint')}</p>

      {halls.length > 1 && (
        <ol className='mt-4 space-y-2'>
          {halls.map((hall, index) => (
            <li
              key={hall.id}
              className='flex items-center gap-2 rounded-md bg-fill px-3 py-2'>
              <span className='min-w-0 flex-1 truncate text-sm font-medium text-ink'>
                {hall.id === hallId ? (
                  <>
                    {hall.name}{' '}
                    <span className='font-normal text-ink-muted'>
                      · {t('hallManageCurrent')}
                    </span>
                  </>
                ) : (
                  <Link
                    href={hallEditHref(hall.id)}
                    className='underline-offset-2 hover:underline'>
                    {hall.name}
                  </Link>
                )}
              </span>
              {(
                [
                  ['hallMoveHallUp', ArrowUpIcon, index === 0, index - 1],
                  [
                    'hallMoveHallDown',
                    ArrowDownIcon,
                    index === halls.length - 1,
                    index + 1
                  ]
                ] as const
              ).map(([key, Icon, atEnd, to]) => (
                <Button
                  variant='quiet'
                  size='sm'
                  icon={<Icon className='block size-4' />}
                  key={key}
                  className='shrink-0'
                  disabled={atEnd || isBusy}
                  aria-label={t(key, { name: hall.name })}
                  title={t(key, { name: hall.name })}
                  onClick={() => void move(index, to)}
                />
              ))}
            </li>
          ))}
        </ol>
      )}

      {error && (
        <Alert tone='danger' live className='mt-4 text-sm'>
          {error}
        </Alert>
      )}

      <div className='mt-4 flex flex-wrap justify-between gap-2'>
        <Link
          href={hallEditHref('new')}
          {...buttonProps({ variant: 'secondary' })}>
          <PlusIcon className='size-4' aria-hidden='true' />
          {t('hallAddAnother')}
        </Link>
        <Button
          variant='danger'
          disabled={isBusy}
          onClick={() => void remove()}>
          {t('hallDelete')}
        </Button>
      </div>
      <p className='mt-2 text-sm text-ink-muted'>{t('hallDeleteHint')}</p>
    </Card>
  )
}
