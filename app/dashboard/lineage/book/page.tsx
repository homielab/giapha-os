import type { Metadata } from 'next'

import LineageBookView from '@/components/lineage/LineageBookView'
import { getServerTranslations } from '@/lib/i18n/server'
import { Relationship } from '@/types'
import { vnToday } from '@/utils/dateHelpers'
import { loadFamilySettings } from '@/utils/familySettings'
import {
  BOOK_PERSON_COLUMNS,
  buildLineageBook,
  type LineageBookPerson
} from '@/utils/lineageBook'
import { RELATIONSHIP_COLUMNS } from '@/utils/personColumns'
import { fetchAllRowsOrThrow } from '@/utils/supabase/fetchAll'
import { getIsAdmin, getSupabase } from '@/utils/supabase/queries'

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerTranslations()

  return { title: t('lineageBookTitle') }
}

export default async function LineageBookPage() {
  const [{ t }, supabase, isAdmin] = await Promise.all([
    getServerTranslations(),
    getSupabase(),
    getIsAdmin()
  ])

  const [{ data: personsData }, { data: relsData }, settings] =
    await Promise.all([
      fetchAllRowsOrThrow((from, to) =>
        supabase
          .from('persons')
          .select(BOOK_PERSON_COLUMNS)
          .order('birth_year', { ascending: true, nullsFirst: false })
          .order('id')
          .range(from, to)
      ),
      fetchAllRowsOrThrow((from, to) =>
        supabase
          .from('relationships')
          .select(RELATIONSHIP_COLUMNS)
          .order('created_at')
          .order('id')
          .range(from, to)
      ),
      loadFamilySettings(supabase)
    ])

  // BOOK_PERSON_COLUMNS ('*') covers everything the book renders.
  const persons = (personsData || []) as unknown as LineageBookPerson[]
  // RELATIONSHIP_COLUMNS leaves out note/updated_at; no view reads them.
  const relationships = (relsData || []) as unknown as Relationship[]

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
