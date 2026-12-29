'use client'

import {
  EllipsisIcon,
  PencilIcon,
  PrinterIcon,
  Trash2Icon,
  XIcon
} from '@homielab/vui-react/icons'
import Link from 'next/link'

import PrintButton from '@/components/layout/PrintButton'
import ViewOnTreeLink from '@/components/tree/ViewOnTreeLink'
import { useDeleteMember } from '@/hooks/useDeleteMember'
import { usePopupMenu } from '@/hooks/usePopupMenu'
import { useI18n } from '@/lib/i18n/useI18n'
import { noticeAria } from '@/utils/a11y'
import { memberEditHref } from '@/utils/memberLinks'
import { printWithTitle } from '@/utils/printWithTitle'

interface MemberActionsProps {
  memberId: string
  canEdit: boolean
  printTitle: string
  /** Called once the member is gone, before the list opens. */
  onDeleted?: () => void
  /** Starts with the phones' menu open. */
  defaultMenuOpen?: boolean
}

/**
 * What can be done with a member. Phones, where it must fit one row, keep the
 * everyday actions in the row and put Print and Delete in a menu; without the
 * right to edit only Print is left, so it stays a button.
 */
export default function MemberActions({
  memberId,
  canEdit,
  printTitle,
  onDeleted,
  defaultMenuOpen = false
}: MemberActionsProps) {
  const { t } = useI18n()
  const { deleteMember, isDeleting, error, clearError } = useDeleteMember(
    memberId,
    onDeleted
  )
  const {
    isOpen,
    close,
    toggle,
    containerRef,
    buttonRef,
    menuId,
    buttonProps
  } = usePopupMenu(defaultMenuOpen)

  /** The chosen item goes away with the menu: focus returns to its button. */
  const runFromMenu = (action: () => void) => {
    close()
    buttonRef.current?.focus()
    action()
  }

  return (
    // The menu and the message hang from the whole row, so the message stays
    // when the menu closes.
    <div className='relative flex w-full items-center gap-2.5 sm:w-auto sm:flex-wrap'>
      <ViewOnTreeLink
        personId={memberId}
        className='vui-btn flex-1 whitespace-nowrap sm:flex-none'
        data-variant='secondary'
      />
      {!canEdit && <PrintButton title={printTitle} />}
      {canEdit && (
        <>
          <div className='hidden sm:block'>
            <PrintButton title={printTitle} />
          </div>
          <Link
            href={memberEditHref(memberId)}
            className='vui-btn flex-1 whitespace-nowrap sm:flex-none'
            data-variant='secondary'>
            <PencilIcon className='size-4 sm:hidden' aria-hidden='true' />
            <span className='sm:hidden'>{t('edit')}</span>
            <span className='hidden sm:inline'>{t('editMember')}</span>
          </Link>
          <button
            type='button'
            onClick={deleteMember}
            disabled={isDeleting}
            className='vui-btn hidden whitespace-nowrap sm:inline-flex'
            data-variant='danger'>
            {isDeleting ? t('deletingProfile') : t('deleteProfile')}
          </button>

          <div className='sm:hidden' ref={containerRef}>
            <button
              type='button'
              ref={buttonRef}
              {...buttonProps}
              onClick={toggle}
              disabled={isDeleting}
              aria-label={t(isDeleting ? 'deletingProfile' : 'moreActions')}
              title={t(isDeleting ? 'deletingProfile' : 'moreActions')}
              className='vui-btn'
              data-variant='secondary'
              data-icon>
              {isDeleting ? (
                <span
                  className='vui-spinner'
                  data-size='sm'
                  aria-hidden='true'
                />
              ) : (
                <EllipsisIcon className='size-5' aria-hidden='true' />
              )}
            </button>
            {isOpen && (
              <div
                id={menuId}
                className='vui-menu absolute top-full right-0 z-50 mt-2 w-56'>
                <button
                  type='button'
                  onClick={() => runFromMenu(() => printWithTitle(printTitle))}
                  className='vui-menu-item'>
                  <PrinterIcon className='size-4' aria-hidden='true' />
                  {t('printProfile')}
                </button>
                <div className='vui-menu-separator' />
                <button
                  type='button'
                  onClick={() => runFromMenu(() => void deleteMember())}
                  className='vui-menu-item'
                  data-tone='danger'>
                  <Trash2Icon className='size-4' aria-hidden='true' />
                  {t('deleteProfile')}
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {error && !isOpen && (
        <div
          {...noticeAria('error')}
          className='vui-alert animate-in fade-in slide-in-from-top-2 absolute top-full right-0 z-40 mt-2 w-72 duration-200'
          data-tone='danger'>
          <div className='flex items-start justify-between gap-2'>
            <p className='vui-alert-text'>{error}</p>
            <button
              type='button'
              onClick={clearError}
              aria-label={t('clearError')}
              title={t('clearError')}
              className='vui-btn shrink-0'
              data-variant='quiet'
              data-size='sm'
              data-icon>
              <XIcon className='size-4' aria-hidden='true' />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
