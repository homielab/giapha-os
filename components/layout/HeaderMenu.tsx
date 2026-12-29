'use client'

import { Button } from '@homielab/vui-react/button'
import {
  ChevronDownIcon,
  CircleUserIcon,
  FolderTreeIcon,
  InfoIcon,
  MenuIcon
} from '@homielab/vui-react/icons'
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

import { BAR_ITEM_CLASS } from '@/components/layout/bottomBarItems'
import {
  adminLinks,
  MENU_LINKS,
  type DashboardLink
} from '@/components/layout/dashboardLinks'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import TextSizeControl from '@/components/ui/TextSizeControl'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { accountName } from '@/utils/username'

import { LogoutMenuItem } from './LogoutButton'
import { useUser } from './UserProvider'

/**
 * The menu at the end of the header (`placement='header'`), or the "More" item of the phone
 * bottom bar (`placement='bar'`, where the panel opens upwards). Where people sign in
 * (`accounts`) the header button shows who is signed in and the panel starts with their
 * e-mail; a family tree on the device has no account, so there it is a plain menu.
 */
export default function HeaderMenu({
  placement = 'header'
}: {
  placement?: 'header' | 'bar'
}) {
  const { user, isAdmin } = useUser()
  const { t } = useI18n()
  const config = useAppConfig()
  const userEmail = user?.email ? accountName(user.email) : null
  const isBar = placement === 'bar'
  const [isOpen, setIsOpen] = useState(false)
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
      {isBar ? (
        <PopoverTrigger className={BAR_ITEM_CLASS}>
          <MenuIcon className='size-5 shrink-0' aria-hidden='true' />
          <span className='max-w-full break-words'>{t('navMore')}</span>
        </PopoverTrigger>
      ) : (
        <PopoverTrigger
          render={
            <Button
              variant='quiet'
              className='px-1.5'
              aria-label={t(config.accounts ? 'account' : 'menu')}>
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
            </Button>
          }
        />
      )}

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
