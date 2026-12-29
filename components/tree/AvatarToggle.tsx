'use client'

import { Button } from '@homielab/vui-react/button'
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
    <Button
      variant='secondary'
      icon={
        showAvatar ? (
          <EyeOffIcon className='block size-4 shrink-0' />
        ) : (
          <EyeIcon className='block size-4 shrink-0' />
        )
      }
      onClick={toggleAvatar}>
      <span className='inline-block min-w-max'>
        {showAvatar ? t('hidePhoto') : t('showPhoto')}
      </span>
    </Button>
  )
}
