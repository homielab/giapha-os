import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import Footer from '@/components/layout/Footer'

test('the footer links to the project, its maker and the design system', () => {
  const html = renderToStaticMarkup(<Footer />)
  for (const href of [
    'https://github.com/homielab/giapha-os',
    'https://homielab.com',
    'https://vui.homielab.com'
  ])
    expect(html).toContain(`href="${href}"`)
})
