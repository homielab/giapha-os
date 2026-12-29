import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import { SelectorDropdown } from '@/components/member/PersonSelectorParts'
import type { Person } from '@/core/types'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

test('choosing a person never submits the form the picker is in', () => {
  const html = renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: messages.vi,
        setLocale: () => {},
        t: (key) => messages.vi[key]
      }}>
      <SelectorDropdown
        showAllOption
        searchTerm=''
        onSearchTermChange={() => {}}
        resolvedAllOptionLabel='All'
        onSelect={() => {}}
        onClose={() => {}}
        listId='list'
        filteredPersons={[{ id: 'p1', full_name: 'An' } as Person]}
      />
    </I18nContext.Provider>
  )
  const options = html.match(/<button[^>]*role="option"[^>]*>/g) ?? []
  expect(options).toHaveLength(2)
  for (const option of options) expect(option).toContain('type="button"')
})
