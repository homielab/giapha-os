'use client'

import { FolderTreeIcon, InfoIcon } from '@homielab/vui-react/icons'
import {
  NavMenu,
  NavMenuGroup,
  NavMenuItem
} from '@homielab/vui-react/nav-menu'
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@homielab/vui-react/popover'
import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import Link from 'next/link'
import { useState } from 'react'

import {
  adminLinks,
  MENU_LINKS,
  type DashboardLink
} from '@/components/layout/dashboardLinks'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import type { LazyPopupProps } from '@/components/layout/LazyPopup'
import TextSizeControl from '@/components/ui/TextSizeControl'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { accountName } from '@/utils/username'

import { LogoutMenuItem } from './LogoutButton'
import { useUser } from './UserProvider'

/** The panel of `HeaderMenu`, on the page once its button was pressed. */
export default function HeaderMenuPanel({
  isBar,
  trigger
}: { isBar: boolean } & LazyPopupProps) {
  const { user, isAdmin } = useUser()
  const { t } = useI18n()
  const config = useAppConfig()
  const userEmail = user?.email ? accountName(user.email) : null
  const [isOpen, setIsOpen] = useState(true)
  const close = () => setIsOpen(false)

  const link = ({ href, icon: Icon, labelKey }: DashboardLink) => (
    <NavMenuItem
      key={href}
      render={<Link href={href} onClick={close} />}
      icon={<Icon className='block size-4' />}>
      {t(labelKey)}
    </NavMenuItem>
  )

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger render={trigger} />
      <PopoverContent
        side={isBar ? 'top' : 'bottom'}
        align='end'
        collisionPadding={4}
        aria-label={t(config.accounts ? 'account' : 'menu')}
        className='max-h-(--available-height) w-64 overflow-y-auto p-1'>
        {config.accounts && (
          <div className='border-b border-line px-3 py-3'>
            <p className='mb-0.5 text-sm font-medium text-ink-muted'>
              {t('account')}
            </p>
            <p className='truncate text-sm font-medium text-ink'>{userEmail}</p>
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
        <NavMenu label={t('menu')} className='gap-1 pt-1'>
          <NavMenuGroup>{MENU_LINKS.map(link)}</NavMenuGroup>
          {isAdmin && (
            <NavMenuGroup title={t('admin')}>
              {adminLinks(config).map(link)}
            </NavMenuGroup>
          )}
          <NavMenuGroup className='border-t border-line pt-1'>
            {link({ href: '/about', icon: InfoIcon, labelKey: 'about' })}
            {config.treesPage &&
              link({
                href: '/trees',
                icon: FolderTreeIcon,
                labelKey: 'myTreesTitle'
              })}
            {config.accounts && <LogoutMenuItem />}
          </NavMenuGroup>
        </NavMenu>
      </PopoverContent>
    </Popover>
  )
}
