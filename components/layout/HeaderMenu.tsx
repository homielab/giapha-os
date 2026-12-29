'use client'

import { Button } from '@homielab/vui-react/button'
import {
  ChevronDownIcon,
  CircleUserIcon,
  MenuIcon
} from '@homielab/vui-react/icons'
import { Spinner } from '@homielab/vui-react/spinner'

import { BAR_ITEM_CLASS } from '@/components/layout/bottomBarItems'
import LazyPopup from '@/components/layout/LazyPopup'
import { headerMenuPanel } from '@/components/lazyParts'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { accountName } from '@/utils/username'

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
  const { user } = useUser()
  const { t } = useI18n()
  const config = useAppConfig()
  const userEmail = user?.email ? accountName(user.email) : null
  const isBar = placement === 'bar'
  const label = t(config.accounts ? 'account' : 'menu')

  const barTrigger = (loading: boolean) => (
    <button type='button' className={BAR_ITEM_CLASS} aria-busy={loading}>
      {loading ? (
        <Spinner size='sm' className='size-5' />
      ) : (
        <MenuIcon className='size-5 shrink-0' aria-hidden='true' />
      )}
      <span className='max-w-full break-words'>{t('navMore')}</span>
    </button>
  )
  const headerTrigger = (loading: boolean) => (
    <Button variant='quiet' className='group/menu px-1.5' aria-label={label}>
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
      {loading ? (
        <Spinner size='sm' className='size-4' />
      ) : (
        <ChevronDownIcon
          aria-hidden='true'
          className='size-4 text-ink-muted transition-transform duration-300 group-aria-expanded/menu:rotate-180'
        />
      )}
    </Button>
  )

  return (
    <LazyPopup
      part={headerMenuPanel}
      props={{ isBar }}
      popup='dialog'
      label={label}
      trigger={isBar ? barTrigger : headerTrigger}
    />
  )
}
