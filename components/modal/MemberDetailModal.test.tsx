import { afterEach, describe, expect, test } from 'bun:test'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useState } from 'react'

import { openSqlite, type TestConnector } from '@/connectors/testing/sqlite'
import { MemberListContext } from '@/context/memberListViewContext'
import type { Profile } from '@/core/types'
import { messages } from '@/lib/i18n/messages'
import { personsRepository } from '@/repositories'
import { browserPage } from '@/utils/testing/browserPage'

const page = browserPage()
const vi = messages.vi
const STORED_NAME = 'Nguyễn Văn An'
const TYPED_NAME = 'Nguyễn Văn Bình'
const router = {} as NonNullable<React.ContextType<typeof AppRouterContext>>
const profile = { role: 'admin', is_active: true } as Profile

let db: TestConnector | undefined

afterEach(() => {
  db?.close()
  db = undefined
})

const headerButton = (label: string) =>
  document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)

const clickHeader = (label: string) =>
  page.run(() => headerButton(label)?.click())

const nameField = () =>
  document.querySelector<HTMLInputElement>('#member-full-name')

async function openModal(initial: {
  memberModalId?: string | null
  showCreateMember?: boolean
}) {
  db = await openSqlite()
  const person = await personsRepository(db.gateway).create({
    full_name: STORED_NAME,
    gender: 'male'
  })
  const [{ default: MemberDetailModal }, { UserProvider }] = await Promise.all([
    import('@/components/modal/MemberDetailModal'),
    import('@/components/layout/UserProvider')
  ])

  function Harness() {
    const [memberModalId, setMemberModalId] = useState<string | null>(
      initial.memberModalId === undefined ? person!.id : initial.memberModalId
    )
    const [showCreateMember, setShowCreateMember] = useState(
      initial.showCreateMember ?? false
    )
    return (
      <AppRouterContext.Provider value={router}>
        <UserProvider user={{ id: 'u1', email: null }} profile={profile}>
          <MemberListContext.Provider
            value={{
              memberModalId,
              setMemberModalId,
              showCreateMember,
              setShowCreateMember,
              showAvatar: true,
              setShowAvatar: () => {},
              view: 'list',
              setView: () => {},
              rootId: null,
              setRootId: () => {}
            }}>
            <MemberDetailModal />
          </MemberListContext.Provider>
        </UserProvider>
      </AppRouterContext.Provider>
    )
  }

  await page.render(<Harness />, db)
  return person!
}

async function openForEdit() {
  await openModal({})
  expect(await page.until(() => headerButton(vi.editMember) !== null)).toBe(
    true
  )
  await clickHeader(vi.editMember)
  expect(await page.until(() => nameField()?.value === STORED_NAME)).toBe(true)
}

describe('MemberDetailModal leave confirmation', () => {
  test('editing with a change: X asks; keepEditing keeps changes; X + discardChanges closes', async () => {
    await openForEdit()
    await page.type(nameField()!, TYPED_NAME)

    await clickHeader(vi.close)
    expect(page.dialogs()).toHaveLength(2)

    await page.clickButton(vi.keepEditing)
    expect(page.dialogs()).toHaveLength(1)
    expect(nameField()?.value).toBe(TYPED_NAME)

    await clickHeader(vi.close)
    expect(page.dialogs()).toHaveLength(2)

    await page.clickButton(vi.discardChanges)
    expect(await page.until(() => page.dialogs().length === 0)).toBe(true)
  })

  test('editing with a change: Back asks; keepEditing keeps changes; Back + discardChanges returns to details', async () => {
    await openForEdit()
    await page.type(nameField()!, TYPED_NAME)

    await clickHeader(vi.backToPrevious)
    expect(page.dialogs()).toHaveLength(2)

    await page.clickButton(vi.keepEditing)
    expect(page.dialogs()).toHaveLength(1)
    expect(nameField()?.value).toBe(TYPED_NAME)

    await clickHeader(vi.backToPrevious)
    expect(page.dialogs()).toHaveLength(2)

    await page.clickButton(vi.discardChanges)
    expect(
      await page.until(
        () =>
          page.dialogs().length === 1 &&
          document.querySelector('form') === null &&
          Boolean(page.dialogs()[0]?.textContent?.includes(STORED_NAME))
      )
    ).toBe(true)
  })

  test('editing with nothing changed: Back returns to details and X closes without asking', async () => {
    await openForEdit()

    await clickHeader(vi.backToPrevious)
    expect(
      await page.until(
        () =>
          page.dialogs().length === 1 &&
          document.querySelector('form') === null &&
          headerButton(vi.editMember) !== null
      )
    ).toBe(true)

    await clickHeader(vi.editMember)
    expect(await page.until(() => nameField()?.value === STORED_NAME)).toBe(
      true
    )

    await clickHeader(vi.close)
    expect(await page.until(() => page.dialogs().length === 0)).toBe(true)
  })

  test('creating: X asks when a name is typed, and closes at once when empty', async () => {
    await openModal({ memberModalId: null, showCreateMember: true })
    expect(await page.until(() => nameField() !== null)).toBe(true)

    await page.type(nameField()!, TYPED_NAME)
    await clickHeader(vi.close)
    expect(page.dialogs()).toHaveLength(2)

    await page.clickButton(vi.discardChanges)
    expect(await page.until(() => page.dialogs().length === 0)).toBe(true)

    db?.close()
    db = undefined

    await openModal({ memberModalId: null, showCreateMember: true })
    expect(await page.until(() => nameField() !== null)).toBe(true)

    await clickHeader(vi.close)
    expect(await page.until(() => page.dialogs().length === 0)).toBe(true)
  })

  test('detail view: X closes at once without asking', async () => {
    await openModal({})
    expect(await page.until(() => headerButton(vi.editMember) !== null)).toBe(
      true
    )

    await clickHeader(vi.close)
    expect(await page.until(() => page.dialogs().length === 0)).toBe(true)
  })

  test('Esc while editing with a change keeps the single dialog and the typed name', async () => {
    await openForEdit()
    await page.type(nameField()!, TYPED_NAME)
    nameField()!.focus()

    await page.pressEscape()
    expect(page.dialogs()).toHaveLength(1)
    expect(document.querySelector('form')).not.toBeNull()
    expect(nameField()?.value).toBe(TYPED_NAME)
  })
})
