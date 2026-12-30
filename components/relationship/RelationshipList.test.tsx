import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import RelationshipList from '@/components/relationship/RelationshipList'
import type { EnrichedRelationship } from '@/components/relationship/relationshipTypes'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const dict = messages.vi

const oneChild = {
  id: 'r1',
  type: 'biological_child',
  direction: 'child',
  note: null,
  targetPerson: {
    id: 'p2',
    full_name: 'Con',
    gender: 'male',
    avatar_url: null
  }
} as unknown as EnrichedRelationship

function render(
  canEdit: boolean,
  isAdmin: boolean,
  relationships = [oneChild]
) {
  return renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: dict,
        setLocale: () => {},
        t: (key, values) => interpolate(dict[key], values)
      }}>
      <RelationshipList
        relationships={relationships}
        canEdit={canEdit}
        isAdmin={isAdmin}
        onPersonClick={() => {}}
        onDelete={() => {}}
        onEditDivorce={() => {}}
      />
    </I18nContext.Provider>
  )
}

describe('RelationshipList', () => {
  test('hides delete buttons and empty groups when not editing', () => {
    const html = render(false, false)
    expect(html).toContain('Con')
    expect(html).not.toContain(dict.deleteRelationship)
    expect(html).not.toContain(dict.noFamilyInfo)
  })

  test('shows delete buttons while editing', () => {
    const html = render(true, true)
    expect(html).toContain(dict.deleteRelationship)
  })

  test('a divorced spouse says so; the divorce button is for spouses, while editing', () => {
    const spouse = (more: Partial<EnrichedRelationship>) => [
      { ...oneChild, type: 'marriage', direction: 'spouse', ...more } as const
    ]
    const button = interpolate(dict.divorceFrom, { name: 'Con' })
    expect(render(false, false, spouse({}))).not.toContain(dict.divorced)
    expect(render(false, false, spouse({ divorced: true }))).toContain(
      dict.divorced
    )
    const html = render(
      true,
      true,
      spouse({ divorced: true, divorceYear: 1995 })
    )
    expect(html).toContain(interpolate(dict.divorcedInYear, { year: 1995 }))
    expect(html).toContain(button)
    expect(render(false, false, spouse({}))).not.toContain(button)
    expect(render(true, true)).not.toContain(button)
  })
})
