'use client'

import {
  ChevronDownIcon,
  CircleUserIcon,
  FolderTreeIcon,
  InfoIcon,
  MenuIcon
} from '@homielab/vui-react/icons'
import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import { AnimatePresence, m } from 'framer-motion'
import Link from 'next/link'

import { BAR_ITEM_CLASS } from '@/components/layout/bottomBarItems'
import { adminLinks, MENU_LINKS } from '@/components/layout/dashboardLinks'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import TextSizeControl from '@/components/ui/TextSizeControl'
import { usePopupMenu } from '@/hooks/usePopupMenu'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { accountName } from '@/utils/username'

import LogoutButton from './LogoutButton'
import { useUser } from './UserProvider'

/**
 * The menu at the end of the header (`placement='header'`), or the "More" item of the phone
 * bottom bar (`placement='bar'`, where the panel opens upwards). Where people sign in
 * (`accounts`) the header button shows who is signed in and the panel starts with their
 * e-mail; a family tree on the device has no account, so there it is a plain menu.
 */
export default function HeaderMenu({
  defaultOpen = false,
  placement = 'header'
}: {
  defaultOpen?: boolean
  placement?: 'header' | 'bar'
}) {
  const { user, isAdmin } = useUser()
  const { t } = useI18n()
  const config = useAppConfig()
  const userEmail = user?.email ? accountName(user.email) : null
  const isBar = placement === 'bar'
  const {
    isOpen,
    close,
    toggle,
    containerRef,
    buttonRef,
    menuId,
    buttonProps
  } = usePopupMenu(defaultOpen)

  return (
    <div
      className={isBar ? 'relative flex min-w-0' : 'relative'}
      ref={containerRef}>
      {isBar ? (
        <button
          type='button'
          ref={buttonRef}
          {...buttonProps}
          onClick={toggle}
          className={`${BAR_ITEM_CLASS} w-full`}>
          <MenuIcon className='size-5 shrink-0' aria-hidden='true' />
          <span className='max-w-full break-words'>{t('navMore')}</span>
        </button>
      ) : (
        <button
          type='button'
          ref={buttonRef}
          {...buttonProps}
          aria-label={t(config.accounts ? 'account' : 'menu')}
          onClick={toggle}
          className='vui-btn px-1.5'
          data-variant='quiet'>
          {config.accounts ? (
            <span className='vui-avatar' data-size='sm' aria-hidden='true'>
              {userEmail ? (
                userEmail.charAt(0).toUpperCase()
              ) : (
                <CircleUserIcon className='size-5' aria-hidden='true' />
              )}
            </span>
          ) : (
            <MenuIcon className='size-5' aria-hidden='true' />
          )}
          <ChevronDownIcon
            aria-hidden='true'
            className={`size-4 text-ink-muted transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      )}

      <AnimatePresence>
        {isOpen && (
          <m.div
            id={menuId}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={
              isBar
                ? 'vui-menu absolute right-1 bottom-full z-50 mb-2 max-h-[calc(100dvh-var(--bottom-bar,0px)-5rem)] w-64 max-w-[calc(100vw-0.5rem)] overflow-y-auto'
                : 'vui-menu absolute right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-64 overflow-y-auto'
            }>
            {config.accounts && (
              <div className='border-b border-line px-3 py-3'>
                <p className='mb-0.5 text-sm font-medium text-ink-muted'>
                  {t('account')}
                </p>
                <p className='truncate text-sm font-medium text-ink'>
                  {userEmail}
                </p>
              </div>
            )}
            {/* Phones: the header has no room for these */}
            <div className='flex items-center gap-2 border-b border-line px-3 py-3 sm:hidden'>
              <LanguageSwitcher />
              <ThemeToggle
                data-size={undefined}
                toDarkLabel={t('themeToDark')}
                toLightLabel={t('themeToLight')}
              />
            </div>
            <div className='flex items-center justify-between gap-2 border-b border-line px-3 py-2'>
              <span className='text-sm text-ink'>{t('textSize')}</span>
              <TextSizeControl />
            </div>
            <div className='pt-1'>
              {MENU_LINKS.map(({ href, icon: Icon, labelKey }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={close}
                  className='vui-menu-item'>
                  <Icon className='size-4' aria-hidden='true' />
                  {t(labelKey)}
                </Link>
              ))}

              {isAdmin && (
                <>
                  <p className='vui-menu-label'>{t('admin')}</p>
                  {adminLinks(config).map(({ href, icon: Icon, labelKey }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={close}
                      className='vui-menu-item'>
                      <Icon className='size-4' aria-hidden='true' />
                      {t(labelKey)}
                    </Link>
                  ))}
                </>
              )}

              <div className='vui-menu-separator' />
              <Link href='/about' onClick={close} className='vui-menu-item'>
                <InfoIcon className='size-4' aria-hidden='true' />
                {t('about')}
              </Link>
              {config.treesPage && (
                <Link href='/trees' onClick={close} className='vui-menu-item'>
                  <FolderTreeIcon className='size-4' aria-hidden='true' />
                  {t('myTreesTitle')}
                </Link>
              )}
              {config.accounts && <LogoutButton />}
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
