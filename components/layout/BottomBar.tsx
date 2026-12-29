'use client'

import { SearchIcon } from '@homielab/vui-react/icons'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import {
  BAR_ITEM_CLASS,
  BAR_LINKS,
  currentBarHref
} from '@/components/layout/bottomBarItems'
import HeaderMenu from '@/components/layout/HeaderMenu'
import { memberSearchDialog } from '@/components/lazyParts'
import { useI18n } from '@/lib/i18n/useI18n'
import { preloadProps } from '@/lib/lazyPart'
import { setMemberSearchOpen } from '@/utils/memberSearchOpen'
import { watchTyping } from '@/utils/typingWatch'

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file',
  'range',
  'color',
  'image',
  'hidden'
])

function isTextField(el: unknown): boolean {
  if (!(el instanceof HTMLElement)) return false
  // A dialog covers the bar anyway, and the bar must stay focusable so the
  // focus can go back to the item that opened the dialog. A popover is a dialog
  // by role only: it leaves the bar in view.
  if (el.closest('[role=dialog]:not(.vui-popover), [role=alertdialog]'))
    return false
  if (el instanceof HTMLTextAreaElement || el.isContentEditable) return true
  if (el instanceof HTMLInputElement) {
    return !NON_TEXT_INPUT_TYPES.has((el.type || 'text').toLowerCase())
  }
  return false
}

/**
 * Fixed phone navigation bar below `sm`: Home, Family tree, Events, Search and More.
 * Hides while a text field has focus so the on-screen keyboard is not crowded, and
 * publishes its measured height to `--bottom-bar` so pages stay clear of it.
 */
export default function BottomBar() {
  const { t } = useI18n()
  const pathname = usePathname()
  const current = currentBarHref(pathname)
  const navRef = useRef<HTMLElement>(null)
  const [typing, setTyping] = useState(false)

  // Hide while a text field is focused: the on-screen keyboard is open,
  // and the visual viewport is unreliable on iOS. The bar comes back only
  // after a press has ended, so a tap on Save still lands on Save.
  useEffect(() => watchTyping(document, isTextField, setTyping), [])

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const update = () => {
      document.documentElement.style.setProperty(
        '--bottom-bar',
        `${nav.offsetHeight}px`
      )
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(nav)
    return () => {
      observer.disconnect()
      document.documentElement.style.removeProperty('--bottom-bar')
    }
  }, [typing])

  return (
    <nav
      ref={navRef}
      data-bottom-bar=''
      aria-label={t('navMain')}
      hidden={typing}
      className='fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-raised pb-[env(safe-area-inset-bottom)] sm:hidden print:hidden'>
      {BAR_LINKS.map(({ href, icon: Icon, labelKey }) => (
        <Link
          key={href}
          href={href}
          className={BAR_ITEM_CLASS}
          aria-current={current === href ? 'page' : undefined}>
          <Icon className='size-5 shrink-0' aria-hidden='true' />
          <span className='max-w-full break-words'>{t(labelKey)}</span>
        </Link>
      ))}
      <button
        type='button'
        aria-haspopup='dialog'
        {...preloadProps(memberSearchDialog)}
        onClick={() => setMemberSearchOpen(true)}
        className={BAR_ITEM_CLASS}>
        <SearchIcon className='size-5 shrink-0' aria-hidden='true' />
        <span className='max-w-full break-words'>{t('navSearch')}</span>
      </button>
      <HeaderMenu placement='bar' />
    </nav>
  )
}
