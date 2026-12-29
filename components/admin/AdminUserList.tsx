'use client'

import { useEffect, useRef, useState } from 'react'

import config from '@/app/config'
import AdminCreateUserModal from '@/components/admin/AdminCreateUserModal'
import AdminNotificationToast, {
  AdminNotification
} from '@/components/admin/AdminNotificationToast'
import AdminUserRow from '@/components/admin/AdminUserRow'
import { EmptyState } from '@/components/ui/EmptyState'
import { Table, TableEmpty } from '@/components/ui/table'
import type { Accounts } from '@/connectors'
import { AdminUserData, UserRole } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  createAccount,
  removeAccount,
  setAccountActive,
  setAccountRole
} from '@/services/accounts'
import { isAccountNameError } from '@/utils/username'

interface AdminUserListProps {
  accounts: Accounts
  initialUsers: AdminUserData[]
  currentUserId: string
}

export default function AdminUserList({
  accounts,
  initialUsers,
  currentUserId
}: AdminUserListProps) {
  const { t } = useI18n()
  const isDemo =
    typeof window !== 'undefined' &&
    window.location.hostname === config.demoDomain
  const [users, setUsers] = useState<AdminUserData[]>(initialUsers)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const [notification, setNotification] = useState<AdminNotification | null>(
    null
  )

  const notificationTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (notificationTimer.current) clearTimeout(notificationTimer.current)
    },
    []
  )

  const showNotification = (
    message: string,
    type: 'success' | 'error' | 'info' = 'info'
  ) => {
    setNotification({ message, type })
    if (notificationTimer.current) clearTimeout(notificationTimer.current)
    notificationTimer.current = setTimeout(() => setNotification(null), 5000)
  }

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    if (isDemo) {
      showNotification(t('adminDemoNotice'), 'info')
      return
    }
    try {
      setLoadingId(userId)
      const result = await setAccountRole(accounts, userId, newRole)

      if (result.error) {
        showNotification(t(result.error), 'error')
        return
      }

      setUsers(
        users.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      )
      showNotification(t('adminRoleUpdated'), 'success')
    } catch (error: unknown) {
      console.error(error)
      showNotification(t('adminUnknownRoleError'), 'error')
    } finally {
      setLoadingId(null)
    }
  }

  const handleStatusChange = async (userId: string, newStatus: boolean) => {
    if (isDemo) {
      showNotification(t('adminDemoNotice'), 'info')
      return
    }
    try {
      setLoadingId(userId)
      const result = await setAccountActive(accounts, userId, newStatus)

      if (result.error) {
        showNotification(t(result.error), 'error')
        return
      }

      setUsers(
        users.map((u) => (u.id === userId ? { ...u, is_active: newStatus } : u))
      )
      showNotification(
        t(newStatus ? 'adminStatusUpdated' : 'adminStatusLocked'),
        'success'
      )
    } catch (error: unknown) {
      console.error(error)
      showNotification(t('adminUnknownStatusError'), 'error')
    } finally {
      setLoadingId(null)
    }
  }

  const handleDelete = async (userId: string) => {
    if (isDemo) {
      showNotification(t('adminDemoNotice'), 'info')
      return
    }
    if (!confirm(t('adminConfirmDelete'))) return
    try {
      setLoadingId(userId)
      const result = await removeAccount(accounts, userId)

      if (result.error) {
        showNotification(t(result.error), 'error')
        return
      }

      setUsers(users.filter((u) => u.id !== userId))
      showNotification(t('adminDeleted'), 'success')
    } catch (error: unknown) {
      console.error(error)
      showNotification(t('adminUnknownDeleteError'), 'error')
    } finally {
      setLoadingId(null)
    }
  }

  const handleCreateUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isDemo) {
      showNotification(t('adminDemoCreateNotice'), 'info')
      setIsCreateModalOpen(false)
      return
    }
    setIsCreating(true)
    setNameError(null)
    const form = e.currentTarget
    const formData = new FormData(form)
    try {
      const result = await createAccount(accounts, {
        email: formData.get('email')?.toString(),
        password: formData.get('password')?.toString(),
        role: formData.get('role')?.toString(),
        active: formData.get('is_active')?.toString() !== 'false'
      })

      if (result.error) {
        const message = result.suggestion
          ? t(result.error, { suggestion: result.suggestion })
          : t(result.error)
        // A name that cannot be used is said at its field, the rest above.
        if (isAccountNameError(result.error)) {
          setNameError(message)
          form.querySelector<HTMLInputElement>('[name=email]')?.focus()
        } else showNotification(message, 'error')
        return
      }

      showNotification(t('adminCreated'), 'success')
      setIsCreateModalOpen(false)
      // The new account's row; the list as it was stays when this read fails.
      try {
        setUsers(await accounts.list())
      } catch (error: unknown) {
        console.error('Cannot reload the users:', error)
      }
    } catch (error: unknown) {
      console.error(error)
      showNotification(t('adminUnknownCreateError'), 'error')
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className='relative space-y-6'>
      <AdminNotificationToast notification={notification} />

      <div className='flex justify-end'>
        <button
          onClick={() => {
            setNameError(null)
            setIsCreateModalOpen(true)
          }}
          className='vui-btn'
          data-variant='primary'>
          <svg
            className='size-4'
            aria-hidden='true'
            fill='none'
            viewBox='0 0 24 24'
            stroke='currentColor'>
            <path
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeWidth={2}
              d='M12 4v16m8-8H4'
            />
          </svg>
          {t('adminAddUser')}
        </button>
      </div>

      <Table label={t('manageUsers')} className='max-md:block'>
        <thead className='max-md:hidden'>
          <tr>
            <th scope='col'>{t('adminEmail')}</th>
            <th scope='col'>{t('adminRole')}</th>
            <th scope='col'>{t('adminStatus')}</th>
            <th scope='col'>{t('adminCreatedAt')}</th>
            <th scope='col' data-align='end'>
              {t('adminActions')}
            </th>
          </tr>
        </thead>
        <tbody className='max-md:block max-md:divide-y max-md:divide-line'>
          {users.map((user) => (
            <AdminUserRow
              key={user.id}
              user={user}
              currentUserId={currentUserId}
              loadingId={loadingId}
              onRoleChange={handleRoleChange}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
            />
          ))}
          {users.length === 0 && (
            <TableEmpty colSpan={5}>
              <EmptyState title={t('adminNoUsers')} />
            </TableEmpty>
          )}
        </tbody>
      </Table>

      {isCreateModalOpen && (
        <AdminCreateUserModal
          isCreating={isCreating}
          nameError={nameError}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreateUser}
        />
      )}
    </div>
  )
}
