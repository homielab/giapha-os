import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import type { RelationshipStats } from '@/components/member/detail/memberDetailShared'
import MemberInfoCards from '@/components/member/detail/MemberInfoCards'
import type { Person } from '@/core/types'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const dict = messages.vi

const relStats: RelationshipStats = {
  biologicalChildren: 0,
  maleBiologicalChildren: 0,
  femaleBiologicalChildren: 0,
  paternalGrandchildren: 0,
  maternalGrandchildren: 0,
  sonInLaw: 0,
  daughterInLaw: 0
}

function makePerson(extra: Partial<Person> = {}): Person {
  return {
    id: 'p',
    full_name: 'p',
    gender: 'female',
    birth_year: null,
    birth_month: null,
    birth_day: null,
    death_year: null,
    death_month: null,
    death_day: null,
    death_lunar_year: null,
    death_lunar_month: null,
    death_lunar_day: null,
    burial_place: null,
    ...extra
  } as Person
}

function render(extra: Partial<Person>, isDeceased = false) {
  return renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: dict,
        setLocale: () => {},
        t: (key, values) => interpolate(dict[key], values)
      }}>
      <MemberInfoCards
        person={makePerson(extra)}
        isDeceased={isDeceased}
        relStats={relStats}
      />
    </I18nContext.Provider>
  )
}

function cardCount(html: string) {
  return html.split('<article').length - 1
}

describe('MemberInfoCards', () => {
  test('shows age inside the birth card for a living member', () => {
    const html = render({ birth_year: new Date().getFullYear() - 40 })
    expect(cardCount(html)).toBe(1)
    expect(html).toContain(interpolate(dict.yearsOld, { count: 40 }))
  })

  test('keeps separate death and age cards for a deceased member', () => {
    const html = render({ birth_year: 1900, death_year: 1970 }, true)
    expect(cardCount(html)).toBe(3)
    expect(html).toContain(dict.longevity)
  })

  test('renders no age text for a living member without a birth year', () => {
    const html = render({})
    expect(cardCount(html)).toBe(1)
    expect(html).not.toContain(dict.yearsOldLabel)
  })
})
