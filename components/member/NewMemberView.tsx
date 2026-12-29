'use client'

import { ArrowLeftIcon } from '@homielab/vui-react/icons'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import Link from 'next/link'

import MemberAccessDenied from '@/components/member/MemberAccessDenied'
import MemberForm from '@/components/member/MemberForm'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useI18n } from '@/lib/i18n/useI18n'

const backButton = buttonProps({ variant: 'quiet', iconOnly: true })

/** The form that adds a member; editors and administrators only. */
export default function NewMemberView() {
  const { t } = useI18n()
  const { session } = useAppConfig()

  if (!session.isEditor)
    return <MemberAccessDenied reason='noAddMemberPermission' />

  return (
    <div className='flex w-full flex-1 flex-col pb-8'>
      <div className='mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8'>
        <div className='flex items-center gap-3'>
          <Link
            href='/dashboard/members'
            {...backButton}
            className={cx(backButton.className, '-ml-2')}
            title={t('backToMembers')}
            aria-label={t('backToMembers')}>
            <ArrowLeftIcon className='size-5' aria-hidden='true' />
          </Link>
          <h1 className='font-display text-title font-semibold text-ink'>
            {t('newMember')}
          </h1>
        </div>
        <Link
          href='/dashboard/members'
          {...buttonProps({ variant: 'secondary' })}>
          {t('cancel')}
        </Link>
      </div>

      <main className='mx-auto w-full max-w-3xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8'>
        <MemberForm isAdmin={session.isAdmin} />
      </main>
    </div>
  )
}
