import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import DeleteMemberButton from '@/components/DeleteMemberButton'
import MemberPhotoStrip from '@/components/MemberPhotoStrip'
import PrintButton from '@/components/PrintButton'
import { buttonProps } from '@/components/ui/vui'
import ViewOnTreeLink from '@/components/ViewOnTreeLink'
import MemberDetailContent from '@/context/MemberDetailContent'
import { getServerTranslations } from '@/lib/i18n/server'
import { privateDetailsRepository } from '@/repositories'
import { loadMemberPhotos } from '@/utils/gallery'
import { memberPrintTitle } from '@/utils/memberPrint'
import { getGateway } from '@/utils/supabase/gateway'
import {
  getPersonById,
  getProfile,
  getSupabase
} from '@/utils/supabase/queries'
import { isUuid } from '@/utils/uuid'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({
  params
}: PageProps): Promise<Metadata> {
  const [{ t }, { id }] = await Promise.all([getServerTranslations(), params])
  if (!isUuid(id)) return { title: t('familyTree') }

  // Same cached row as the page below: one persons query per visit.
  const { person } = await getPersonById(id)

  return { title: person?.full_name || t('familyTree') }
}

export default async function MemberDetailPage({ params }: PageProps) {
  const [{ t }, { id }, profile] = await Promise.all([
    getServerTranslations(),
    params,
    getProfile()
  ])
  // A shortened or mistyped link is a 404, not a database error.
  if (!isUuid(id)) notFound()

  const isAdmin = profile?.role === 'admin' && profile.is_active
  const canEdit =
    profile?.is_active === true &&
    (profile.role === 'admin' || profile.role === 'editor')

  const supabase = await getSupabase()

  // Fetch Person Public Data
  // A database error is thrown to the dashboard error page; only a missing
  // row is a 404.
  const { person, error } = await getPersonById(id)

  if (error) throw error
  if (!person) notFound()

  // Fetch Private Data if Admin
  const [privateData, photos] = await Promise.all([
    isAdmin ? privateDetailsRepository(await getGateway()).get(id) : null,
    loadMemberPhotos(supabase, id)
  ])

  return (
    <div className='flex w-full flex-1 flex-col pb-8'>
      <div className='mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8 print:hidden'>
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
            {t('memberDetails')}
          </h1>
        </div>
        <div className='flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:flex-nowrap'>
          <ViewOnTreeLink
            personId={id}
            className='vui-btn flex-1 sm:flex-none'
            data-variant='secondary'
          />
          <PrintButton title={memberPrintTitle(person)} />
          {canEdit && (
            <>
              <Link
                href={`/dashboard/members/${id}/edit`}
                className='vui-btn w-full flex-1 sm:w-auto sm:flex-none'
                data-variant='secondary'>
                {t('editMember')}
              </Link>
              <DeleteMemberButton
                memberId={id}
                className='flex-1 sm:flex-none'
              />
            </>
          )}
        </div>
      </div>

      <main className='mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 print:max-w-none print:p-0'>
        <div className='vui-card overflow-hidden print:rounded-none print:border-0'>
          <MemberDetailContent
            person={person}
            privateData={privateData}
            isAdmin={isAdmin}
            canEdit={canEdit}
          />
        </div>
        <MemberPhotoStrip
          personId={id}
          items={photos.items}
          total={photos.total}
        />
      </main>
    </div>
  )
}
