import { describe, expect, test } from 'bun:test'

import { getMessages } from '@/lib/i18n/messages'

import { knownUserAdminErrorKey, userAdminErrorKey } from './userAdminErrors'

const vi = getMessages('vi')

describe('userAdminErrorKey', () => {
  test.each([
    ['Access denied.', 'userAdminAccessDenied'],
    ['Cannot change your own role.', 'userAdminOwnRole'],
    ['Cannot remove the last active administrator.', 'userAdminLastAdminRole'],
    ['Cannot delete yourself.', 'userAdminDeleteSelf'],
    [
      'Cannot delete the last active administrator.',
      'userAdminLastAdminDelete'
    ],
    ['Invalid email.', 'userAdminInvalidEmail'],
    ['Password must be at least 8 characters.', 'userAdminPasswordTooShort'],
    ['Cannot change your own active status.', 'userAdminOwnStatus'],
    [
      'Cannot deactivate the last active administrator.',
      'userAdminLastAdminDeactivate'
    ]
  ] as const)('maps "%s" to %s', (message, key) => {
    expect(userAdminErrorKey('role', { code: 'P0001', message })).toBe(key)
    expect(vi[key]).not.toContain(message)
  })

  test('maps error codes for missing privileges and taken emails', () => {
    expect(
      userAdminErrorKey('status', {
        code: '42501',
        message: 'permission denied for function set_user_active_status'
      })
    ).toBe('userAdminAccessDenied')
    expect(
      userAdminErrorKey('create', {
        code: '23505',
        message: 'duplicate key value violates unique constraint'
      })
    ).toBe('userAdminEmailTaken')
  })

  test('falls back to the generic message of each action', () => {
    const error = { code: 'XX000', message: 'connection reset' }
    expect(knownUserAdminErrorKey(error)).toBeNull()
    expect(userAdminErrorKey('role', error)).toBe('adminUnknownRoleError')
    expect(userAdminErrorKey('status', error)).toBe('adminUnknownStatusError')
    expect(userAdminErrorKey('delete', error)).toBe('adminUnknownDeleteError')
    expect(userAdminErrorKey('create', error)).toBe('adminUnknownCreateError')
    expect(userAdminErrorKey('create', {})).toBe('adminUnknownCreateError')
  })
})
