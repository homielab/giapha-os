'use client'

import { EyeIcon, EyeOffIcon } from '@homielab/vui-react/icons'

import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'

export default function AvatarToggle() {
  const { showAvatar, setShowAvatar } = useMemberListView()
  const { t } = useI18n()

  const toggleAvatar = () => {
    setShowAvatar(!showAvatar)
  }

  return (
    <button
      type='button'
      onClick={toggleAvatar}
      className='vui-btn'
      data-variant='secondary'>
      {showAvatar ? (
        <EyeOffIcon className='size-4 shrink-0' aria-hidden='true' />
      ) : (
        <EyeIcon className='size-4 shrink-0' aria-hidden='true' />
      )}
      <span className='inline-block min-w-max'>
        {showAvatar ? t('hidePhoto') : t('showPhoto')}
      </span>
    </button>
  )
}
