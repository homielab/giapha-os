import { describe, expect, test } from 'bun:test'

import type { LazyPopupProps } from '@/components/layout/LazyPopup'
import { messages } from '@/lib/i18n/messages'
import { lazyPart, type LazyPart } from '@/lib/lazyPart'
import { browserPage } from '@/utils/testing/browserPage'

const page = browserPage()
const vi = messages.vi

/** A part whose code arrives, or fails to, when the test says so. */
function controlled<P>(component: React.ComponentType<P>) {
  const requests: PromiseWithResolvers<{ default: typeof component }>[] = []
  const part = lazyPart(() => {
    const request = Promise.withResolvers<{ default: typeof component }>()
    requests.push(request)
    return request.promise
  })
  return {
    part,
    requests,
    arrive: () =>
      page.run(() => requests.at(-1)?.resolve({ default: component })),
    fail: () => page.run(() => requests.at(-1)?.reject(new Error('offline')))
  }
}

const waiting = () => document.querySelector<HTMLDialogElement>('dialog')
const button = (label: string) =>
  [...document.querySelectorAll('button')].find(
    (el) => el.textContent?.trim() === label
  )

test('a part is fetched once, and again only after a failure', async () => {
  const { part, requests, fail, arrive } = controlled(() => null)
  part.preload()
  const load = part.load().catch(() => 'failed')
  expect(requests).toHaveLength(1)
  await fail()
  expect(await load).toBe('failed')
  part.preload()
  await arrive()
  await part.load()
  expect(requests).toHaveLength(2)
  expect(part.current()).not.toBeNull()
})

describe('LazyDialog', () => {
  const Real = () => <p>real</p>
  const show = async (part: ReturnType<typeof controlled<object>>['part']) => {
    const { default: LazyDialog } =
      await import('@/components/layout/LazyDialog')
    let closed = 0
    const render = (open: boolean) =>
      page.render(
        <LazyDialog
          part={part}
          props={{}}
          open={open}
          onClose={() => closed++}
          label='p'
        />
      )
    await render(false)
    return { render, closed: () => closed }
  }

  test('fetches nothing until it opens, then waits in a dialog', async () => {
    const { part, requests, arrive } = controlled(Real)
    const { render, closed } = await show(part)
    expect(requests).toHaveLength(0)
    expect(waiting()).toBeNull()
    await render(true)
    expect(waiting()?.open).toBe(true)
    expect(waiting()?.textContent).toContain(vi.loadingMember)
    await page.run(() =>
      waiting()?.dispatchEvent(new Event('cancel', { cancelable: true }))
    )
    expect(closed()).toBe(1)
    await arrive()
    expect(waiting()).toBeNull()
    expect(document.body.textContent).toBe('real')
  })

  test('a failure can be tried again; a second one offers a reload', async () => {
    const { part, requests, fail, arrive } = controlled(Real)
    const { render } = await show(part)
    await render(true)
    await fail()
    expect(waiting()?.textContent).toContain(vi.partLoadFailed)
    await page.clickButton(vi.tryAgain)
    expect(waiting()?.textContent).toContain(vi.loadingMember)
    await fail()
    expect(waiting()?.textContent).toContain(vi.partLoadFailedAgain)
    expect(button(vi.reloadPage)).toBeDefined()
    // Closed and opened again: it starts over
    await render(false)
    await render(true)
    expect(requests).toHaveLength(3)
    await arrive()
    expect(document.body.textContent).toBe('real')
  })
})

describe('LazyPopup', () => {
  const Menu = ({ trigger }: LazyPopupProps) => (
    <>
      {trigger}
      <p>menu</p>
    </>
  )
  const show = async (part: LazyPart<LazyPopupProps>) => {
    const { default: LazyPopup } = await import('@/components/layout/LazyPopup')
    await page.render(
      <>
        <LazyPopup
          part={part}
          props={{}}
          popup='menu'
          label='p'
          trigger={(loading) => (
            <button type='button' aria-busy={loading}>
              open
            </button>
          )}
        />
        <input />
      </>
    )
  }

  test('the button shows the wait, then the menu takes its place', async () => {
    const { part, requests, arrive } = controlled(Menu)
    await show(part)
    await page.clickButton('open')
    await page.clickButton('open')
    expect(requests).toHaveLength(1)
    expect(button('open')?.getAttribute('aria-busy')).toBe('true')
    await arrive()
    expect(document.body.textContent).toContain('menu')
  })

  test('it stays closed for someone who moved on, and says when it fails', async () => {
    const { part, fail, arrive } = controlled(Menu)
    await show(part)
    await page.clickButton('open')
    await fail()
    expect(waiting()?.textContent).toContain(vi.partLoadFailed)
    await page.clickButton(vi.tryAgain)
    await page.run(() => document.querySelector('input')?.focus())
    await arrive()
    expect(waiting()).toBeNull()
    expect(document.body.textContent).not.toContain('menu')
    await page.clickButton('open')
    expect(document.body.textContent).toContain('menu')
  })
})
