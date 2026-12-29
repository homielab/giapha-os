import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { afterAll, afterEach, beforeAll } from 'bun:test'
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'

import type { Connector } from '@/connectors'
import { interpolate } from '@/lib/i18n/interpolate'
import { messages } from '@/lib/i18n/messages'

/**
 * A page in a simulated browser, for what the server renders nothing of (dialogs)
 * and for keys, clicks and focus. Call it once at the top of a test file, and import
 * the component inside the test (`await import(…)`): libraries look for the browser
 * when they load.
 */
export function browserPage() {
  let root: Root | undefined

  beforeAll(() => {
    GlobalRegistrator.register({ url: 'http://localhost/' })
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  })
  afterEach(async () => {
    const { act } = await import('react')
    await act(async () => root?.unmount())
    root = undefined
    document.body.replaceChildren()
  })
  afterAll(async () => {
    Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT')
    await GlobalRegistrator.unregister()
  })

  /** Runs `action` and waits for the two frames a dialog needs to open or close. */
  const run = async (action: () => unknown) => {
    const { act } = await import('react')
    await act(async () => {
      await action()
      for (let i = 0; i < 2; i++)
        await new Promise((done) => requestAnimationFrame(done))
    })
  }

  return {
    run,
    /** Waits (up to a second) until `condition` holds, and says whether it does. */
    until: async (condition: () => boolean) => {
      const end = Date.now() + 1000
      while (!condition() && Date.now() < end) await run(() => {})
      return condition()
    },
    /** Shows `node` in Vietnamese, in place of what was there. */
    render: async (node: ReactNode, connector: Partial<Connector> = {}) => {
      const [{ createRoot }, { I18nContext }, { ConnectorProvider }] =
        await Promise.all([
          import('react-dom/client'),
          import('@/lib/i18n/useI18n'),
          import('@/lib/data/ConnectorProvider')
        ])
      const dict = messages.vi
      root ??= createRoot(
        document.body.appendChild(document.createElement('div'))
      )
      await run(() =>
        root?.render(
          <ConnectorProvider
            connector={
              { gateway: {}, procedures: {}, ...connector } as Connector
            }>
            <I18nContext.Provider
              value={{
                locale: 'vi',
                messages: dict,
                setLocale: () => {},
                t: (key, values) => interpolate(dict[key], values)
              }}>
              {node}
            </I18nContext.Provider>
          </ConnectorProvider>
        )
      )
      return document.body.innerHTML
    },
    /** Presses Esc where the focus is. */
    pressEscape: () =>
      run(() =>
        document.activeElement?.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'Escape',
            bubbles: true,
            cancelable: true
          })
        )
      ),
    /** Clicks the dimmed page behind the dialogs. */
    clickOutside: () =>
      run(() => document.querySelector<HTMLElement>('.vui-overlay')?.click()),
    clickButton: (label: string) =>
      run(() =>
        [...document.querySelectorAll('button')]
          .findLast((button) => button.textContent?.trim() === label)
          ?.click()
      ),
    type: (field: HTMLInputElement, text: string) =>
      run(() => {
        // React reads a change only when the value is set past its own setter
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value'
        )?.set?.call(field, text)
        field.dispatchEvent(new Event('input', { bubbles: true }))
      }),
    dialogs: () => [
      ...document.querySelectorAll<HTMLElement>(
        '[role=dialog][data-open], [role=alertdialog][data-open]'
      )
    ]
  }
}
