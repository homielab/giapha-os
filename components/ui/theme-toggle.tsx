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
  /**
   * `trong-dong`: the sun of the Ngọc Lũ drum face turns into the full moon. The button is
   * then a toggle (`aria-pressed`, pressed = dark) named by `label`, and the drawing shows
   * the theme in use.
   */
  variant?: 'default' | 'trong-dong'
  /** Accessible name of the `trong-dong` toggle: the dark theme it turns on. */
  label?: string
}

const SUN_RAYS =
  'M11.21 7.77L12 0.3L12.79 7.77ZM13.13 7.85L17.08 1.46L14.54 8.53ZM14.81 8.75L21.15 4.71L15.8 9.98ZM15.95 10.29L23.41 9.4L16.3 11.83ZM16.3 12.17L23.41 14.6L15.95 13.71ZM15.8 14.02L21.15 19.29L14.81 15.25ZM14.54 15.47L17.08 22.54L13.13 16.15ZM12.79 16.23L12 23.7L11.21 16.23ZM10.87 16.15L6.92 22.54L9.46 15.47ZM9.19 15.25L2.85 19.29L8.2 14.02ZM8.05 13.71L0.59 14.6L7.7 12.17ZM7.7 11.83L0.59 9.4L8.05 10.29ZM8.2 9.98L2.85 4.71L9.19 8.75ZM9.46 8.53L6.92 1.46L10.87 7.85Z'

/** The sky of the `trong-dong` toggle: rays, disc and halo, moved by CSS from aria-pressed. */
function TrongDongSky() {
  return (
    <svg
      className='vui-theme-toggle-sky'
      viewBox='0 0 24 24'
      width='18'
      height='18'
      aria-hidden='true'
      fill='currentColor'>
      <path className='vui-theme-toggle-rays' d={SUN_RAYS} />
      <circle className='vui-theme-toggle-disc' cx='12' cy='12' r='8' />
      <circle
        className='vui-theme-toggle-halo'
        cx='12'
        cy='12'
        r='10.8'
        fill='none'
        stroke='currentColor'
        strokeWidth='1.8'
        strokeLinecap='round'
        strokeDasharray='0 4.847'
      />
    </svg>
  )
}

/**
 * Switches <html data-theme> and remembers the choice. Pair with THEME_INIT_SCRIPT.
 * A hover hint: wrap it in Tooltip with the same words (no title, it would repeat the name).
 */
export function ThemeToggle({
  toDarkLabel = 'Chuyển sang giao diện tối',
  toLightLabel = 'Chuyển sang giao diện sáng',
  variant = 'default',
  label = 'Giao diện tối',
  className,
  onClick,
  ...props
}: ThemeToggleProps) {
  const theme = useSyncExternalStore(subscribe, getTheme, () => 'light')
  // Until the user picks a theme, keep following the OS.
  useEffect(() => followSystemTheme(), [])
  const dark = theme === 'dark'
  const trongDong = variant === 'trong-dong'
  return (
    <button
      type='button'
      {...buttonProps({ variant: 'secondary', size: 'sm', iconOnly: true })}
      className={cx('vui-btn', className)}
      aria-label={trongDong ? label : dark ? toLightLabel : toDarkLabel}
      aria-pressed={trongDong ? dark : undefined}
      {...props}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) setTheme(dark ? 'light' : 'dark')
      }}>
      {trongDong ? (
        <TrongDongSky />
      ) : (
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
      )}
    </button>
  )
}
