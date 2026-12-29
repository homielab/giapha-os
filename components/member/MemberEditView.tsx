'use client'

import { ArrowLeftIcon } from '@homielab/vui-react/icons'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import Link from 'next/link'
import { notFound, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

import LoadingComponent from '@/components/layout/LoadingComponent'
import MemberAccessDenied from '@/components/member/MemberAccessDenied'
import MemberForm from '@/components/member/MemberForm'
import type { Person } from '@/core/types'
import { isUuid } from '@/core/uuid'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { loadMemberForEdit } from '@/services/members'
import { memberHref } from '@/utils/memberLinks'

const backButton = buttonProps({ variant: 'quiet', iconOnly: true })

/** The edit form of the member whose id is in the address (`?id=`). */
export default function MemberEditView() {
  const { session } = useAppConfig()
  const id = useSearchParams().get('id') ?? ''
  // A shortened or mistyped link is a 404, not a database error.
  if (!isUuid(id)) notFound()
  if (!session.isEditor)
    return <MemberAccessDenied reason='noEditMemberPermission' />
  return <MemberEdit key={id} id={id} />
}

type Loaded = { person: Person | null } | { error: unknown }

function MemberEdit({ id }: { id: string }) {
  const { t } = useI18n()
  const { session } = useAppConfig()
  const connector = useConnector()
  // Read once, when the form opens, and not through the cache: the form edits the member
  // as stored now, and what it saves is checked against exactly that.
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    let current = true
    loadMemberForEdit(connector.gateway, id, {
      withPrivate: session.isAdmin
    }).then(
      (person) => current && setLoaded({ person }),
      (error: unknown) => current && setLoaded({ error })
    )
    return () => {
      current = false
    }
  }, [connector, id, session.isAdmin])

  if (!loaded) return <LoadingComponent />
  // The route's error screen; its "try again" opens the form afresh.
  if ('error' in loaded) throw loaded.error
  if (!loaded.person) notFound()

  return (
    <div className='flex w-full flex-1 flex-col pb-8'>
      <div className='mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8'>
        <div className='flex items-center gap-3'>
          <Link
            href={memberHref(id)}
            {...backButton}
            className={cx(backButton.className, '-ml-2')}
            title={t('backToMembers')}
            aria-label={t('backToMembers')}>
            <ArrowLeftIcon className='size-5' aria-hidden='true' />
          </Link>
          <h1 className='font-display text-title font-semibold text-ink'>
            {t('editMember')}
          </h1>
        </div>
      </div>

      <main className='mx-auto w-full max-w-3xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8'>
        <MemberForm
          initialData={loaded.person}
          isEditing={true}
          isAdmin={session.isAdmin}
        />
      </main>
    </div>
  )
}
