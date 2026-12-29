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

function render(canEdit: boolean, isAdmin: boolean) {
  return renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: dict,
        setLocale: () => {},
        t: (key, values) => interpolate(dict[key], values)
      }}>
      <RelationshipList
        relationships={[oneChild]}
        canEdit={canEdit}
        isAdmin={isAdmin}
        onPersonClick={() => {}}
        onDelete={() => {}}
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
})
