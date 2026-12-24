import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import MemberForm from '@/components/MemberForm'
import { buttonProps } from '@/components/ui/vui'
import { getServerTranslations } from '@/lib/i18n/server'
import { privateDetailsRepository } from '@/repositories'
import { getGateway } from '@/utils/supabase/gateway'
import { getProfile, getSupabase } from '@/utils/supabase/queries'
import { isUuid } from '@/utils/uuid'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('editMember') }
}

export default async function EditMemberPage({ params }: PageProps) {
  const [{ t }, { id }, profile] = await Promise.all([
    getServerTranslations(),
    params,
    getProfile()
  ])
  // A shortened or mistyped link is a 404, not a database error.
  if (!isUuid(id)) notFound()

  const isAdmin = profile?.role === 'admin' && profile.is_active
  const isEditor = profile?.role === 'editor' && profile.is_active
  if (!isAdmin && !isEditor) {
    return (
      <div className='flex min-h-screen items-center justify-center bg-canvas'>
        <div className='text-center'>
          <h1 className='font-display text-title font-semibold text-ink'>
            {t('accessDenied')}
          </h1>
          <p className='mt-2 text-sm text-ink-muted'>
            {t('noEditMemberPermission')}
          </p>
        </div>
      </div>
    )
  }

  const supabase = await getSupabase()

  // Fetch Public Data
  // A database error is thrown to the dashboard error page; only a missing
  // row is a 404.
  const { data: person, error } = await supabase
    .from('persons')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  if (!person) notFound()

  // Fetch Private Data
  let privateData = null
  if (isAdmin) {
    privateData = await privateDetailsRepository(await getGateway()).get(id)
  }

  const initialData = isAdmin ? { ...person, ...privateData } : { ...person }

  return (
    <div className='flex w-full flex-1 flex-col pb-8'>
      <div className='mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8'>
        <div className='flex items-center gap-3'>
          <Link
            href={`/dashboard/members/${id}`}
            {...buttonProps({ variant: 'quiet', iconOnly: true })}
            className='vui-btn -ml-2'
            title={t('backToMembers')}
            aria-label={t('backToMembers')}>
            <ArrowLeft className='size-5' aria-hidden='true' />
          </Link>
          <h1 className='font-display text-title font-semibold text-ink'>
            {t('editMember')}
          </h1>
        </div>
      </div>

      <main className='mx-auto w-full max-w-3xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8'>
        <MemberForm
          initialData={initialData}
          isEditing={true}
          isAdmin={isAdmin}
        />
      </main>
    </div>
  )
}
