import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import { Icon } from './icon'

const markup = (props: Partial<Parameters<typeof Icon>[0]>) =>
  renderToStaticMarkup(<Icon d='M0 0' {...props} />)

test('a small icon gets a heavier line, from its class or its size', () => {
  expect(markup({ className: 'size-4 mx-auto' })).toContain(
    'stroke-width="1.75"'
  )
  expect(markup({ size: 14 })).toContain('stroke-width="2"')
  expect(markup({ className: 'size-6' })).toContain('stroke-width="1.5"')
  expect(markup({ className: 'sm:size-3' })).toContain('stroke-width="1.5"')
})

test('an icon is decoration unless it has a label', () => {
  expect(markup({})).toContain('aria-hidden="true"')
  const named = markup({ label: 'Nam' })
  expect(named).toContain('role="img" aria-label="Nam"')
  expect(named).not.toContain('aria-hidden')
})
