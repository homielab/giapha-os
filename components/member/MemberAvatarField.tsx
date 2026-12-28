'use client'

import { Image as ImageIcon, Trash2 } from 'lucide-react'

import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { IMAGE_ACCEPT, readImageType } from '@/core/gallery/imageUpload'
import { Gender } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { resizeAvatar } from '@/utils/image'

interface MemberAvatarFieldProps {
  avatarPreview: string | null
  gender: Gender
  fullName: string
  processingAvatar: boolean
  onProcessingChange: (value: boolean) => void
  onFileSelected: (file: File) => void
  onRemove: () => void
  onError: (message: string) => void
}

export default function MemberAvatarField({
  avatarPreview,
  gender,
  fullName,
  processingAvatar,
  onProcessingChange,
  onFileSelected,
  onRemove,
  onError
}: MemberAvatarFieldProps) {
  const avatarUrl = useAvatarUrl()
  const { t } = useI18n()

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (file.size > 20 * 1024 * 1024) {
      onError(t('imageTooLarge'))
      return
    }
    // Check the file's content, not its name or the type the browser guessed
    // from it: a renamed text file must not pass as a photo.
    if (!(await readImageType(file))) {
      onError(t('invalidImageType'))
      return
    }
    onError('')
    onProcessingChange(true)
    const resized = await resizeAvatar(file)
    onProcessingChange(false)
    if (resized.size > 2 * 1024 * 1024) {
      onError(t('imageTooLarge'))
      return
    }
    onFileSelected(resized)
  }

  return (
    <div className='mt-2 md:col-span-2'>
      <label htmlFor='member-avatar' className='vui-label mb-2 block'>
        {t('avatar')}
      </label>
      <div className='flex flex-col items-start gap-5 rounded-lg border border-line bg-fill p-4 sm:flex-row sm:items-center'>
        <div
          className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-raised text-sm font-medium sm:h-24 sm:w-24 ${!avatarPreview ? (gender === 'male' ? 'bg-info text-canvas' : gender === 'female' ? 'bg-highlight text-canvas' : 'bg-raised text-ink-muted') : ''}`}>
          {avatarPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={
                avatarPreview.startsWith('blob:')
                  ? avatarPreview
                  : avatarUrl(avatarPreview) || undefined
              }
              alt={t('avatar')}
              className='h-full w-full object-cover'
            />
          ) : (
            <span>{fullName ? fullName.charAt(0).toUpperCase() : '?'}</span>
          )}
        </div>
        <div className='w-full flex-1'>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='relative'>
              <input
                id='member-avatar'
                type='file'
                accept={IMAGE_ACCEPT}
                disabled={processingAvatar}
                onChange={handleFile}
                className='absolute inset-0 h-full w-full opacity-0'
              />
              <button
                type='button'
                className='vui-btn'
                data-variant='secondary'>
                {processingAvatar ? (
                  <span
                    className='vui-spinner'
                    data-size='sm'
                    aria-hidden='true'
                  />
                ) : (
                  <ImageIcon className='size-4' aria-hidden='true' />
                )}
                {t('chooseNewPhoto')}
              </button>
            </div>
            {avatarPreview && (
              <button
                type='button'
                onClick={onRemove}
                className='vui-btn'
                data-variant='danger'>
                <Trash2 className='size-4' aria-hidden='true' />
                {t('removePhoto')}
              </button>
            )}
          </div>
          <p className='vui-hint mt-2'>{t('imageSupport')}</p>
        </div>
      </div>
    </div>
  )
}
