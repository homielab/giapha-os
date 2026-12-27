'use client'

import { useEffect, useState } from 'react'

import HallEditForm from '@/components/hall/HallEditForm'
import LoadingComponent from '@/components/LoadingComponent'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { loadHallForEdit } from '@/services/hall'

const MAIN = 'mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 lg:px-8'
const TITLE = 'font-display text-title font-semibold text-ink'

type Loaded = Awaited<ReturnType<typeof loadHallForEdit>> | { error: unknown }

/** The form of the ancestral hall, for administrators. */
export default function HallEditView() {
  const { t } = useI18n()
  const { session } = useAppConfig()

  if (!session.isAdmin)
    return (
      <main className={MAIN}>
        <h1 className={TITLE}>{t('accessDenied')}</h1>
        <p role='alert' className='vui-alert mt-4 text-sm' data-tone='danger'>
          {t('dataAccessDenied')}
        </p>
      </main>
    )
  return <HallEdit />
}

function HallEdit() {
  const { t } = useI18n()
  const { gateway } = useConnector()
  // Read once, when the form opens, and not through the cache: the form edits the hall as
  // stored now, and nothing replaces what is being typed.
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    let current = true
    loadHallForEdit(gateway).then(
      (found) => current && setLoaded(found),
      (error: unknown) => current && setLoaded({ error })
    )
    return () => {
      current = false
    }
  }, [gateway])

  if (!loaded) return <LoadingComponent />
  // The route's error screen; its "try again" opens the form afresh.
  if ('error' in loaded) throw loaded.error

  if (loaded.status !== 'ok')
    return (
      <main className={MAIN}>
        <h1 className={TITLE}>{t('hallEditTitle')}</h1>
        <p
          role='alert'
          className='vui-alert mt-4 text-sm'
          data-tone={loaded.status === 'missing' ? 'accent' : 'danger'}>
          {t(loaded.status === 'missing' ? 'hallUpgrade' : 'hallLoadFailed')}
        </p>
      </main>
    )

  return (
    <main className={MAIN}>
      <h1 className={`${TITLE} mb-6`}>
        {t(loaded.isNew ? 'hallEditNewTitle' : 'hallEditTitle')}
      </h1>
      <HallEditForm initial={loaded.hall} persons={loaded.persons} />
    </main>
  )
}
