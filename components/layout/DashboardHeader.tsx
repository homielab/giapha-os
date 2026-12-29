'use client'

import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import Image from 'next/image'
import Link from 'next/link'

import HeaderMenu from '@/components/layout/HeaderMenu'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import GlobalMemberSearch from '@/components/member/GlobalMemberSearch'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useI18n } from '@/lib/i18n/useI18n'

export default function DashboardHeader() {
  const { t } = useI18n()
  const { siteName, shortName } = useAppConfig()
  return (
    <header className='sticky top-0 z-30 border-b border-line bg-raised print:hidden'>
      <div className='mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8'>
        <div className='flex min-w-0 items-center gap-4'>
          <Link
            href='/dashboard'
            className='group flex min-w-0 items-center gap-2 sm:gap-3'>
            <div className='relative size-10 shrink-0 overflow-hidden rounded-lg'>
              <Image
                src='/icon.png'
                alt=''
                fill
                className='object-contain'
                sizes='40px'
              />
            </div>
            {/* Phones show the short name, cut when there is no room; screen
                readers hear the full name, once. */}
            <span
              aria-hidden='true'
              className='min-w-0 truncate font-display text-lg font-semibold text-ink sm:hidden'>
              {shortName}
            </span>
            <span className='sr-only truncate font-display text-2xl font-semibold text-ink transition-colors group-hover:text-primary sm:not-sr-only'>
              {siteName}
            </span>
          </Link>
        </div>
        <div className='flex shrink-0 items-center gap-2 sm:gap-3'>
          <GlobalMemberSearch />
          {/* On phones search and the menu live in the bottom bar */}
          <div className='hidden items-center gap-3 sm:flex'>
            <LanguageSwitcher />
            <ThemeToggle
              data-size={undefined}
              toDarkLabel={t('themeToDark')}
              toLightLabel={t('themeToLight')}
            />
          </div>
          <div className='hidden sm:block'>
            <HeaderMenu />
          </div>
        </div>
      </div>
    </header>
  )
}
