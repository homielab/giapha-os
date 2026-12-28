import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import MemberListToolbar from '@/components/member/MemberListToolbar'
import { MemberListContext } from '@/context/memberListViewContext'
import { generationFilterOption } from '@/core/members/memberFilters'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import { I18nContext } from '@/lib/i18n/useI18n'

const vi = messages.vi

const render = (
  props: { filterOption?: string; canEdit?: boolean; open?: boolean } = {}
) =>
  renderToStaticMarkup(
    <I18nContext.Provider
      value={{
        locale: 'vi',
        messages: vi,
        setLocale: () => {},
        t: (key, values) => interpolate(vi[key], values)
      }}>
      <MemberListContext.Provider
        value={{
          memberModalId: null,
          setMemberModalId: () => {},
          showCreateMember: false,
          setShowCreateMember: () => {},
          showAvatar: true,
          setShowAvatar: () => {},
          view: 'list',
          setView: () => {},
          rootId: null,
          setRootId: () => {}
        }}>
        <MemberListToolbar
          searchTerm=''
          onSearchTermChange={() => {}}
          filterOption={props.filterOption ?? 'all'}
          generations={[1, 2]}
          onFilterOptionChange={() => {}}
          sortOption='generation_asc'
          onSortOptionChange={() => {}}
          canEdit={props.canEdit ?? true}
          defaultPanelOpen={props.open}
        />
      </MemberListContext.Provider>
    </I18nContext.Provider>
  )

describe('the member list toolbar', () => {
  test('only editors can add a member', () => {
    expect(render()).toContain(`aria-label="${vi.addMember}"`)
    expect(render({ canEdit: false })).not.toContain(vi.addMember)
  })

  test('the closed panel says which filter is on', () => {
    expect(render()).not.toContain('vui-badge')
    for (const [filterOption, filter] of [
      ['deceased', vi.deceased],
      [generationFilterOption(2), interpolate(vi.filterGeneration, { n: 2 })]
    ]) {
      const html = render({ filterOption })
      expect(html).toContain('aria-expanded="false"')
      expect(html).toContain('vui-badge')
      expect(html).toContain(interpolate(vi.filterAndSortActive, { filter }))
    }
  })

  test('the open panel clears a filter only when one is on', () => {
    expect(render({ open: true })).not.toContain(vi.clearFilters)
    expect(render({ open: true, filterOption: 'male' })).toContain(
      vi.clearFilters
    )
  })
})
