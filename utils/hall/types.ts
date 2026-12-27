import type { PersonRow } from '@/core'
import { EVENT_PERSON_FIELDS } from '@/utils/eventPersons'

import type { MeritAccount } from './merit'

export const HALL_KINDS = ['main', 'branch', 'family'] as const
export type HallKind = (typeof HALL_KINDS)[number]

/** A year the hall was built or restored. */
export interface HallMilestone {
  year: number | null
  title: string
  text: string
}

/**
 * Someone worshipped in the hall. `personId` points at a member of the tree
 * when there is one; `name` is always kept, so a member deleted later still
 * has a name here.
 */
export interface HallWorshipped {
  personId: string | null
  name: string
  title: string
}

/**
 * A board over the altar (hoành phi, one line) or a pair of parallel
 * sentences on the columns (câu đối, two lines). `han` is optional.
 */
export interface HallInscription {
  kind: 'board' | 'couplet'
  han: string[]
  reading: string[]
  meaning: string
  place: string
}

/** A ceremony held at the hall every year, on a lunar or a solar day. */
export interface HallCeremony {
  id: string
  name: string
  calendar: 'lunar' | 'solar'
  month: number
  day: number
  note: string
}

export interface Hall {
  id: string
  name: string
  formalName: string
  hanName: string
  kind: HallKind
  address: string
  mapUrl: string
  builtYear: number | null
  facing: string
  architecture: string
  introduction: string
  headPersonId: string | null
  headName: string
  keeperPersonId: string | null
  keeperName: string
  keeperContact: string
  incenseEnabled: boolean
  /** The merit book is shown on the hall's page. */
  meritEnabled: boolean
  meritAccount: MeritAccount
  milestones: HallMilestone[]
  worshipped: HallWorshipped[]
  inscriptions: HallInscription[]
  ceremonies: HallCeremony[]
}

/** What the edit form sends: a hall without an id is a new one. */
export type HallInput = Omit<Hall, 'id'> & { id?: string | null }

/** A row of `ancestral_halls` as the app writes it. */
export interface HallRow {
  name: string
  formal_name: string
  han_name: string
  kind: HallKind
  address: string
  map_url: string
  built_year: number | null
  facing: string
  architecture: string
  introduction: string
  head_person_id: string | null
  head_name: string
  keeper_person_id: string | null
  keeper_name: string
  keeper_contact: string
  incense_enabled: boolean
  milestones: HallMilestone[]
  worshipped: HallWorshipped[]
  inscriptions: HallInscription[]
  ceremonies: HallCeremony[]
  /**
   * The merit book and its account. Left out of a row read from a backup made before
   * they existed, so restoring it leaves them as they are.
   */
  merit_enabled?: boolean
  merit_account?: Partial<MeritAccount>
}

export interface IncenseOffering {
  id: string
  userId: string
  offeredBy: string
  occasion: string
  /** ISO time the incense was lit. */
  litAt: string
}

/** Columns of a member the hall reads: the ones events are computed from, and the generation. */
export const HALL_PERSON_FIELDS = [
  ...EVENT_PERSON_FIELDS,
  'generation'
] as const

/** A member as the hall shows them. */
export type HallPerson = Pick<PersonRow, (typeof HALL_PERSON_FIELDS)[number]>
