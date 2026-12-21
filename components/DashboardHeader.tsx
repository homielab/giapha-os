import Image from 'next/image'
import Link from 'next/link'

import config from '@/app/config'
import GlobalMemberSearch from '@/components/GlobalMemberSearch'
import HeaderMenu from '@/components/HeaderMenu'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { getServerTranslations } from '@/lib/i18n/server'

export default async function DashboardHeader() {
  const { t } = await getServerTranslations()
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
            {/* Logo only on phones, where the header has no room for the
                name; screen readers still hear it. */}
            <span className='sr-only truncate font-display text-2xl font-semibold text-ink transition-colors group-hover:text-primary sm:not-sr-only'>
              {config.siteName}
            </span>
          </Link>
        </div>
        <div className='flex shrink-0 items-center gap-2 sm:gap-3'>
          <GlobalMemberSearch />
          {/* On phones these two move into the account menu */}
          <div className='hidden items-center gap-3 sm:flex'>
            <LanguageSwitcher />
            <ThemeToggle
              data-size={undefined}
              toDarkLabel={t('themeToDark')}
              toLightLabel={t('themeToLight')}
            />
          </div>
          <HeaderMenu />
        </div>
      </div>
    </header>
  )
}
