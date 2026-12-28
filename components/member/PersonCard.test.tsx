import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import { PersonDetails } from '@/components/member/PersonCard'
import type { Person } from '@/core/types'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const dict = messages.vi

function render(extra: Partial<Person>, showGeneration = false) {
  const person = {
    id: 'p',
    full_name: 'p',
    gender: 'female',
    is_in_law: false,
    birth_order: 1,
    generation: null,
    ...extra
  } as Person
  return renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: dict,
        setLocale: () => {},
        t: (key, values) => interpolate(dict[key], values)
      }}>
      <PersonDetails person={person} showGeneration={showGeneration} />
    </I18nContext.Provider>
  )
}

describe('PersonDetails', () => {
  test('shows the place among the children for a blood member', () => {
    expect(render({})).toContain(dict.firstChild)
  })
  test('an in-law is named as one, without a birth order', () => {
    const html = render({ is_in_law: true })
    expect(html).toContain(dict.inLawFemale)
    expect(html).not.toContain(dict.firstChild)
  })
  test('says deceased only when no death year says it', () => {
    expect(render({ is_deceased: true })).toContain(dict.deceased)
    expect(render({ is_deceased: true, death_year: 1975 })).not.toContain(
      dict.deceased
    )
  })
  test('shows the generation only where asked', () => {
    const label = interpolate(dict.generationLabel, { generation: 3 })
    expect(render({ generation: 3 })).not.toContain(label)
    expect(render({ generation: 3 }, true)).toContain(label)
  })
})
