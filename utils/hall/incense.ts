import { formatIsoDay, vnToday } from '@/utils/dateHelpers'

import type { IncenseOffering } from './types'

/** How long a stick of incense burns: everyone sees the smoke meanwhile. */
export const INCENSE_BURN_MS = 60 * 60 * 1000
export const MAX_OFFERED_BY = 200
export const MAX_PRAYER = 500
/** Offerings read for the offering book. */
export const OFFERING_BOOK_SIZE = 200

/** 0 when just lit, 1 when burnt out (also for a time that does not parse). */
export function burnProgress(litAt: string | null, now: number): number {
  if (!litAt) return 1
  const lit = Date.parse(litAt)
  if (Number.isNaN(lit)) return 1
  return Math.min(1, Math.max(0, (now - lit) / INCENSE_BURN_MS))
}

/** The latest offering still burning, if any. */
export function burningOffering(
  offerings: IncenseOffering[],
  now: number
): IncenseOffering | null {
  let latest: IncenseOffering | null = null
  for (const offering of offerings) {
    if (burnProgress(offering.litAt, now) >= 1) continue
    if (!latest || offering.litAt > latest.litAt) latest = offering
  }
  return latest
}

/** `YYYY-MM-DD` of the Vietnamese calendar day an offering was made. */
export function offeringDay(litAt: string): string {
  const date = new Date(litAt)
  return Number.isNaN(date.getTime()) ? '' : formatIsoDay(vnToday(date))
}

export interface OfferingDay {
  /** `YYYY-MM-DD`, Vietnamese calendar. */
  day: string
  /** Ceremonies and death anniversaries offered for that day. */
  occasions: string[]
  /** Names in the order they came, each once. */
  names: string[]
}

/**
 * The offering book: one entry per day, newest first. Someone who offers
 * several times in a day is listed once.
 */
export function groupOfferings(offerings: IncenseOffering[]): OfferingDay[] {
  const days = new Map<string, OfferingDay>()
  const sorted = [...offerings].sort((a, b) => a.litAt.localeCompare(b.litAt))
  for (const offering of sorted) {
    const day = offeringDay(offering.litAt)
    if (!day) continue
    let entry = days.get(day)
    if (!entry) {
      entry = { day, occasions: [], names: [] }
      days.set(day, entry)
    }
    if (!entry.names.includes(offering.offeredBy))
      entry.names.push(offering.offeredBy)
    if (offering.occasion && !entry.occasions.includes(offering.occasion))
      entry.occasions.push(offering.occasion)
  }
  return [...days.values()].sort((a, b) => b.day.localeCompare(a.day))
}

/** A row of `hall_incense_offerings` as an offering. */
export function offeringFromRow(row: Record<string, unknown>): IncenseOffering {
  const str = (value: unknown) => (typeof value === 'string' ? value : '')
  return {
    id: str(row.id),
    userId: str(row.user_id),
    offeredBy: str(row.offered_by),
    occasion: str(row.occasion),
    litAt: str(row.lit_at)
  }
}

/**
 * The time a page is rendered on the server, handed to the client so both
 * work out the same burn progress for the first paint.
 */
export function renderTime(): number {
  return Date.now()
}
