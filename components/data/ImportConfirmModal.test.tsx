import { describe, expect, test } from 'bun:test'

import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'
import type { ImportMode } from '@/utils/appendImport'
import {
  onDuplicateScanRequest,
  requestDuplicateScan
} from '@/utils/duplicateScanTrigger'
import { browserPage } from '@/utils/testing/browserPage'

const page = browserPage()
const noop = () => {}
const dict = messages.vi

async function render(mode?: ImportMode) {
  const { default: ImportConfirmModal } =
    await import('@/components/data/ImportConfirmModal')
  return page.render(
    <ImportConfirmModal
      fileName='nhanh.ged'
      summary={{ persons: 3, relationships: 2, events: 0, exportedAt: null }}
      mode={mode}
      onModeChange={noop}
      locale='vi'
      isImporting={false}
      isDownloading={false}
      downloadError={null}
      onDownloadBackup={noop}
      onCancel={noop}
      onConfirm={noop}
    />
  )
}

const text = (html: string) => html.replace(/<[^>]+>/g, ' ')

describe('import confirmation modes', () => {
  test('replace stays the default, with the old warnings', async () => {
    const html = text(await render())
    expect(html).toContain(dict.restoreConfirmTitle)
    expect(html).toContain(dict.restoreIrreversible)
    expect(html).toContain(dict.restoreContinue)
    expect(html).toContain(dict.importModeReplace)
    expect(html).toContain(dict.importModeAppend)
    expect(html).not.toContain(dict.appendNotes)
  })

  test('append previews what is added and that photos are not', async () => {
    const html = text(await render('append'))
    expect(html).toContain(dict.appendConfirmTitle)
    expect(html).toContain(
      interpolate(dict.appendFileContains, {
        persons: 3,
        relationships: 2,
        events: 0
      })
    )
    expect(html).toContain(dict.appendNotes)
    expect(html).toContain(dict.appendConfirm)
    expect(html).not.toContain(dict.restoreIrreversible)
  })
})

describe('duplicate scan request', () => {
  test('reaches the listener until it unsubscribes', () => {
    const target = new EventTarget()
    let runs = 0
    const stop = onDuplicateScanRequest(() => runs++, target)
    requestDuplicateScan(target)
    stop()
    requestDuplicateScan(target)
    expect(runs).toBe(1)
  })
})
