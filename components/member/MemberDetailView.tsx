'use client'

import { Card } from '@homielab/vui-react/card'
import { ArrowLeftIcon } from '@homielab/vui-react/icons'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import Link from 'next/link'
import { notFound, useSearchParams } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'

import LoadingComponent from '@/components/layout/LoadingComponent'
import MemberActions from '@/components/member/MemberActions'
import MemberDetailContent from '@/components/member/MemberDetailContent'
import MemberPhotoStrip from '@/components/member/MemberPhotoStrip'
import { isUuid } from '@/core/uuid'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { memberDetail } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'
import { memberPrintTitle } from '@/utils/memberPrint'

const backButton = buttonProps({ variant: 'quiet', iconOnly: true })

/** A member's page, for the id in the address (`?id=`). */
export default function MemberDetailView() {
  const id = useSearchParams().get('id') ?? ''
  // A shortened or mistyped link is a 404, not a database error.
  if (!isUuid(id)) notFound()
  // A new member, a new page: nothing of the one shown before is kept.
  return <MemberDetail key={id} id={id} />
}

function MemberDetail({ id }: { id: string }) {
  const { t } = useI18n()
  const { siteName, session } = useAppConfig()
  const resource = useMemo(
    () => memberDetail(id, session.isAdmin),
    [id, session.isAdmin]
  )
  const { data, error } = useData(resource)
  // Deleted here: the list comes next, not "no such member".
  const [deleted, setDeleted] = useState(false)

  const name = data?.person.full_name
  useEffect(() => {
    if (name) document.title = `${name} | ${siteName}`
  }, [name, siteName])

  if (data === undefined || deleted) {
    // The route's error screen; its "try again" starts a fresh load.
    if (error !== undefined && !deleted) throw error
    return <LoadingComponent />
  }
  if (data === null) notFound()

  const { person, privateData, photos } = data
  const canEdit = session.isEditor

  return (
    <div className='flex w-full flex-1 flex-col pb-8'>
      <div className='mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-6 lg:px-8 print:hidden'>
        <div className='flex items-center gap-3'>
          <Link
            href='/dashboard/members'
            {...backButton}
            className={cx(backButton.className, '-ml-2')}
            title={t('backToMembers')}
            aria-label={t('backToMembers')}>
            <ArrowLeftIcon className='size-5' aria-hidden='true' />
          </Link>
          {/* The page's heading is the member's name, below. */}
          <p className='text-sm font-medium text-ink-muted'>
            {t('memberDetails')}
          </p>
        </div>
        <MemberActions
          memberId={id}
          canEdit={canEdit}
          printTitle={memberPrintTitle(person)}
          onDeleted={() => setDeleted(true)}
        />
      </div>

      <main className='mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 print:max-w-none print:p-0'>
        <Card
          role='none'
          className='overflow-hidden *:block *:p-0 print:rounded-none print:border-0'>
          <MemberDetailContent
            person={person}
            privateData={privateData}
            isAdmin={session.isAdmin}
            canEdit={canEdit}
            nameHeading='h1'
          />
        </Card>
        <MemberPhotoStrip
          personId={id}
          items={photos.items}
          total={photos.total}
        />
      </main>
    </div>
  )
}
