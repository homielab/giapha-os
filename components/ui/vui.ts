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

/**
 * Backspace or Delete beside a separator of a grouped number (the dot in 1.000, the space in
 * 0912 345): the text without the digit past the separator, and how many digits stay before the
 * caret. Null when the key would delete a digit (or a selection) as usual.
 */
export function deleteOverSeparator(
  text: string,
  start: number | null,
  end: number | null,
  key: string,
  digit = /\d/
) {
  if (start === null || start !== end) return null
  let at: number
  if (key === 'Backspace' && start > 0 && !digit.test(text[start - 1])) {
    at = start - 2
    while (at >= 0 && !digit.test(text[at])) at--
  } else if (
    key === 'Delete' &&
    start < text.length &&
    !digit.test(text[start])
  ) {
    at = start + 1
    while (at < text.length && !digit.test(text[at])) at++
    if (at >= text.length) return null
  } else return null
  if (at < 0) return null
  const before = [...text.slice(0, Math.min(at, start))].filter((c) =>
    digit.test(c)
  ).length
  return { text: text.slice(0, at) + text.slice(at + 1), before }
}

/** Calls onReset when the form around an element is reset (form.reset(), a reset button). */
export function onFormReset(el: HTMLElement | null, onReset: () => void) {
  const form = el?.closest('form')
  if (!form) return
  form.addEventListener('reset', onReset)
  return () => form.removeEventListener('reset', onReset)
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

const savedTheme = (): Theme | null => {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

/**
 * While the user has made no choice, follow the OS when it switches. Returns a cleanup.
 * A page without THEME_INIT_SCRIPT gets its theme here, late but right.
 */
export function followSystemTheme(): () => void {
  const query = matchMedia('(prefers-color-scheme: dark)')
  const root = document.documentElement
  if (!root.dataset.theme) root.dataset.theme = savedTheme() ?? systemTheme()
  const onChange = () => {
    if (!savedTheme()) root.dataset.theme = systemTheme()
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
