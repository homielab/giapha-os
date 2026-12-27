import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import MemberForm from '@/components/MemberForm'
import { buttonProps } from '@/components/ui/vui'
import { getProfile } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('newMember') }
}

export default async function NewMemberPage() {
  const [{ t }, profile] = await Promise.all([
    getServerTranslations(),
    getProfile()
  ])

  const isAdmin = profile?.role === 'admin' && profile.is_active
  const canEdit =
    profile?.is_active === true &&
    (profile.role === 'admin' || profile.role === 'editor')

  // If user cannot edit, reject access
  if (!canEdit) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-canvas'>
        <div className='text-center'>
          <h1 className='font-display text-title font-semibold text-ink'>
            {t('accessDenied')}
          </h1>
          <p className='mt-2 text-sm text-ink-muted'>
            {t('noAddMemberPermission')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className='flex w-full flex-1 flex-col pb-8'>
      <div className='mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8'>
        <div className='flex items-center gap-3'>
          <Link
            href='/dashboard/members'
            {...buttonProps({ variant: 'quiet', iconOnly: true })}
            className='vui-btn -ml-2'
            title={t('backToMembers')}
            aria-label={t('backToMembers')}>
            <ArrowLeft className='size-5' aria-hidden='true' />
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
        <MemberForm isAdmin={isAdmin} />
      </main>
    </div>
  )
}
