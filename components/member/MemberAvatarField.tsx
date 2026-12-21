'use client'

import { AlertCircle, Image as ImageIcon, Loader2, Trash2 } from 'lucide-react'

import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { useI18n } from '@/lib/i18n/useI18n'
import { Gender } from '@/types'
import { resizeAvatar } from '@/utils/image'
import { IMAGE_ACCEPT, readImageType } from '@/utils/imageUpload'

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
      <label
        htmlFor='member-avatar'
        className='mb-2.5 block text-sm font-medium text-ink'>
        {t('avatar')}
      </label>
      <div className='flex flex-col items-start gap-5 rounded-lg border border-line bg-canvas/50 p-4 sm:flex-row sm:items-center'>
        <div
          className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-raised text-sm font-medium text-snow sm:h-24 sm:w-24 ${!avatarPreview ? (gender === 'male' ? 'bg-linear-to-br from-info to-info' : gender === 'female' ? 'bg-linear-to-br from-danger to-danger' : 'bg-linear-to-br from-line-strong to-line-strong') : ''}`}>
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
            <span className='opacity-90'>
              {fullName ? fullName.charAt(0).toUpperCase() : '?'}
            </span>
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
                className='flex items-center gap-2 rounded-md border border-primary/30 bg-primary-soft px-4 py-2 text-sm font-medium text-primary transition-colors hover:border-primary/30 hover:bg-primary-soft'>
                {processingAvatar ? (
                  <Loader2 className='size-4 animate-spin' />
                ) : (
                  <ImageIcon className='size-4' />
                )}
                {t('chooseNewPhoto')}
              </button>
            </div>
            {avatarPreview && (
              <button
                type='button'
                onClick={onRemove}
                className='flex items-center gap-2 rounded-md border border-danger/30 bg-danger-soft px-4 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-soft hover:text-danger'>
                <Trash2 className='size-4' />
                {t('removePhoto')}
              </button>
            )}
          </div>
          <p className='mt-2.5 flex items-center gap-1.5 text-sm text-ink-muted'>
            <AlertCircle className='h-3.5 w-3.5 text-ink-muted' />
            {t('imageSupport')}
          </p>
        </div>
      </div>
    </div>
  )
}
