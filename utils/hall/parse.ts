import { isValidSolarDate } from '@/core/lunar/lunarCalendar'
import { isUuid } from '@/core/uuid'

import { parseMeritAccount } from './merit'
import {
  HALL_KINDS,
  type HallCeremony,
  type HallInscription,
  type HallKind,
  type HallMilestone,
  type HallRow,
  type HallWorshipped
} from './types'

export const HALL_LIMITS = {
  name: 200,
  hanName: 40,
  short: 100,
  address: 500,
  mapUrl: 1000,
  text: 500,
  note: 1000,
  introduction: 20000,
  hanLine: 20,
  line: 200,
  milestones: 50,
  worshipped: 30,
  inscriptions: 20,
  ceremonies: 30
} as const

/** Why a hall was refused; `field` names the offending field for the message. */
export type HallError =
  | { code: 'nameRequired' }
  | { code: 'tooLong'; field: string; max: number }
  | { code: 'tooMany'; field: string; max: number }
  | { code: 'badYear' }
  | { code: 'badMapUrl' }
  | { code: 'badMeritAccount' }
  | { code: 'badCeremonyDate'; name: string }

class Refused extends Error {
  constructor(public reason: HallError) {
    super(reason.code)
  }
}

/** NFC, one space between words, trimmed; line breaks kept when `multiline`. */
export function cleanText(value: unknown, multiline = false): string {
  if (typeof value !== 'string') return ''
  const text = value.normalize('NFC').replace(/\r\n?/g, '\n')
  return multiline
    ? text
        .split('\n')
        .map((line) => line.replace(/[ \t]+/g, ' ').trim())
        .join('\n')
        .trim()
    : text.replace(/\s+/g, ' ').trim()
}

function text(value: unknown, field: string, max: number, multiline = false) {
  const cleaned = cleanText(value, multiline)
  if (cleaned.length > max) throw new Refused({ code: 'tooLong', field, max })
  return cleaned
}

function list(value: unknown, field: string, max: number) {
  const items = Array.isArray(value) ? value : []
  const rows = items.filter(
    (item): item is Record<string, unknown> =>
      !!item && typeof item === 'object'
  )
  if (rows.length > max) throw new Refused({ code: 'tooMany', field, max })
  return rows
}

function year(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isInteger(n) || n < 1 || n > 9999)
    throw new Refused({ code: 'badYear' })
  return n
}

export function toPersonId(value: unknown): string | null {
  return typeof value === 'string' && isUuid(value) ? value : null
}

/** Only http(s) links are kept: the value becomes an `href`. */
function mapUrl(value: unknown): string {
  const url = text(value, 'mapUrl', HALL_LIMITS.mapUrl)
  if (!url) return ''
  try {
    const { protocol } = new URL(url)
    if (protocol === 'https:' || protocol === 'http:') return url
  } catch {
    // not a URL
  }
  throw new Refused({ code: 'badMapUrl' })
}

export function parseMilestones(value: unknown): HallMilestone[] {
  return list(value, 'milestones', HALL_LIMITS.milestones)
    .map((row) => ({
      year: year(row.year),
      title: text(row.title, 'milestones', HALL_LIMITS.name),
      text: text(row.text, 'milestones', HALL_LIMITS.note, true)
    }))
    .filter((row) => row.title || row.text)
}

export function parseWorshipped(value: unknown): HallWorshipped[] {
  return list(value, 'worshipped', HALL_LIMITS.worshipped)
    .map((row) => ({
      personId: toPersonId(row.personId),
      name: text(row.name, 'worshipped', HALL_LIMITS.name),
      title: text(row.title, 'worshipped', HALL_LIMITS.short)
    }))
    .filter((row) => row.name)
}

function lines(value: unknown, count: number, max: number): string[] {
  const items = Array.isArray(value) ? value : []
  return Array.from({ length: count }, (_, i) =>
    text(items[i], 'inscriptions', max)
  )
}

export function parseInscriptions(value: unknown): HallInscription[] {
  return list(value, 'inscriptions', HALL_LIMITS.inscriptions)
    .map((row) => {
      const kind = row.kind === 'couplet' ? 'couplet' : 'board'
      const count = kind === 'couplet' ? 2 : 1
      return {
        kind,
        // Spaces inside a line of Hán characters carry nothing.
        han: lines(row.han, count, HALL_LIMITS.hanLine).map((line) =>
          line.replace(/\s+/g, '')
        ),
        reading: lines(row.reading, count, HALL_LIMITS.line),
        meaning: text(row.meaning, 'inscriptions', HALL_LIMITS.text, true),
        place: text(row.place, 'inscriptions', HALL_LIMITS.short)
      } satisfies HallInscription
    })
    .filter((row) => row.han.some(Boolean) || row.reading.some(Boolean))
}

export function parseCeremonies(value: unknown): HallCeremony[] {
  const seen = new Set<string>()
  return list(value, 'ceremonies', HALL_LIMITS.ceremonies)
    .map((row) => {
      const name = text(row.name, 'ceremonies', HALL_LIMITS.name)
      const calendar = row.calendar === 'solar' ? 'solar' : 'lunar'
      const month = Number(row.month)
      const day = Number(row.day)
      const valid =
        calendar === 'solar'
          ? isValidSolarDate(2000, month, day)
          : Number.isInteger(month) &&
            Number.isInteger(day) &&
            month >= 1 &&
            month <= 12 &&
            day >= 1 &&
            day <= 30
      if (name && !valid) throw new Refused({ code: 'badCeremonyDate', name })
      let id = typeof row.id === 'string' && isUuid(row.id) ? row.id : ''
      if (!id || seen.has(id)) id = crypto.randomUUID()
      seen.add(id)
      return {
        id,
        name,
        calendar,
        month,
        day,
        note: text(row.note, 'ceremonies', HALL_LIMITS.note, true)
      } satisfies HallCeremony
    })
    .filter((row) => row.name)
}

/**
 * Checks and tidies what the edit form sent. Rows of a list with nothing in
 * them are dropped; anything too long or malformed refuses the whole hall.
 */
export function parseHallInput(
  input: unknown
): { row: HallRow } | { error: HallError } {
  const src = (input && typeof input === 'object' ? input : {}) as Record<
    string,
    unknown
  >
  try {
    const name = text(src.name, 'name', HALL_LIMITS.name)
    if (!name) return { error: { code: 'nameRequired' } }
    const meritAccount = parseMeritAccount(src.meritAccount)
    if (!meritAccount) return { error: { code: 'badMeritAccount' } }
    const kind: HallKind = HALL_KINDS.includes(src.kind as HallKind)
      ? (src.kind as HallKind)
      : 'main'
    return {
      row: {
        name,
        formal_name: text(src.formalName, 'formalName', HALL_LIMITS.name),
        han_name: text(src.hanName, 'hanName', HALL_LIMITS.hanName).replace(
          /\s+/g,
          ''
        ),
        kind,
        address: text(src.address, 'address', HALL_LIMITS.address),
        map_url: mapUrl(src.mapUrl),
        built_year: year(src.builtYear),
        facing: text(src.facing, 'facing', HALL_LIMITS.short),
        architecture: text(src.architecture, 'architecture', HALL_LIMITS.text),
        introduction: text(
          src.introduction,
          'introduction',
          HALL_LIMITS.introduction,
          true
        ),
        head_person_id: toPersonId(src.headPersonId),
        head_name: text(src.headName, 'headName', HALL_LIMITS.name),
        keeper_person_id: toPersonId(src.keeperPersonId),
        keeper_name: text(src.keeperName, 'keeperName', HALL_LIMITS.name),
        keeper_contact: text(
          src.keeperContact,
          'keeperContact',
          HALL_LIMITS.name
        ),
        incense_enabled: src.incenseEnabled !== false,
        milestones: parseMilestones(src.milestones),
        worshipped: parseWorshipped(src.worshipped),
        inscriptions: parseInscriptions(src.inscriptions),
        ceremonies: parseCeremonies(src.ceremonies),
        merit_enabled: src.meritEnabled !== false,
        merit_account: meritAccount
      }
    }
  } catch (err) {
    if (err instanceof Refused) return { error: err.reason }
    throw err
  }
}
