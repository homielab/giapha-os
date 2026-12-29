'use client'

import { Alert } from '@homielab/vui-react/alert'
import { useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

import HallEditForm from '@/components/hall/HallEditForm'
import HallManage from '@/components/hall/HallManage'
import LoadingComponent from '@/components/layout/LoadingComponent'
import { MemberAvatarUrls } from '@/components/member/MemberAvatarUrl'
import { isUuid } from '@/core/uuid'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { loadHallForEdit } from '@/services/hall'

const MAIN = 'mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8'
const TITLE = 'font-display text-title font-semibold text-ink'

type Loaded = Awaited<ReturnType<typeof loadHallForEdit>> | { error: unknown }

/**
 * The form of an ancestral hall, for administrators: the hall `?id=<hall id>` names, a new
 * one with `?new=1`, else the first hall (or the first to create).
 */
export default function HallEditView() {
  const { t } = useI18n()
  const { session } = useAppConfig()
  const params = useSearchParams()
  const isNew = params.get('new') === '1'
  const param = params.get('id')
  // Not an id: no such hall, rather than the first one under a wrong address.
  const id = param === null || isNew ? null : isUuid(param) ? param : 'unknown'

  if (!session.isAdmin)
    return (
      <main className={MAIN}>
        <h1 className={TITLE}>{t('accessDenied')}</h1>
        <Alert tone='danger' live className='mt-4 text-sm'>
          {t('dataAccessDenied')}
        </Alert>
      </main>
    )
  // Keyed: another hall opens the form afresh.
  return <HallEdit key={isNew ? 'new' : (id ?? '')} id={id} isNew={isNew} />
}

function HallEdit({ id, isNew }: { id: string | null; isNew: boolean }) {
  const { t } = useI18n()
  const { gateway } = useConnector()
  // Read once, when the form opens, and not through the cache: the form edits the hall as
  // stored now, and nothing replaces what is being typed.
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    let current = true
    loadHallForEdit(gateway, { id, isNew }).then(
      (found) => current && setLoaded(found),
      (error: unknown) => current && setLoaded({ error })
    )
    return () => {
      current = false
    }
  }, [gateway, id, isNew])

  if (!loaded) return <LoadingComponent />
  // The route's error screen; its "try again" opens the form afresh.
  if ('error' in loaded) throw loaded.error

  if (loaded.status !== 'ok')
    return (
      <main className={MAIN}>
        <h1 className={TITLE}>{t('hallEditTitle')}</h1>
        <Alert
          role='alert'
          tone={loaded.status === 'error' ? 'danger' : 'accent'}
          className='mt-4 text-sm'>
          {t(
            loaded.status === 'missing'
              ? 'hallUpgrade'
              : loaded.status === 'gone'
                ? 'hallGone'
                : 'hallLoadFailed'
          )}
        </Alert>
      </main>
    )

  return (
    <main className={MAIN}>
      <h1 className={`${TITLE} mb-6`}>
        {t(loaded.isNew ? 'hallEditNewTitle' : 'hallEditTitle')}
      </h1>
      {/* One request for the photos of every member the form's pickers offer */}
      <MemberAvatarUrls members={loaded.persons} wholeList>
        <HallEditForm initial={loaded.hall} persons={loaded.persons} />
      </MemberAvatarUrls>
      {loaded.hall.id && (
        <HallManage hallId={loaded.hall.id} halls={loaded.halls} />
      )}
    </main>
  )
}
