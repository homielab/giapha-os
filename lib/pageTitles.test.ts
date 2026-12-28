import path from 'node:path'

import { Glob } from 'bun'
import { describe, expect, test } from 'bun:test'

import { messages } from './i18n/messages'
import { PAGE_TITLES, pageTitleKey } from './pageTitles'

const root = path.join(import.meta.dir, '..')

/** The address of every page both builds have: a plain `page.tsx`. */
function sharedPages() {
  return [...new Glob('app/**/page.tsx').scanSync(root)].map(
    (file) => '/' + path.dirname(file).split(path.sep).slice(1).join('/')
  )
}

describe('page titles', () => {
  test('every page of both builds has one', () => {
    const pages = sharedPages()
    expect(pages.length).toBeGreaterThan(0)
    expect(pages.filter((page) => !(page in PAGE_TITLES))).toEqual([])
  })

  test('every title is a text of the dictionaries', () => {
    for (const key of Object.values(PAGE_TITLES)) {
      expect(messages.vi[key]).toBeString()
      expect(messages.en[key]).toBeString()
    }
  })

  test('are found for the address as a static file server writes it', () => {
    const [page, key] = Object.entries(PAGE_TITLES)[0]
    expect(pageTitleKey(page)).toBe(key)
    expect(pageTitleKey(`${page}/`)).toBe(key)
    expect(pageTitleKey(`${page}.html`)).toBe(key)
    expect(pageTitleKey('/no-such-page')).toBeUndefined()
  })
})
