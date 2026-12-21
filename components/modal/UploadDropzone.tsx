'use client'

import { UploadCloud, X } from 'lucide-react'
import Image from 'next/image'
import { RefObject } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'
import { IMAGE_ACCEPT } from '@/utils/imageUpload'

interface UploadDropzoneProps {
  preview: string | null
  fileInputRef: RefObject<HTMLInputElement | null>
  onRemovePreview: () => void
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
}

export default function UploadDropzone({
  preview,
  fileInputRef,
  onRemovePreview,
  onFileChange,
  onDragOver,
  onDrop
}: UploadDropzoneProps) {
  const { t } = useI18n()
  return (
    <div
      className={`relative rounded-lg border-2 border-dashed p-8 text-center transition-colors ${preview ? 'border-line bg-sunken' : 'border-line-strong hover:border-primary hover:bg-primary-soft'}`}
      onDragOver={onDragOver}
      onDrop={onDrop}>
      {!preview && (
        <button
          type='button'
          aria-label={t('chooseImage')}
          className='absolute inset-0 z-10 cursor-pointer'
          onClick={() => fileInputRef.current?.click()}
        />
      )}
      {preview ? (
        <div className='relative inline-block w-full'>
          <Image
            unoptimized
            src={preview}
            alt={t('imagePreview')}
            width={800}
            height={600}
            className='mx-auto max-h-64 rounded-md object-contain shadow-sm'
          />
          <button
            type='button'
            onClick={(e) => {
              e.stopPropagation()
              onRemovePreview()
            }}
            aria-label={t('delete')}
            title={t('delete')}
            className='vui-btn absolute top-2 right-2'
            data-variant='secondary'
            data-size='sm'
            data-icon>
            <X className='size-4' aria-hidden='true' />
          </button>
        </div>
      ) : (
        <div className='flex flex-col items-center justify-center space-y-3'>
          <div className='rounded-full bg-sunken p-4 text-ink-muted'>
            <UploadCloud className='size-8' aria-hidden='true' />
          </div>
          <div>
            <p className='text-sm font-medium text-ink'>{t('chooseImage')}</p>
            <p className='mt-1 text-sm text-ink-muted'>
              {t('imageUploadHint')}
            </p>
          </div>
        </div>
      )}
      <input
        ref={fileInputRef}
        type='file'
        accept={IMAGE_ACCEPT}
        className='hidden'
        onChange={onFileChange}
      />
    </div>
  )
}
