'use client'

import { useEffect, useSyncExternalStore, type ComponentProps } from 'react'

import {
  buttonProps,
  cx,
  followSystemTheme,
  getTheme,
  setTheme
} from '@/components/ui/vui'

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme']
  })
  return () => observer.disconnect()
}

export interface ThemeToggleProps extends Omit<
  ComponentProps<'button'>,
  'children'
> {
  /** Accessible name while the page is light: what a press does. */
  toDarkLabel?: string
  /** Accessible name while the page is dark. */
  toLightLabel?: string
}

/**
 * Switches <html data-theme> and remembers the choice. Pair with THEME_INIT_SCRIPT.
 * A hover hint: wrap it in Tooltip with the same words (no title, it would repeat the name).
 */
export function ThemeToggle({
  toDarkLabel = 'Chuyển sang giao diện tối',
  toLightLabel = 'Chuyển sang giao diện sáng',
  className,
  onClick,
  ...props
}: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, getTheme, () => 'light')
  // Until the user picks a theme, keep following the OS.
  useEffect(() => followSystemTheme(), [])
  const dark = theme === 'dark'
  const label = dark ? toLightLabel : toDarkLabel
  return (
    <button
      type='button'
      {...buttonProps({ variant: 'secondary', size: 'sm', iconOnly: true })}
      className={cx('vui-btn', className)}
      aria-label={label}
      {...props}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setTheme(dark ? 'light' : 'dark')
      }}>
      <svg
        viewBox='0 0 24 24'
        width='16'
        height='16'
        aria-hidden='true'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'>
        {dark ? (
          <>
            <circle cx='12' cy='12' r='4' />
            <path d='M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' />
          </>
        ) : (
          <path d='M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z' />
        )}
      </svg>
    </button>
  )
}
