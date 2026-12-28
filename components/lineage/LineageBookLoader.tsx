'use client'

import LoadingComponent from '@/components/layout/LoadingComponent'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { lineageBook } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'
import { vnToday } from '@/utils/dateHelpers'

import LineageBookView from './LineageBookView'

/** The family book ("Phả ký"), loaded in the browser. */
export default function LineageBookLoader() {
  const { t } = useI18n()
  const { session } = useAppConfig()
  const { data, error } = useData(lineageBook)

  if (!data) {
    // The route's error screen; its "try again" starts a fresh load.
    if (error !== undefined) throw error
    return <LoadingComponent />
  }

  const today = vnToday()
  return (
    <LineageBookView
      book={data.book}
      introduction={data.introduction}
      year={today.getFullYear()}
      printedOn={t('lineageBookPrintedOn', {
        date: `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`
      })}
      isAdmin={session.isAdmin}
      t={t}
    />
  )
}
