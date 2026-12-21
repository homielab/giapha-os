// Small helpers shared by the VUI components.

import type { Ref, RefCallback } from 'react'

/** Joins class names, skipping falsy ones. */
export function cx(...names: Array<string | false | null | undefined>) {
  return names.filter(Boolean).join(' ')
}

/**
 * One ref callback that hands the node to every ref given (objects or callbacks,
 * React 19 cleanups included), so a component can keep its own ref and still
 * honour the caller's.
 */
export function mergeRefs<T>(
  ...refs: Array<Ref<T> | undefined>
): RefCallback<T> {
  return (node) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === 'function') {
        const cleanup = ref(node)
        return typeof cleanup === 'function' ? cleanup : () => ref(null)
      }
      if (ref) {
        ref.current = node
        return () => {
          ref.current = null
        }
      }
    })
    return () => cleanups.forEach((cleanup) => cleanup?.())
  }
}

/** Base UI props with a plain string className, so the vui-* classes can be merged in. */
export type WithClassName<P> = Omit<P, 'className'> & { className?: string }

export type Theme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'vui-theme'

/**
 * Put this in <head> as an inline script, before the page paints: it sets
 * <html data-theme> from the saved choice, else from the system setting, so
 * the wrong theme never flashes.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

const systemTheme = (): Theme =>
  matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'

/** Sets and remembers a theme; 'system' forgets the choice and follows the OS again. */
export function setTheme(theme: Theme | 'system') {
  try {
    if (theme === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage off (private mode): the choice lasts for this page only.
  }
  document.documentElement.dataset.theme =
    theme === 'system' ? systemTheme() : theme
}

/** While the user has made no choice, follow the OS when it switches. Returns a cleanup. */
export function followSystemTheme(): () => void {
  const query = matchMedia('(prefers-color-scheme: dark)')
  const onChange = () => {
    let saved: string | null = null
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY)
    } catch {}
    if (saved !== 'light' && saved !== 'dark')
      document.documentElement.dataset.theme = systemTheme()
  }
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * The class and data attributes of a Button, for links and router links that
 * look like one: <Link href='/x' {...buttonProps({ variant: 'quiet' })} />.
 */
export function buttonProps({
  variant = 'primary',
  size = 'md',
  iconOnly = false
}: {
  variant?: 'primary' | 'secondary' | 'quiet' | 'accent' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  iconOnly?: boolean
} = {}) {
  return {
    className: 'vui-btn',
    'data-variant': variant,
    'data-size': size === 'md' ? undefined : size,
    'data-icon': iconOnly ? '' : undefined
  }
}
