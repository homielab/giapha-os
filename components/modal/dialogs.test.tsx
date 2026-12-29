import { describe, expect, mock, test } from 'bun:test'

import type { Connector } from '@/connectors'
import { messages } from '@/lib/i18n/messages'
import { browserPage } from '@/utils/testing/browserPage'

const page = browserPage()
const dict = messages.vi
const never = () => new Promise<never>(() => {})
const noop = () => {}

describe('a form with unsaved changes', () => {
  const event = {
    id: 'e1',
    name: 'Họp họ',
    content: null,
    event_date: '2026-05-01',
    location: null,
    created_by: null
  }
  const openEdited = async () => {
    const { default: CustomEventModal } =
      await import('@/components/modal/CustomEventModal')
    const onClose = mock(noop)
    await page.render(
      <CustomEventModal isOpen onClose={onClose} eventToEdit={event} />
    )
    const field = [...document.querySelectorAll('input')].find(
      (input) => input.value === event.name
    )!
    await page.type(field, 'Họp họ đầu năm')
    field.focus()
    return { field, onClose }
  }

  test('Esc closes only the question on top, and never the form', async () => {
    const { field, onClose } = await openEdited()
    for (let press = 1; press <= 6; press++) {
      await page.pressEscape()
      // Odd presses ask, even ones answer "keep editing"
      expect(page.dialogs()).toHaveLength(press % 2 ? 2 : 1)
      expect(field.value).toBe('Họp họ đầu năm')
    }
    expect(onClose).not.toHaveBeenCalled()
  })

  test('a click outside asks, and only "discard" closes', async () => {
    const { onClose } = await openEdited()
    await page.clickOutside()
    expect(page.dialogs()).toHaveLength(2)
    expect(
      await page.until(
        () => document.activeElement?.textContent === dict.keepEditing
      )
    ).toBe(true)
    expect(onClose).not.toHaveBeenCalled()
    await page.clickButton(dict.discardChanges)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('work in progress keeps the dialog open', () => {
  const closeAttempts = async () => {
    await page.pressEscape()
    await page.clickOutside()
  }

  test('import', async () => {
    const { default: ImportConfirmModal } =
      await import('@/components/data/ImportConfirmModal')
    const onCancel = mock(noop)
    const modal = (isImporting: boolean) => (
      <ImportConfirmModal
        fileName='nhanh.ged'
        summary={{ persons: 3, relationships: 2, events: 0, exportedAt: null }}
        locale='vi'
        isImporting={isImporting}
        isDownloading={false}
        downloadError={null}
        onDownloadBackup={noop}
        onCancel={onCancel}
        onConfirm={noop}
      />
    )
    await page.render(modal(true))
    await closeAttempts()
    expect(onCancel).not.toHaveBeenCalled()
    await page.render(modal(false))
    await closeAttempts()
    expect(onCancel).toHaveBeenCalledTimes(2)
  })

  test('upload', async () => {
    const { default: UploadModal } =
      await import('@/components/modal/UploadModal')
    const onClose = mock(noop)
    await page.render(
      <UploadModal
        isOpen
        onClose={onClose}
        onSuccess={noop}
        initialData={{
          id: 'a1',
          title: 'Giỗ tổ',
          description: null,
          event_date: null,
          image_url: 'a.jpg',
          created_at: '2024-03-16T00:00:00Z',
          created_by: null
        }}
      />,
      { session: { current: never } } as unknown as Partial<Connector>
    )
    await page.clickButton(dict.saveChanges)
    await closeAttempts()
    expect(onClose).not.toHaveBeenCalled()
    expect(page.dialogs()).toHaveLength(1)
  })

  test('apply', async () => {
    const { default: LunarRecompute } =
      await import('@/components/data/LunarRecompute')
    const row = {
      id: '5b0f1c5e-6a34-4d0b-9d5a-3c1f4e6a7b80',
      full_name: 'Nguyễn Văn An',
      death_year: 2020,
      death_month: 1,
      death_day: 25,
      death_lunar_year: 2020,
      death_lunar_month: 3,
      death_lunar_day: 9
    }
    let reads = 0
    const select = () => (reads++ === 0 ? Promise.resolve([row]) : never())
    await page.render(<LunarRecompute />, {
      gateway: { select }
    } as unknown as Partial<Connector>)
    await page.clickButton(dict.dataToolCheck)
    await page.run(() =>
      document.querySelector<HTMLElement>('tbody [type=checkbox]')?.click()
    )
    await page.clickButton(dict.lunarRecomputeApply.replace('{count}', '1'))
    expect(page.dialogs()).toHaveLength(1)
    await page.clickButton(dict.lunarRecomputeConfirmContinue)
    expect(reads).toBe(2)
    await closeAttempts()
    expect(page.dialogs()).toHaveLength(1)
  })
})
