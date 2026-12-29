import { describe, expect, test } from 'bun:test'

import type { GalleryItem } from '@/core/types'
import { browserPage } from '@/utils/testing/browserPage'

const page = browserPage()
const noop = () => {}

const item: GalleryItem = {
  id: 'a1',
  title: 'Giỗ tổ 2024',
  description: null,
  event_date: '2024-03-15',
  image_url: 'https://example.com/a.jpg',
  created_at: '2024-03-16T00:00:00Z',
  created_by: null
}

describe('GalleryLightbox navigation', () => {
  const lightbox = async (position: number, total: number) => {
    const { default: GalleryLightbox } =
      await import('@/components/gallery/GalleryLightbox')
    return page.render(
      <GalleryLightbox
        item={item}
        isDeleting={false}
        onClose={noop}
        onDelete={noop}
        position={position}
        total={total}
        onPrev={noop}
        onNext={noop}
      />
    )
  }
  const button = (html: string, label: string) =>
    html.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0] ?? ''

  test('first image: previous disabled, next enabled, counter shown', async () => {
    const html = await lightbox(1, 3)
    expect(button(html, 'Ảnh trước')).toContain('disabled=""')
    expect(button(html, 'Ảnh sau')).not.toContain('disabled=""')
    expect(html).toContain('Ảnh 1/3')
  })

  test('last image: next disabled', async () => {
    const html = await lightbox(3, 3)
    expect(button(html, 'Ảnh trước')).not.toContain('disabled=""')
    expect(button(html, 'Ảnh sau')).toContain('disabled=""')
  })

  test('a single image has no navigation', async () => {
    const html = await lightbox(1, 1)
    expect(html).not.toContain('Ảnh trước')
    expect(html).not.toContain('Ảnh 1/1')
  })
})
