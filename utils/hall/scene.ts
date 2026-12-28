import { solarToLunar } from '@/core/lunar/lunarCalendar'
import { computeEvents } from '@/utils/eventHelpers'

import { ceremonyEvents } from './ceremonies'
import type { Hall, HallInscription } from './types'

/** The drawing has room for this many tablets; the rest are only listed. */
export const MAX_TABLETS = 5

export interface TabletSlot {
  /** Centre of the tablet in the drawing (viewBox 1000 × 760). */
  x: number
  width: number
  height: number
}

const CENTRE: TabletSlot = { x: 500, width: 64, height: 138 }
const side = (dx: number, width: number, height: number): TabletSlot[] => [
  { x: 500 - dx, width, height },
  { x: 500 + dx, width, height }
]

/**
 * Where the tablets stand, in the order the admin listed the people: the
 * first in the middle, then left and right of it, moving outwards.
 */
export function tabletSlots(count: number): TabletSlot[] {
  const shown = Math.max(0, Math.min(MAX_TABLETS, Math.floor(count)))
  const slots =
    shown > 3
      ? [CENTRE, ...side(82, 50, 112), ...side(142, 42, 92)]
      : [CENTRE, ...side(90, 50, 112)]
  return slots.slice(0, shown)
}

export interface TabletText {
  lines: string[]
  fontSize: number
  /** Distance between the baselines of two lines. */
  step: number
}

/** A name stacked one word per line, sized to the tablet. */
export function tabletText(name: string, slot: TabletSlot): TabletText {
  const words = name.split(/\s+/).filter(Boolean)
  // Five lines at most: the middle of a very long name is left out.
  const lines =
    words.length > 5 ? [...words.slice(0, 2), '…', ...words.slice(-2)] : words
  const longest = Math.max(1, ...lines.map((line) => line.length))
  const room = slot.height - 46
  const step = Math.min(22, room / Math.max(1, lines.length))
  const fontSize = Math.min(
    step * 0.74,
    slot.width > 60 ? 16 : slot.width > 45 ? 12.5 : 10.5,
    ((slot.width - 14) / longest) * 1.75
  )
  return { lines, fontSize: Math.round(fontSize * 10) / 10, step }
}

export interface BoardText {
  /** Hán characters, or the words of the reading when there are none. */
  glyphs: string[]
  han: boolean
  fontSize: number
  /** Distance between two glyphs: across for a board, down for a couplet. */
  step: number
}

/** Characters of a line of Hán text (surrogate pairs stay whole). */
function hanGlyphs(line: string): string[] {
  return Array.from(line.replace(/\s+/g, ''))
}

/**
 * The text on the board over the altar, laid out across `width`: Hán
 * characters when the family entered them, otherwise the Vietnamese reading.
 */
export function boardText(
  inscription: Pick<HallInscription, 'han' | 'reading'> | undefined,
  width = 292
): BoardText | null {
  if (!inscription) return null
  const han = hanGlyphs(inscription.han[0] ?? '')
  if (han.length > 0) {
    const step = Math.min(72, width / han.length)
    return { glyphs: han, han: true, fontSize: Math.min(48, step * 0.82), step }
  }
  const words = (inscription.reading[0] ?? '').split(/\s+/).filter(Boolean)
  if (words.length === 0) return null
  // Letters plus the gaps between words, in units of the font size.
  const units = words.join('').length * 0.56 + (words.length - 1) * 0.5
  const fontSize = Math.max(14, Math.min(40, width / units))
  return { glyphs: words, han: false, fontSize, step: 0 }
}

/**
 * One line of a couplet running down a column over `height`: one Hán
 * character per step, or one Vietnamese word per step.
 */
export function coupletText(
  inscription: Pick<HallInscription, 'han' | 'reading'> | undefined,
  line: 0 | 1,
  height = 316
): BoardText | null {
  if (!inscription) return null
  const han = hanGlyphs(inscription.han[line] ?? '')
  if (han.length > 0) {
    const step = Math.min(44, height / han.length)
    return { glyphs: han, han: true, fontSize: Math.min(31, step * 0.74), step }
  }
  const words = (inscription.reading[line] ?? '').split(/\s+/).filter(Boolean)
  if (words.length === 0) return null
  const longest = Math.max(...words.map((word) => word.length))
  const step = Math.min(44, height / words.length)
  // A word must fit across the board (52 units inside its frame).
  const fontSize = Math.max(8, Math.min(16, step * 0.56, 50 / (longest * 0.6)))
  return { glyphs: words, han: false, fontSize, step }
}

export interface SceneOccasion {
  /** Peach blossom and bánh chưng: from 23 Chạp to the 15th of Giêng. */
  tet: boolean
  /** Ceremonies of the hall held today. */
  ceremonies: string[]
  /** Members among `persons` whose death anniversary is today. */
  anniversaries: { personId: string; name: string }[]
}

type EventPerson = Parameters<typeof computeEvents>[0][number]

/** True from 23 Chạp to the 15th of Giêng. */
export function isTetSeason(today: Date): boolean {
  const lunar = solarToLunar(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate()
  )
  return (
    !!lunar &&
    !lunar.leap &&
    ((lunar.month === 12 && lunar.day >= 23) ||
      (lunar.month === 1 && lunar.day <= 15))
  )
}

/**
 * What today is at the hall: its ceremonies and the death anniversaries of
 * the given members. `today` is a calendar day (see `vnToday`).
 */
export function sceneOccasion(
  hall: Pick<Hall, 'name' | 'ceremonies'>,
  persons: EventPerson[],
  today: Date
): SceneOccasion {
  const todays = computeEvents(persons, ceremonyEvents([hall]), today).filter(
    (event) => event.daysUntil === 0
  )
  return {
    tet: isTetSeason(today),
    ceremonies: todays
      .filter((event) => event.type === 'custom_event')
      .map((event) => event.personName),
    anniversaries: todays.flatMap((event) =>
      event.type === 'death_anniversary' && event.personId
        ? [{ personId: event.personId, name: event.personName }]
        : []
    )
  }
}

export type Point = [number, number]

/** The three sticks in the bowl: where each stands and where its tip starts. */
const STICKS: { base: Point; top: Point }[] = [
  { base: [493, 440], top: [477, 358] },
  { base: [500, 439], top: [500, 349] },
  { base: [507, 440], top: [523, 358] }
]
/** The red foot of a stick (chân hương), which does not burn. */
const STICK_FOOT = 0.36

const between = (a: Point, b: Point, k: number): Point => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k
]

export interface IncenseStick {
  base: Point
  /** Top of the red foot, where the burning part begins. */
  foot: Point
  /** The glowing tip, moving down to the foot as the stick burns. */
  tip: Point
}

/** The sticks at a burn progress from 0 (just lit) to 1 (burnt out). */
export function incenseSticks(progress: number): IncenseStick[] {
  const p = Math.min(1, Math.max(0, progress))
  return STICKS.map(({ base, top }) => {
    const foot = between(base, top, STICK_FOOT)
    return { base, foot, tip: between(top, foot, p) }
  })
}
