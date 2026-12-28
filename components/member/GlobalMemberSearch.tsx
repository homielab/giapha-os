'use client'

import { AnimatePresence } from 'framer-motion'
import { Search } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'

import MemberSearchDialog from '@/components/member/MemberSearchDialog'
import { useI18n } from '@/lib/i18n/useI18n'

const noSubscription = () => () => {}
const readShortcut = () =>
  /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'

export default function GlobalMemberSearch() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  // Unknown on the server: the key appears once the page is interactive.
  const shortcut = useSyncExternalStore(
    noSubscription,
    readShortcut,
    () => null
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((value) => !value)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <button
        type='button'
        onClick={() => setOpen(true)}
        aria-label={t('globalSearchOpen')}
        aria-haspopup='dialog'
        aria-keyshortcuts='Control+K Meta+K'
        title={t('globalSearchOpen')}
        className='vui-btn px-3 lg:w-64 lg:justify-start lg:font-normal lg:text-ink-muted'
        data-variant='secondary'>
        <Search className='size-4 shrink-0' aria-hidden='true' />
        <span className='hidden flex-1 text-left lg:inline'>
          {t('globalSearchTitle')}
        </span>
        {shortcut && (
          <kbd className='vui-kbd hidden lg:inline-block'>{shortcut}</kbd>
        )}
      </button>
      <AnimatePresence>
        {open && <MemberSearchDialog onClose={() => setOpen(false)} />}
      </AnimatePresence>
    </>
  )
}
