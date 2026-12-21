import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'

import MemberForm from '@/components/MemberForm'
import { getServerTranslations } from '@/lib/i18n/server'
import { getProfile } from '@/utils/supabase/queries'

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
          <h1 className='text-2xl font-semibold text-ink'>
            {t('accessDenied')}
          </h1>
          <p className='mt-2 text-ink-muted'>{t('noAddMemberPermission')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className='relative flex w-full flex-1 flex-col pb-8'>
      {/* Decorative background blurs */}
      {/* <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-primary-soft/40 rounded-full blur-[100px] pointer-events-none" /> */}
      {/* <div className="absolute bottom-1/4 left-1/4 w-96 h-96 bg-line/40 rounded-full blur-[100px] pointer-events-none" /> */}

      <div className='relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8'>
        <div className='flex items-center gap-3'>
          <Link
            href='/dashboard/members'
            className='-ml-2 rounded-full p-2 text-ink-muted transition-colors hover:bg-sunken hover:text-ink-muted'
            title={t('backToMembers')}>
            <ArrowLeft className='size-5' />
          </Link>
          <h1 className='font-display text-title font-semibold text-ink'>
            {t('newMember')}
          </h1>
        </div>
        <Link
          href='/dashboard/members'
          className='rounded-md bg-sunken/80 px-4 py-2 text-sm font-medium text-ink shadow-sm transition-colors hover:bg-line hover:text-ink'>
          {t('cancel')}
        </Link>
      </div>

      <main className='relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8'>
        <MemberForm isAdmin={isAdmin} />
      </main>
    </div>
  )
}
