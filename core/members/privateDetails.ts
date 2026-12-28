import type { Person } from '../types'

/**
 * The member with their private details (phone, job, address) filled in. Both rows have
 * their own `created_at` and `updated_at`: the member's columns win, because saving
 * compares the member's `updated_at` to notice a change made by someone else.
 */
export function withPrivateDetails(
  person: Person,
  details: object | null | undefined
): Person {
  return { ...details, ...person }
}
