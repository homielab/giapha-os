'use client'

import { Button } from '@homielab/vui-react/button'
import { Trash2Icon } from '@homielab/vui-react/icons'
import { Select } from '@homielab/vui-react/select'
import { Tag } from '@homielab/vui-react/tag'
import dayjs from 'dayjs'

import { AdminUserData, UserRole } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { accountName } from '@/utils/username'

interface AdminUserRowProps {
  user: AdminUserData
  currentUserId: string
  loadingId: string | null
  onRoleChange: (userId: string, newRole: UserRole) => void
  onStatusChange: (userId: string, newStatus: boolean) => void
  onDelete: (userId: string) => void
}

const ROLE_TONES: Partial<Record<UserRole, 'primary' | 'info'>> = {
  admin: 'primary',
  editor: 'info'
}

function RoleBadge({ role }: { role: UserRole }) {
  const { t } = useI18n()
  const label =
    role === 'admin'
      ? t('adminAdminRole')
      : role === 'editor'
        ? t('adminEditorRole')
        : t('adminMemberRole')
  return <Tag tone={ROLE_TONES[role]}>{label}</Tag>
}

function RoleSelect({
  user,
  disabled,
  onRoleChange
}: {
  user: AdminUserData
  disabled: boolean
  onRoleChange: (userId: string, newRole: UserRole) => void
}) {
  const { t } = useI18n()
  return (
    <Select
      label={`${t('adminRole')} — ${accountName(user.email)}`}
      value={user.role}
      onChange={(e) => onRoleChange(user.id, e.target.value as UserRole)}
      disabled={disabled}
      fieldClassName='relative inline-flex [&>label]:sr-only'>
      <option value='admin'>{t('adminAdminRole')}</option>
      <option value='editor'>{t('adminEditorRole')}</option>
      <option value='member'>{t('adminMemberRole')}</option>
    </Select>
  )
}

function StatusToggle({
  user,
  isSelf,
  disabled,
  onStatusChange
}: {
  user: AdminUserData
  isSelf: boolean
  disabled: boolean
  onStatusChange: (userId: string, newStatus: boolean) => void
}) {
  const { t } = useI18n()
  const tone = user.is_active ? 'success' : 'accent'
  const label = user.is_active ? t('adminApproved') : t('adminPending')
  // One's own status cannot be changed: a plain tag, not a faded button.
  if (isSelf) {
    return (
      <Tag tone={tone} title={t('adminSelfStatusDisabled')}>
        {label}
      </Tag>
    )
  }
  return (
    <button
      type='button'
      disabled={disabled}
      onClick={() => onStatusChange(user.id, !user.is_active)}
      className='group inline-flex cursor-pointer rounded-sm disabled:cursor-not-allowed disabled:opacity-50'
      title={user.is_active ? t('adminClickToLock') : t('adminClickToApprove')}>
      <Tag tone={tone} className='group-hover:underline'>
        {label}
      </Tag>
    </button>
  )
}

function RowActions({
  isSelf,
  disabled,
  onDelete
}: {
  isSelf: boolean
  disabled: boolean
  onDelete: () => void
}) {
  const { t } = useI18n()
  if (isSelf) {
    return (
      <span className='text-sm text-ink-muted italic'>{t('adminYou')}</span>
    )
  }
  return (
    <div className='flex items-center justify-end gap-2'>
      <Button
        variant='danger'
        size='sm'
        icon={<Trash2Icon className='block size-4' />}
        aria-label={t('adminDeleteUser')}
        title={t('adminDeleteUser')}
        disabled={disabled}
        onClick={onDelete}
      />
    </div>
  )
}

export default function AdminUserRow({
  user,
  currentUserId,
  loadingId,
  onRoleChange,
  onStatusChange,
  onDelete
}: AdminUserRowProps) {
  const isSelf = user.id === currentUserId
  return (
    // Phones: each row is a card (email and actions, role and status, date)
    <tr className='max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:gap-y-2 max-md:p-4'>
      <td className='font-medium max-md:grow max-md:basis-[calc(100%-3.5rem)] max-md:border-0 max-md:p-0 max-md:break-all max-md:whitespace-normal'>
        {accountName(user.email)}
      </td>
      <td className='max-md:order-2 max-md:border-0 max-md:p-0'>
        {isSelf ? (
          <RoleBadge role={user.role} />
        ) : (
          <RoleSelect
            user={user}
            disabled={loadingId === user.id}
            onRoleChange={onRoleChange}
          />
        )}
      </td>
      <td className='max-md:order-3 max-md:border-0 max-md:p-0'>
        <StatusToggle
          user={user}
          isSelf={isSelf}
          disabled={loadingId === user.id || isSelf}
          onStatusChange={onStatusChange}
        />
      </td>
      <td className='vui-table-muted max-md:order-4 max-md:w-full max-md:border-0 max-md:p-0'>
        {dayjs(user.created_at).format('DD/MM/YYYY')}
      </td>
      <td
        data-align='end'
        className='max-md:order-1 max-md:ml-auto max-md:border-0 max-md:p-0'>
        <RowActions
          isSelf={isSelf}
          disabled={loadingId === user.id}
          onDelete={() => onDelete(user.id)}
        />
      </td>
    </tr>
  )
}
