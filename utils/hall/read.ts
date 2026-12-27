import { meritAccountFromRow, NO_MERIT_ACCOUNT } from './merit'
import {
  parseCeremonies,
  parseInscriptions,
  parseMilestones,
  parseWorshipped,
  toPersonId
} from './parse'
import { HALL_KINDS, type Hall, type HallKind } from './types'

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/**
 * A stored row as a hall. Lenient: a list that does not parse (edited by
 * hand in the database) reads as empty rather than breaking the page.
 */
export function hallFromRow(row: Record<string, unknown>): Hall {
  const safe = <T>(read: () => T[]): T[] => {
    try {
      return read()
    } catch {
      return []
    }
  }
  return {
    id: str(row.id),
    name: str(row.name),
    formalName: str(row.formal_name),
    hanName: str(row.han_name),
    kind: HALL_KINDS.includes(row.kind as HallKind)
      ? (row.kind as HallKind)
      : 'main',
    address: str(row.address),
    mapUrl: /^https?:\/\//i.test(str(row.map_url)) ? str(row.map_url) : '',
    builtYear: typeof row.built_year === 'number' ? row.built_year : null,
    facing: str(row.facing),
    architecture: str(row.architecture),
    introduction: str(row.introduction),
    headPersonId: toPersonId(row.head_person_id),
    headName: str(row.head_name),
    keeperPersonId: toPersonId(row.keeper_person_id),
    keeperName: str(row.keeper_name),
    keeperContact: str(row.keeper_contact),
    incenseEnabled: row.incense_enabled !== false,
    meritEnabled: row.merit_enabled !== false,
    meritAccount: meritAccountFromRow(row.merit_account),
    milestones: safe(() => parseMilestones(row.milestones)),
    worshipped: safe(() => parseWorshipped(row.worshipped)),
    inscriptions: safe(() => parseInscriptions(row.inscriptions)),
    ceremonies: safe(() => parseCeremonies(row.ceremonies))
  }
}

/** A hall as the edit form holds it. */
export function emptyHallInput(): Omit<Hall, 'id'> {
  return {
    name: '',
    formalName: '',
    hanName: '',
    kind: 'main',
    address: '',
    mapUrl: '',
    builtYear: null,
    facing: '',
    architecture: '',
    introduction: '',
    headPersonId: null,
    headName: '',
    keeperPersonId: null,
    keeperName: '',
    keeperContact: '',
    incenseEnabled: true,
    meritEnabled: true,
    meritAccount: NO_MERIT_ACCOUNT,
    milestones: [],
    worshipped: [],
    inscriptions: [],
    ceremonies: []
  }
}

/** Where "Directions" goes: the saved link, or a map search for the address. */
export function directionsUrl(hall: Pick<Hall, 'mapUrl' | 'address'>): string {
  if (hall.mapUrl) return hall.mapUrl
  if (!hall.address) return ''
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hall.address)}`
}
