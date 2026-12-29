'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@homielab/vui-react/dropdown-menu'
import {
  EllipsisIcon,
  PencilIcon,
  PrinterIcon,
  Trash2Icon,
  XIcon
} from '@homielab/vui-react/icons'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import Link from 'next/link'
import { useState } from 'react'

import PrintButton from '@/components/layout/PrintButton'
import ViewOnTreeLink from '@/components/tree/ViewOnTreeLink'
import { useDeleteMember } from '@/hooks/useDeleteMember'
import { useI18n } from '@/lib/i18n/useI18n'
import { memberEditHref } from '@/utils/memberLinks'
import { printWithTitle } from '@/utils/printWithTitle'

const linkButton = buttonProps({ variant: 'secondary' })
const linkClass = cx(
  linkButton.className,
  'flex-1 whitespace-nowrap sm:flex-none'
)

interface MemberActionsProps {
  memberId: string
  canEdit: boolean
  printTitle: string
  /** Called once the member is gone, before the list opens. */
  onDeleted?: () => void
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
  onDeleted
}: MemberActionsProps) {
  const { t } = useI18n()
  const { deleteMember, isDeleting, error, clearError } = useDeleteMember(
    memberId,
    onDeleted
  )
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    // The message hangs from the whole row, so it stays when the menu closes.
    <div className='relative flex w-full items-center gap-2.5 sm:w-auto sm:flex-wrap'>
      <ViewOnTreeLink
        personId={memberId}
        className={linkClass}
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
            {...linkButton}
            className={linkClass}>
            <PencilIcon className='size-4 sm:hidden' aria-hidden='true' />
            <span className='sm:hidden'>{t('edit')}</span>
            <span className='hidden sm:inline'>{t('editMember')}</span>
          </Link>
          <Button
            variant='danger'
            loading={isDeleting}
            onClick={deleteMember}
            className='hidden whitespace-nowrap sm:inline-flex'>
            {isDeleting ? t('deletingProfile') : t('deleteProfile')}
          </Button>

          <DropdownMenu
            modal={false}
            open={isMenuOpen}
            onOpenChange={(open) => setIsMenuOpen(open && !isDeleting)}>
            <DropdownMenuTrigger
              render={
                <Button
                  variant='secondary'
                  icon={<EllipsisIcon className='block size-5' />}
                  loading={isDeleting}
                  aria-label={t(isDeleting ? 'deletingProfile' : 'moreActions')}
                  title={t(isDeleting ? 'deletingProfile' : 'moreActions')}
                  className='sm:hidden'
                />
              }
            />
            {/* The print dialog opens before the menu is gone */}
            <DropdownMenuContent
              align='end'
              sideOffset={8}
              className='w-56 sm:hidden print:hidden'>
              <DropdownMenuItem
                icon={<PrinterIcon className='block size-4' />}
                onClick={() => printWithTitle(printTitle)}>
                {t('printProfile')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                tone='danger'
                icon={<Trash2Icon className='block size-4' />}
                onClick={() => void deleteMember()}>
                {t('deleteProfile')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      )}

      {error && !isMenuOpen && (
        <Alert
          tone='danger'
          live
          className='animate-in fade-in slide-in-from-top-2 absolute top-full right-0 z-40 mt-2 w-72 duration-200'>
          <div className='flex items-start justify-between gap-2'>
            <p>{error}</p>
            <Button
              variant='quiet'
              size='sm'
              icon={<XIcon className='block size-4' />}
              onClick={clearError}
              aria-label={t('clearError')}
              title={t('clearError')}
              className='shrink-0'
            />
          </div>
        </Alert>
      )}
    </div>
  )
}
