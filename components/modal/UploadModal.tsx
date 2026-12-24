'use client'

import { AnimatePresence, m } from 'framer-motion'
import { X } from 'lucide-react'
import { useId, useRef, useState } from 'react'

import DiscardChangesDialog from '@/components/member/DiscardChangesDialog'
import UploadDropzone from '@/components/modal/UploadDropzone'
import UploadFormFields from '@/components/modal/UploadFormFields'
import UploadModalActions from '@/components/modal/UploadModalActions'
import UploadTagField from '@/components/modal/UploadTagField'
import { useFilePreview } from '@/hooks/useFilePreview'
import { useModalA11y } from '@/hooks/useModalA11y'
import { useI18n } from '@/lib/i18n/useI18n'
import { GalleryTagsNotSavedError, saveGalleryTags } from '@/services/gallery'
import type { GalleryItem, Person } from '@/types'
import { isUploadFormDirty, uploadFormValuesFrom } from '@/utils/formDirty'
import { saveGalleryItem } from '@/utils/gallery'
import { sameIds } from '@/utils/galleryTags'
import { resizeGalleryImage } from '@/utils/image'
import { validateGallerySource } from '@/utils/imageUpload'
import { browserConnector } from '@/utils/supabase/browserConnector'
import { createClient } from '@/utils/supabase/client'
import { InvalidImageError, uploadGalleryImage } from '@/utils/supabase/storage'
import { getGalleryStoragePath } from '@/utils/supabase/storage-path'
import { GalleryItemNotUpdatedError } from '@/utils/writeErrors'

interface UploadModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  initialData?: GalleryItem | null
  /** Members that can be tagged in the photo. */
  persons?: Person[]
  /** The ancestral hall, when there is one: adds "photo of the hall". */
  hallId?: string | null
}

export default function UploadModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
  persons = [],
  hallId = null
}: UploadModalProps) {
  const { t } = useI18n()
  const { file, previewUrl: preview, setFile } = useFilePreview()
  // Editing starts from the photo's saved values; the dialog is keyed by item
  // id, so these are read once per item.
  const initial = uploadFormValuesFrom(initialData)
  const [title, setTitle] = useState(initial.title)
  const [description, setDescription] = useState(initial.description)
  const [eventDate, setEventDate] = useState(initial.eventDate)
  const [personIds, setPersonIds] = useState<string[]>(initial.personIds ?? [])
  const wasOfHall = Boolean(hallId) && initialData?.hall_id === hallId
  const [isOfHall, setIsOfHall] = useState(wasOfHall)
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
      const supabase = createClient()
      const { data: userData } = await supabase.auth.getUser()

      const savedId = await saveGalleryItem(supabase, {
        initialData,
        fields: {
          title,
          description: description || null,
          event_date: eventDate || null
        },
        imagePath: finalPath,
        uploadedPath: file ? finalPath : null,
        createdBy: userData?.user?.id
      })

      // 3. Tags: only when they changed, so a photo without tags never
      // touches the tag table. The photo is saved by now: a failure here
      // is reported, but the form closes (saving again would add a copy).
      if (!sameIds(personIds, initial.personIds ?? [])) {
        try {
          if (!savedId) throw new GalleryTagsNotSavedError('no photo id')
          await saveGalleryTags(browserConnector().gateway, savedId, personIds)
        } catch (tagError) {
          console.error('Gallery tags not saved', tagError)
          alert(t('galleryTagsNotSaved'))
        }
      }

      // 4. The hall: its own step for the same reason, and so a database
      // without the column yet only fails when the box is used.
      if (hallId && savedId && isOfHall !== wasOfHall) {
        const { data: marked, error: hallError } = await supabase
          .from('gallery_items')
          .update({ hall_id: isOfHall ? hallId : null })
          .eq('id', savedId)
          .select('id')
        if (hallError || !marked?.length) {
          console.error('Hall photo mark not saved', hallError)
          alert(t('hallPhotoNotSaved'))
        }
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
    setIsOfHall(wasOfHall)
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
      isOfHall !== wasOfHall ||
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
              <X className='size-4' aria-hidden='true' />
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

                {hallId && (
                  <label className='flex items-center gap-2.5 text-sm font-medium text-ink'>
                    <input
                      type='checkbox'
                      className='vui-checkbox'
                      checked={isOfHall}
                      disabled={isUploading}
                      onChange={(e) => setIsOfHall(e.target.checked)}
                    />
                    {t('hallPhotoCheckbox')}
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
