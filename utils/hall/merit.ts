import { isUuid } from '@/core/uuid'

import { cleanText } from './parse'
import {
  isAccountNumber,
  isBankBin,
  TRANSFER_NOTE_MAX,
  vietQrPayload
} from './vietqr'

// The merit book of a hall (sổ công đức): contributions an administrator types in, and the
// bank account they are sent to. A record only: the app never talks to a bank.

/** The account contributions are sent to; every field empty = none. */
export interface MeritAccount {
  /** The bank's NAPAS code, 6 digits. */
  bin: string
  account: string
  holder: string
  /** The transfer note the QR code proposes. */
  note: string
}

export const NO_MERIT_ACCOUNT: MeritAccount = {
  bin: '',
  account: '',
  holder: '',
  note: ''
}

export const MERIT_LIMITS = {
  name: 200,
  holder: 100,
  purpose: 200,
  note: 1000,
  amount: 1_000_000_000_000
} as const

const str = (value: unknown) => (typeof value === 'string' ? value : '')

/** The stored account. Lenient: what is not an account reads as none. */
export function meritAccountFromRow(value: unknown): MeritAccount {
  const row = (
    value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  ) as Record<string, unknown>
  const account = { bin: str(row.bin), account: str(row.account) }
  if (!vietQrPayload(account)) return NO_MERIT_ACCOUNT
  return { ...account, holder: str(row.holder), note: str(row.note) }
}

export const hasMeritAccount = (account: MeritAccount) => account.bin !== ''

/**
 * The account of the form as it is stored: `{}` when the bank and the number are both
 * empty, `null` when it cannot be an account.
 */
export function parseMeritAccount(
  value: unknown
): Partial<MeritAccount> | null {
  const src = (value && typeof value === 'object' ? value : {}) as Record<
    string,
    unknown
  >
  const bin = str(src.bin).trim()
  const account = str(src.account).replace(/\s+/g, '')
  if (!bin && !account) return {}
  const holder = cleanText(src.holder)
  const note = cleanText(src.note)
  if (
    !isBankBin(bin) ||
    !isAccountNumber(account) ||
    holder.length > MERIT_LIMITS.holder ||
    note.length > TRANSFER_NOTE_MAX
  )
    return null
  return { bin, account, holder, note }
}

/** One contribution as the page shows it. */
export interface MeritEntry {
  id: string
  hallId: string
  /**
   * Who gave it. Empty on an anonymous entry for everyone but administrators, who read the
   * name kept apart.
   */
  name: string
  personId: string | null
  anonymous: boolean
  /** Vietnamese đồng; 0 for a gift that is not money. */
  amount: number
  /** `YYYY-MM-DD`. */
  day: string
  purpose: string
  note: string
}

/** What the entry form sends: without an id it is a new entry. */
export type MeritEntryInput = Omit<MeritEntry, 'id'> & { id?: string | null }

/**
 * The amount as typed: digits, with or without one kind of separator between groups of
 * three (`1.500.000`, `1,500,000`, `1 500 000`, `1500000`). `NaN` for anything else: `1.5`
 * or `100,50` is a mistake, never 15 or 10050 đồng, and so is a first group of zeros
 * (`0.500`). A pasted amount may hold no-break spaces: they count as spaces.
 */
export function parseAmountText(text: string): number {
  const typed = text.replace(/[\u00A0\u202F]/g, ' ').trim()
  if (!/^(\d+|(?!0+\D)\d{1,3}([., ])\d{3}(\2\d{3})*)$/.test(typed))
    return Number.NaN
  const digits = typed.replace(/\D/g, '')
  return digits.length <= 13 ? Number(digits) : Number.NaN
}

export type MeritError =
  | { code: 'nameRequired' }
  | { code: 'badAmount' }
  | { code: 'badDay' }
  | { code: 'tooLong'; max: number }

/** A real calendar day written `YYYY-MM-DD`. */
export function isIsoDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

/** The entry as it may be stored, or why not. An anonymous entry needs no name. */
export function parseMeritEntry(
  input: unknown
): { entry: Omit<MeritEntry, 'id'> } | { error: MeritError } {
  const src = (input && typeof input === 'object' ? input : {}) as Record<
    string,
    unknown
  >
  const anonymous = src.anonymous === true
  const name = cleanText(src.name)
  const purpose = cleanText(src.purpose)
  const note = cleanText(src.note, true)
  if (!name && !anonymous) return { error: { code: 'nameRequired' } }
  for (const [text, max] of [
    [name, MERIT_LIMITS.name],
    [purpose, MERIT_LIMITS.purpose],
    [note, MERIT_LIMITS.note]
  ] as const)
    if (text.length > max) return { error: { code: 'tooLong', max } }
  const amount = src.amount
  if (
    typeof amount !== 'number' ||
    !Number.isInteger(amount) ||
    amount < 0 ||
    amount > MERIT_LIMITS.amount
  )
    return { error: { code: 'badAmount' } }
  if (!isIsoDay(src.day)) return { error: { code: 'badDay' } }
  if (typeof src.hallId !== 'string' || !isUuid(src.hallId))
    throw new TypeError('A merit entry needs its hall')
  return {
    entry: {
      hallId: src.hallId,
      name,
      personId:
        typeof src.personId === 'string' && isUuid(src.personId)
          ? src.personId
          : null,
      anonymous,
      amount,
      day: src.day,
      purpose,
      note
    }
  }
}

/** A stored entry row, with the name kept apart when the reader may see it. */
export function meritEntryFromRow(
  row: Record<string, unknown>,
  hidden?: { contributor_name?: unknown; person_id?: unknown }
): MeritEntry {
  const anonymous = row.anonymous === true
  const who = anonymous ? (hidden ?? {}) : row
  return {
    id: str(row.id),
    hallId: str(row.hall_id),
    name: str(who.contributor_name),
    personId:
      typeof who.person_id === 'string' && isUuid(who.person_id)
        ? who.person_id
        : null,
    anonymous,
    amount: typeof row.amount === 'number' ? row.amount : 0,
    day: str(row.contributed_on).slice(0, 10),
    purpose: str(row.purpose),
    note: str(row.note)
  }
}

/** The two rows an entry is stored as: what members read, and who gave an anonymous one. */
export function meritRows(entry: Omit<MeritEntry, 'id'>) {
  const hide = entry.anonymous
  return {
    entry: {
      hall_id: entry.hallId,
      contributor_name: hide ? '' : entry.name,
      person_id: hide ? null : entry.personId,
      anonymous: entry.anonymous,
      amount: entry.amount,
      contributed_on: entry.day,
      purpose: entry.purpose,
      note: entry.note
    },
    hidden:
      hide && (entry.name || entry.personId)
        ? { contributor_name: entry.name, person_id: entry.personId }
        : null
  }
}

export interface MeritYear {
  year: number
  total: number
  entries: MeritEntry[]
}

/** The book by year, newest year and newest day first, each year with its total. */
export function meritYears(entries: readonly MeritEntry[]): MeritYear[] {
  const years = new Map<number, MeritYear>()
  const sorted = [...entries].sort((a, b) =>
    a.day < b.day ? 1 : a.day > b.day ? -1 : 0
  )
  for (const entry of sorted) {
    const year = Number(entry.day.slice(0, 4))
    const group = years.get(year) ?? { year, total: 0, entries: [] }
    group.total += entry.amount
    group.entries.push(entry)
    years.set(year, group)
  }
  return [...years.values()].sort((a, b) => b.year - a.year)
}
