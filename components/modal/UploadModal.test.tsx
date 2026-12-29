import { describe, expect, test } from 'bun:test'

import type { GalleryItem } from '@/core/types'
import { browserPage } from '@/utils/testing/browserPage'

const page = browserPage()
const noop = () => {}
const loadModal = async () =>
  (await import('@/components/modal/UploadModal')).default

const item: GalleryItem = {
  id: 'a1',
  title: 'Giỗ tổ 2024',
  description: 'Cả họ về quê',
  event_date: '2024-03-15',
  image_url: 'https://example.com/a.jpg',
  created_at: '2024-03-16T00:00:00Z',
  created_by: null
}

describe('UploadModal', () => {
  test('editing fills the saved fields and shows the current photo', async () => {
    const UploadModal = await loadModal()
    const html = await page.render(
      <UploadModal isOpen onClose={noop} onSuccess={noop} initialData={item} />
    )
    expect(html).toContain('value="Giỗ tổ 2024"')
    expect(html).toContain('value="2024-03-15"')
    expect(html).toContain('Cả họ về quê')
    expect(html).toContain('src="https://example.com/a.jpg"')
  })

  test('adding starts blank with no photo', async () => {
    const UploadModal = await loadModal()
    const html = await page.render(
      <UploadModal isOpen onClose={noop} onSuccess={noop} />
    )
    expect(html).not.toContain('Giỗ tổ 2024')
    expect(html).not.toContain('example.com')
  })
})
