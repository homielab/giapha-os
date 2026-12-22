'use client'

import { AnimatePresence, m } from 'framer-motion'
import {
  ArrowUpCircle,
  BarChart2,
  BookOpen,
  ChevronDown,
  Database,
  GitMerge,
  Info,
  Network,
  UserCircle,
  Users
} from 'lucide-react'
import Link from 'next/link'

import LanguageSwitcher from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { usePopupMenu } from '@/hooks/usePopupMenu'
import { useI18n } from '@/lib/i18n/useI18n'

import LogoutButton from './LogoutButton'
import { useUser } from './UserProvider'

export default function HeaderMenu() {
  const { user, isAdmin } = useUser()
  const { t } = useI18n()
  const userEmail = user?.email
  const {
    isOpen,
    close,
    toggle,
    containerRef,
    buttonRef,
    menuId,
    buttonProps
  } = usePopupMenu()

  const links = [
    {
      href: '/dashboard',
      icon: Network,
      label: t('dashboard')
    },
    {
      href: '/dashboard/members',
      icon: Network,
      label: t('familyTree')
    },
    {
      href: '/dashboard/kinship',
      icon: GitMerge,
      label: t('kinship')
    },
    {
      href: '/dashboard/lineage/book',
      icon: BookOpen,
      label: t('lineageBookTitle')
    },
    {
      href: '/dashboard/stats',
      icon: BarChart2,
      label: t('statistics')
    }
  ]

  const adminLinks = [
    {
      href: '/dashboard/users',
      icon: Users,
      label: t('manageUsers')
    },
    {
      href: '/dashboard/lineage',
      icon: Network,
      label: t('lineageOrder')
    },
    {
      href: '/dashboard/data',
      icon: Database,
      label: t('backupRestore')
    },
    {
      href: '/dashboard/upgrade',
      icon: ArrowUpCircle,
      label: t('upgrade')
    }
  ]

  return (
    <div className='relative' ref={containerRef}>
      <button
        type='button'
        ref={buttonRef}
        {...buttonProps}
        aria-label={t('account')}
        onClick={toggle}
        className='vui-btn px-1.5'
        data-variant='quiet'>
        <span className='vui-avatar' data-size='sm' aria-hidden='true'>
          {userEmail ? (
            userEmail.charAt(0).toUpperCase()
          ) : (
            <UserCircle className='size-5' aria-hidden='true' />
          )}
        </span>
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
            <div className='border-b border-line px-3 py-3'>
              <p className='mb-0.5 text-sm font-medium text-ink-muted'>
                {t('account')}
              </p>
              <p className='truncate text-sm font-medium text-ink'>
                {userEmail}
              </p>
            </div>
            {/* Phones: the header has no room for these */}
            <div className='flex items-center gap-2 border-b border-line px-3 py-3 sm:hidden'>
              <LanguageSwitcher />
              <ThemeToggle
                data-size={undefined}
                toDarkLabel={t('themeToDark')}
                toLightLabel={t('themeToLight')}
              />
            </div>
            <div className='pt-1'>
              {links.map(({ href, icon: Icon, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={close}
                  className='vui-menu-item'>
                  <Icon className='size-4' aria-hidden='true' />
                  {label}
                </Link>
              ))}

              {isAdmin && (
                <>
                  <p className='vui-menu-label'>{t('admin')}</p>
                  {adminLinks.map(({ href, icon: Icon, label }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={close}
                      className='vui-menu-item'>
                      <Icon className='size-4' aria-hidden='true' />
                      {label}
                    </Link>
                  ))}
                </>
              )}

              <div className='vui-menu-separator' />
              <Link href='/about' onClick={close} className='vui-menu-item'>
                <Info className='size-4' aria-hidden='true' />
                {t('about')}
              </Link>
              <LogoutButton />
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
