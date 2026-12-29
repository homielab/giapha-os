'use client'

import { Button } from '@homielab/vui-react/button'
import { SearchIcon } from '@homielab/vui-react/icons'
import { Kbd } from '@homielab/vui-react/kbd'
import { useEffect, useSyncExternalStore } from 'react'

import LazyDialog from '@/components/layout/LazyDialog'
import { memberSearchDialog } from '@/components/lazyParts'
import { useI18n } from '@/lib/i18n/useI18n'
import { preloadProps } from '@/lib/lazyPart'
import {
  setMemberSearchOpen,
  useMemberSearchOpen
} from '@/utils/memberSearchOpen'

const closeSearch = () => setMemberSearchOpen(false)
const noSubscription = () => () => {}
const readShortcut = () =>
  /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'

export default function GlobalMemberSearch() {
  const { t } = useI18n()
  const open = useMemberSearchOpen()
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
        setMemberSearchOpen((value) => !value)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      setMemberSearchOpen(false)
    }
  }, [])

  return (
    <>
      <span className='hidden sm:contents'>
        <Button
          variant='secondary'
          icon={<SearchIcon className='block size-4' />}
          {...preloadProps(memberSearchDialog)}
          onClick={() => setMemberSearchOpen(true)}
          aria-label={t('globalSearchOpen')}
          aria-haspopup='dialog'
          aria-keyshortcuts='Control+K Meta+K'
          title={t('globalSearchOpen')}
          className='px-3 lg:w-64 lg:justify-start lg:font-normal lg:text-ink-muted'>
          <span className='hidden flex-1 text-left lg:inline'>
            {t('globalSearchTitle')}
          </span>
          {shortcut && <Kbd className='hidden lg:inline-block'>{shortcut}</Kbd>}
        </Button>
      </span>
      <LazyDialog
        part={memberSearchDialog}
        props={{ open, onClose: closeSearch }}
        open={open}
        onClose={closeSearch}
        label={t('globalSearchTitle')}
      />
    </>
  )
}
