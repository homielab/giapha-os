'use client'

import { AnimatePresence, m } from 'framer-motion'
import { ChevronDown, FolderTree, Info, Menu, UserCircle } from 'lucide-react'
import Link from 'next/link'

import { adminLinks, MENU_LINKS } from '@/components/layout/dashboardLinks'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import TextSizeControl from '@/components/ui/TextSizeControl'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { usePopupMenu } from '@/hooks/usePopupMenu'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { accountName } from '@/utils/username'

import LogoutButton from './LogoutButton'
import { useUser } from './UserProvider'

/**
 * The menu at the end of the header. Where people sign in (`accounts`) it is the account's
 * menu: its button shows who is signed in and the panel starts with their e-mail. A family
 * tree on the device has no account, so there it is a plain menu.
 */
export default function HeaderMenu({
  defaultOpen = false
}: {
  defaultOpen?: boolean
}) {
  const { user, isAdmin } = useUser()
  const { t } = useI18n()
  const config = useAppConfig()
  const userEmail = user?.email ? accountName(user.email) : null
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
    <div className='relative' ref={containerRef}>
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
              <UserCircle className='size-5' aria-hidden='true' />
            )}
          </span>
        ) : (
          <Menu className='size-5' aria-hidden='true' />
        )}
        <ChevronDown
          aria-hidden='true'
          className={`size-4 text-ink-muted transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <m.div
            id={menuId}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className='vui-menu absolute right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-64 overflow-y-auto'>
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
                <Info className='size-4' aria-hidden='true' />
                {t('about')}
              </Link>
              {config.treesPage && (
                <Link href='/trees' onClick={close} className='vui-menu-item'>
                  <FolderTree className='size-4' aria-hidden='true' />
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
