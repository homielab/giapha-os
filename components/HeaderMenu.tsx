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
        className='flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 transition-colors duration-200 hover:bg-sunken'>
        <div className='flex size-8 items-center justify-center rounded-full bg-primary-soft font-medium text-primary'>
          {userEmail ? (
            userEmail.charAt(0).toUpperCase()
          ) : (
            <UserCircle className='size-5' aria-hidden='true' />
          )}
        </div>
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
            className='absolute right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] w-64 overflow-y-auto rounded-lg bg-raised py-2 shadow-md [--vui-focus-gap:var(--vui-color-bg-raised)]'>
            <div className='border-b border-line px-4 py-3'>
              <p className='mb-0.5 text-sm font-medium text-ink-muted'>
                {t('account')}
              </p>
              <p className='truncate text-sm font-medium text-ink'>
                {userEmail}
              </p>
            </div>
            {/* Phones: the header has no room for these */}
            <div className='flex items-center gap-2 border-b border-line px-4 py-3 sm:hidden'>
              <LanguageSwitcher />
              <ThemeToggle
                data-size={undefined}
                toDarkLabel={t('themeToDark')}
                toLightLabel={t('themeToLight')}
              />
            </div>
            <div className='py-1'>
              {links.map(({ href, icon: Icon, label }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={close}
                  className='flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-primary-soft hover:text-primary'>
                  <Icon className='size-4' aria-hidden='true' />
                  {label}
                </Link>
              ))}

              {isAdmin && (
                <>
                  <div className='mt-1 px-4 py-2'>
                    <p className='text-sm font-medium text-ink-muted'>
                      {t('admin')}
                    </p>
                  </div>
                  {adminLinks.map(({ href, icon: Icon, label }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={close}
                      className='flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-primary-soft hover:text-primary'>
                      <Icon className='size-4' aria-hidden='true' />
                      {label}
                    </Link>
                  ))}
                </>
              )}

              <div className='mx-4 my-1 h-px bg-line' />
              <Link
                href='/about'
                onClick={close}
                className='flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-primary-soft hover:text-primary'>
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
