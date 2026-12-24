import type { Metadata } from 'next'

import LineageBookView from '@/components/lineage/LineageBookView'
import { getServerTranslations } from '@/lib/i18n/server'
import { personsRepository, relationshipsRepository } from '@/repositories'
import { Relationship } from '@/types'
import { vnToday } from '@/utils/dateHelpers'
import { loadFamilySettings } from '@/utils/familySettings'
import { buildLineageBook, type LineageBookPerson } from '@/utils/lineageBook'
import { RELATIONSHIP_FIELDS } from '@/utils/personColumns'
import { getGateway } from '@/utils/supabase/gateway'
import { getIsAdmin, getSupabase } from '@/utils/supabase/queries'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('lineageBookTitle') }
}

export default async function LineageBookPage() {
  const [{ t }, supabase, gateway, isAdmin] = await Promise.all([
    getServerTranslations(),
    getSupabase(),
    getGateway(),
    getIsAdmin()
  ])

  // Whole person rows, so a database without the burial_place column yet still prints the book.
  const [persons, relationshipRows, settings] = await Promise.all([
    personsRepository(gateway).listByBirthYear() as Promise<
      LineageBookPerson[]
    >,
    relationshipsRepository(gateway).listByCreation(RELATIONSHIP_FIELDS),
    loadFamilySettings(supabase)
  ])

  // RELATIONSHIP_FIELDS leaves out note/updated_at; no view reads them.
  const relationships = relationshipRows as Relationship[]

  const today = vnToday()
  const printedOn = t('lineageBookPrintedOn', {
    date: `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`
  })

  return (
    <LineageBookView
      book={buildLineageBook(persons, relationships)}
      introduction={settings.introduction}
      printedOn={printedOn}
      isAdmin={isAdmin}
      t={t}
    />
  )
}
