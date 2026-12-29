import { describe, expect, test } from 'bun:test'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { ReactNode } from 'react'

import { MemberListContext } from '@/context/memberListViewContext'
import type { Profile } from '@/core/types'
import { AppConfigProvider } from '@/lib/data/AppConfigProvider'
import {
  LOCAL_APP_FEATURES,
  WEB_FEATURES,
  type AppFeatures
} from '@/lib/data/appFeatures'
import { messages } from '@/lib/i18n/messages'
import { ICS_REMIND_CHOICES } from '@/utils/icsExport'
import { browserPage } from '@/utils/testing/browserPage'

const page = browserPage()
const vi = messages.vi
const router = {} as NonNullable<React.ContextType<typeof AppRouterContext>>

const popup = () =>
  document.querySelector<HTMLElement>(':is(.vui-popover, .vui-menu)[data-open]')
const button = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('button')].find(
    (el) => (el.getAttribute('aria-label') ?? el.textContent?.trim()) === label
  )
/** Opens the menu of a button and returns what it shows. */
async function open(label: string) {
  await page.run(() => button(label)?.click())
  expect(await page.until(() => popup() !== null)).toBe(true)
  return popup()!
}
const press = (key: string) =>
  page.run(() =>
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    )
  )

describe('MemberActions', () => {
  const show = async (around: (node: ReactNode) => ReactNode = (n) => n) => {
    const { default: MemberActions } =
      await import('@/components/member/MemberActions')
    await page.render(
      <AppRouterContext.Provider value={router}>
        {around(<MemberActions memberId='p' canEdit printTitle='p' />)}
      </AppRouterContext.Provider>
    )
  }

  test('the menu holds print, then delete; arrow keys move, Esc returns the focus', async () => {
    await show()
    const menu = await open(vi.moreActions)
    const items = [...menu.querySelectorAll('[role=menuitem]')]
    expect(items.map((item) => item.textContent)).toEqual([
      vi.printProfile,
      vi.deleteProfile
    ])
    expect(await page.until(() => menu.contains(document.activeElement))).toBe(
      true
    )
    await press('End')
    expect(
      await page.until(() => document.activeElement === items.at(-1))
    ).toBe(true)
    await page.pressEscape()
    expect(await page.until(() => popup() === null)).toBe(true)
    expect(
      await page.until(() => document.activeElement === button(vi.moreActions))
    ).toBe(true)
  })

  test('inside a dialog, Esc closes the menu and leaves the dialog', async () => {
    const { Dialog, DialogContent, DialogTitle } =
      await import('@homielab/vui-react/dialog')
    let closed = 0
    await show((node) => (
      <Dialog open onOpenChange={() => closed++}>
        <DialogContent>
          <DialogTitle>p</DialogTitle>
          {node}
        </DialogContent>
      </Dialog>
    ))
    const menu = await open(vi.moreActions)
    expect(await page.until(() => menu.contains(document.activeElement))).toBe(
      true
    )
    await page.pressEscape()
    expect(await page.until(() => popup() === null)).toBe(true)
    expect(closed).toBe(0)
    expect(page.dialogs()).toHaveLength(1)
    await page.pressEscape()
    expect(closed).toBe(1)
  })
})

test('CalendarExportMenu offers every reminder choice and the download', async () => {
  const { default: CalendarExportMenu } =
    await import('@/components/events/CalendarExportMenu')
  await page.render(<CalendarExportMenu persons={[]} customEvents={[]} />)
  const panel = await open(vi.addToCalendar)
  expect(panel.textContent).toContain(vi.icsRemindLabel)
  expect(panel.textContent).toContain(vi.downloadCalendarFile)
  expect(panel.querySelectorAll('option')).toHaveLength(
    ICS_REMIND_CHOICES.length
  )
})

test('the member list panel clears a filter only when one is on, and stays open', async () => {
  const { default: MemberListToolbar } =
    await import('@/components/member/MemberListToolbar')
  const show = (filterOption: string) =>
    page.render(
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
          filterOption={filterOption}
          generations={[1, 2]}
          onFilterOptionChange={(option) => void (chosen = option)}
          sortOption='generation_asc'
          onSortOptionChange={() => {}}
          canEdit
        />
      </MemberListContext.Provider>
    )
  let chosen = ''
  await show('all')
  const panel = await open(vi.filterAndSort)
  expect(panel.textContent).not.toContain(vi.clearFilters)
  await show('male')
  expect(panel.textContent).toContain(vi.clearFilters)
  await page.clickButton(vi.clearFilters)
  expect(chosen).toBe('all')
  expect(popup()).toBe(panel)
})

describe('HeaderMenu', () => {
  const EMAIL = 'van@example.com'
  const show = async (features: AppFeatures, placement?: 'header' | 'bar') => {
    const [{ default: HeaderMenu }, { UserProvider }] = await Promise.all([
      import('@/components/layout/HeaderMenu'),
      import('@/components/layout/UserProvider')
    ])
    const profile = { role: 'admin', is_active: true } as Profile
    await page.render(
      <AppRouterContext.Provider value={router}>
        <AppConfigProvider
          value={{
            siteName: 'Họ Vạn',
            shortName: 'Vạn',
            locale: 'vi',
            ...features,
            session: { userId: 'u1', isAdmin: true, isEditor: true }
          }}>
          <UserProvider
            user={{ id: 'u1', email: features.accounts ? EMAIL : null }}
            profile={profile}>
            <HeaderMenu placement={placement} />
          </UserProvider>
        </AppConfigProvider>
      </AppRouterContext.Provider>,
      { accounts: features.accounts ? ({} as never) : null }
    )
  }

  test('with accounts it starts with the e-mail and ends with sign out', async () => {
    await show(WEB_FEATURES)
    const panel = await open(vi.account)
    expect(panel.textContent).toStartWith(`${vi.account}${EMAIL}`)
    expect(panel.textContent).toContain(vi.admin)
    expect(panel.textContent).toEndWith(vi.logout)
  })

  test('without accounts it has no account block and keeps the rest', async () => {
    await show(LOCAL_APP_FEATURES, 'bar')
    const panel = await open(vi.navMore)
    expect(panel.textContent).not.toContain(vi.logout)
    expect(panel.textContent).not.toStartWith(vi.account)
    expect(panel.textContent).toContain(vi.admin)
    expect(panel.querySelector('a[href="/trees"]')).not.toBeNull()
  })

  test('one text size always stays chosen', async () => {
    await show(LOCAL_APP_FEATURES)
    const panel = await open(vi.menu)
    const chosen = () =>
      [...panel.querySelectorAll('[aria-pressed=true]')].map((el) =>
        el.getAttribute('aria-label')
      )
    expect(chosen()).toEqual([vi.textSizeNormal])
    for (let i = 0; i < 2; i++) {
      await page.run(() => button(vi.textSizeLarge)?.click())
      expect(chosen()).toEqual([vi.textSizeLarge])
      expect(document.documentElement.dataset.textSize).toBe('large')
    }
    await page.run(() => button(vi.textSizeNormal)?.click())
  })
})
