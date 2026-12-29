'use client'

import { XIcon } from '@homielab/vui-react/icons'
import { AnimatePresence, m } from 'framer-motion'
import { useId, useRef, useState } from 'react'

import DiscardChangesDialog from '@/components/member/DiscardChangesDialog'
import UploadDropzone from '@/components/modal/UploadDropzone'
import UploadFormFields from '@/components/modal/UploadFormFields'
import UploadModalActions from '@/components/modal/UploadModalActions'
import UploadTagField from '@/components/modal/UploadTagField'
import { getGalleryStoragePath } from '@/core/gallery/galleryPath'
import { sameIds } from '@/core/gallery/galleryTags'
import { validateGallerySource } from '@/core/gallery/imageUpload'
import type { GalleryItem, Person } from '@/core/types'
import { useFilePreview } from '@/hooks/useFilePreview'
import { useModalA11y } from '@/hooks/useModalA11y'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  GalleryTagsNotSavedError,
  InvalidImageError,
  saveGalleryItem,
  saveGalleryTags,
  setGalleryItemHall,
  uploadGalleryImage
} from '@/services/gallery'
import { isUploadFormDirty, uploadFormValuesFrom } from '@/utils/formDirty'
import { resizeGalleryImage } from '@/utils/image'
import { GalleryItemNotUpdatedError } from '@/utils/writeErrors'

interface UploadModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  initialData?: GalleryItem | null
  /** Members that can be tagged in the photo. */
  persons?: Person[]
  /** The ancestral halls, when there are any: adds "photo of the hall". */
  halls?: readonly { id: string; name: string }[]
}

export default function UploadModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  persons = [],
  halls = []
}: UploadModalProps) {
  const { t } = useI18n()
  const connector = useConnector()
  const { file, previewUrl: preview, setFile } = useFilePreview()
  // Editing starts from the photo's saved values; the dialog is keyed by item
  // id, so these are read once per item.
  const initial = uploadFormValuesFrom(initialData)
  const [title, setTitle] = useState(initial.title)
  const [description, setDescription] = useState(initial.description)
  const [eventDate, setEventDate] = useState(initial.eventDate)
  const [personIds, setPersonIds] = useState<string[]>(initial.personIds ?? [])
  // The hall the photo is marked as showing; a hall that is gone counts as none.
  const savedHallId =
    halls.find((hall) => hall.id === initialData?.hall_id)?.id ?? null
  const [hallId, setHallId] = useState(savedHallId)
  // The current photo shows until a new one is chosen or it is cleared;
  // clearing it without choosing another keeps the saved photo.
  const [showCurrent, setShowCurrent] = useState(Boolean(initialData))
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [askDiscard, setAskDiscard] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Both the file picker and drag-and-drop go through the same checks:
  // size, reported MIME type and the file's own signature. Photos up to 20 MB
  // are accepted here because they are resized before the upload.
  const acceptFile = async (selected: File) => {
    const validation = await validateGallerySource(selected)
    if (!validation.ok) {
      setError(
        validation.reason === 'too-large'
          ? t('galleryImageTooLarge')
          : t('unsupportedImageType')
      )
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    setFile(selected)
    setError(null)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (selected) void acceptFile(selected)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const dropped = e.dataTransfer.files?.[0]
    if (dropped) void acceptFile(dropped)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!initialData && !file) {
      setError(t('chooseImageError'))
      return
    }
    if (!title) {
      setError(t('enterImageTitle'))
      return
    }

    setIsUploading(true)
    setError(null)

    try {
      let finalPath = initialData
        ? initialData.storage_path ||
          getGalleryStoragePath(initialData.image_url)
        : ''

      // 1. Upload to storage (only if new file selected)
      if (file) {
        const { path, error: uploadError } = await uploadGalleryImage(
          connector.files,
          await resizeGalleryImage(file)
        )
        if (uploadError instanceof InvalidImageError) {
          throw new Error(
            uploadError.reason === 'too-large'
              ? t('fileTooLarge10')
              : t('unsupportedImageType')
          )
        }
        if (uploadError || !path) {
          throw new Error(t('uploadError'))
        }
        finalPath = path
      }

      // 2. Save to database (removes the new file if this fails, and the
      // replaced file once it succeeds)
      const session = await connector.session.current()

      const savedId = await saveGalleryItem(connector, {
        initialData,
        fields: {
          title,
          description: description || null,
          event_date: eventDate || null
        },
        imagePath: finalPath,
        uploadedPath: file ? finalPath : null,
        createdBy: session?.user.id
      })

      // 3. Tags: only when they changed, so a photo without tags never
      // touches the tag table. The photo is saved by now: a failure here
      // is reported, but the form closes (saving again would add a copy).
      if (!sameIds(personIds, initial.personIds ?? [])) {
        try {
          if (!savedId) throw new GalleryTagsNotSavedError('no photo id')
          await saveGalleryTags(connector.gateway, savedId, personIds)
        } catch (tagError) {
          console.error('Gallery tags not saved', tagError)
          alert(t('galleryTagsNotSaved'))
        }
      }

      // 4. The hall: its own step for the same reason, and so a database
      // without the column yet only fails when the box is used.
      if (savedId && hallId !== savedHallId) {
        const marked = await setGalleryItemHall(
          connector,
          savedId,
          hallId
        ).catch((hallError: unknown) => {
          console.error('Hall photo mark not saved', hallError)
          return false
        })
        if (!marked) alert(t('hallPhotoNotSaved'))
      }

      // Success
      resetForm()
      onSuccess()
    } catch (err: unknown) {
      setError(
        err instanceof GalleryItemNotUpdatedError
          ? t('galleryItemNotUpdated')
          : err instanceof Error
            ? err.message
            : t('systemError')
      )
    } finally {
      setIsUploading(false)
    }
  }

  const resetForm = () => {
    setFile(null)
    setTitle(initial.title)
    setDescription(initial.description)
    setEventDate(initial.eventDate)
    setPersonIds(initial.personIds ?? [])
    setHallId(savedHallId)
    setShowCurrent(Boolean(initialData))
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleClose = () => {
    setAskDiscard(false)
    resetForm()
    onClose()
  }

  // Esc, the backdrop and the close buttons ask first when a photo was chosen
  // or a field typed.
  const requestClose = () => {
    if (isUploading) return
    if (
      hallId !== savedHallId ||
      isUploadFormDirty(
        {
          hasFile: Boolean(file),
          title,
          description,
          eventDate,
          personIds
        },
        initial
      )
    )
      setAskDiscard(true)
    else handleClose()
  }

  const titleId = useId()
  const dialogRef = useModalA11y(requestClose)

  return (
    <AnimatePresence>
      {isOpen && (
        <m.dialog
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          ref={dialogRef}
          aria-labelledby={titleId}
          className='items-center justify-center p-4 outline-none open:flex sm:p-6'>
          {/* Click-away backdrop */}
          <button
            type='button'
            aria-label={t('close')}
            disabled={isUploading}
            className='absolute inset-0 cursor-pointer bg-scrim/60'
            onClick={requestClose}
          />

          <m.div
            layout
            initial={{ scale: 0.96, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 15 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className='vui-dialog flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden p-0'>
            <button
              type='button'
              onClick={requestClose}
              disabled={isUploading}
              className='vui-btn vui-dialog-close z-20'
              data-variant='quiet'
              data-size='sm'
              data-icon
              title={t('close')}
              aria-label={t('close')}>
              <XIcon className='size-4' aria-hidden='true' />
            </button>

            {/* Title and close button stay while the form scrolls */}
            <h2
              id={titleId}
              className='vui-dialog-title mb-0 px-4 pt-8 pb-3 sm:px-8'>
              {initialData ? t('editImage') : t('addToGallery')}
            </h2>
            <div className='custom-scrollbar flex-1 overflow-y-auto px-4 pt-3 pb-8 sm:px-8'>
              <form
                id='upload-form'
                onSubmit={handleSubmit}
                className='space-y-6'>
                <UploadDropzone
                  preview={
                    preview ??
                    (showCurrent && initialData?.image_url
                      ? initialData.image_url
                      : null)
                  }
                  fileInputRef={fileInputRef}
                  onRemovePreview={() => {
                    setFile(null)
                    setShowCurrent(false)
                  }}
                  onFileChange={handleFileChange}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                />

                {error && (
                  <div role='alert' className='vui-alert' data-tone='danger'>
                    <p className='vui-alert-text'>{error}</p>
                  </div>
                )}

                <UploadFormFields
                  title={title}
                  eventDate={eventDate}
                  description={description}
                  onTitleChange={setTitle}
                  onEventDateChange={setEventDate}
                  onDescriptionChange={setDescription}
                />

                <UploadTagField
                  persons={persons}
                  selectedIds={personIds}
                  onChange={setPersonIds}
                />

                {halls.length === 1 && (
                  <label className='flex items-center gap-2.5 text-sm font-medium text-ink'>
                    <input
                      type='checkbox'
                      className='vui-checkbox'
                      checked={hallId !== null}
                      disabled={isUploading}
                      onChange={(e) =>
                        setHallId(e.target.checked ? halls[0].id : null)
                      }
                    />
                    {t('hallPhotoCheckbox')}
                  </label>
                )}
                {halls.length > 1 && (
                  <label className='vui-field'>
                    <span className='vui-label'>{t('hallPhotoOf')}</span>
                    <span className='vui-select-wrap'>
                      <select
                        className='vui-select'
                        value={hallId ?? ''}
                        disabled={isUploading}
                        onChange={(e) => setHallId(e.target.value || null)}>
                        <option value=''>{t('hallPhotoOfNone')}</option>
                        {halls.map((hall) => (
                          <option key={hall.id} value={hall.id}>
                            {hall.name}
                          </option>
                        ))}
                      </select>
                    </span>
                  </label>
                )}

                <UploadModalActions
                  isUploading={isUploading}
                  canSubmit={
                    (Boolean(initialData) || Boolean(file)) && Boolean(title)
                  }
                  isEdit={Boolean(initialData)}
                  onClose={requestClose}
                />
              </form>
            </div>
          </m.div>
          {askDiscard && (
            <DiscardChangesDialog
              onKeepEditing={() => setAskDiscard(false)}
              onDiscard={handleClose}
            />
          )}
        </m.dialog>
      )}
    </AnimatePresence>
  )
}
