import type { ReactNode } from 'react'

// The home page's own icons (DESIGN.md › Home page icons): a 48 grid, an ink
// outline of 2.25, one solid shape in primary and a soft fill where it helps.
// Each one is told apart by its silhouette, so no tile sits behind them.
const SOLID = 'fill-primary stroke-none'
const SOFT = 'fill-primary-soft'

const ICONS = {
  /** Family tree: a tree whose leaves are people. */
  tree: (
    <>
      <ellipse className={SOFT} cx='24' cy='20' rx='20' ry='18' />
      <path d='M24 45V31M17 45h14' />
      <circle cx='15' cy='22' r='2.8' />
      <circle cx='33' cy='22' r='2.8' />
      <path d='M10.5 31a4.5 4.5 0 0 1 9 0zM28.5 31a4.5 4.5 0 0 1 9 0z' />
      <circle className={SOLID} cx='24' cy='10.5' r='3.5' />
      <path className={SOLID} d='M18.5 21a5.5 5.5 0 0 1 11 0z' />
    </>
  ),
  /** Family introduction: an open hand scroll with a red seal. */
  scroll: (
    <>
      <path className={SOFT} d='M11 12h26v24H11z' />
      <rect x='5' y='6' width='6' height='36' rx='3' />
      <rect x='37' y='6' width='6' height='36' rx='3' />
      <path d='M31 18v12M24.5 18v6' />
      <rect className={SOLID} x='14' y='23' width='8' height='8' rx='1.5' />
    </>
  ),
  /** Ancestral hall: a roof with upturned corners on its pillars. */
  hall: (
    <>
      <path className={SOFT} d='M19 30h10v11H19z' />
      <path d='M10 25v16M38 25v16M19 41V30h10v11M4 41h40M9 45h30' />
      <path
        className={SOLID}
        d='M3 14c2 4 7 4 10 1l3-7h16l3 7c3 3 8 3 10-1 0 7-3 11-7 11H10c-4 0-7-4-7-11z'
      />
    </>
  ),
  /** Lineage book: a thread-bound book with its title slip. */
  book: (
    <>
      <rect className={SOFT} x='9' y='5' width='30' height='38' rx='2' />
      <path d='M17 5v38M9 12h8M9 20h8M9 28h8M9 36h8' />
      <rect className={SOLID} x='24' y='11' width='9' height='18' rx='1.5' />
    </>
  ),
  /** Forms of address: two people talking. */
  kinship: (
    <>
      <circle cx='13' cy='32' r='4' />
      <circle cx='35' cy='32' r='4' />
      <path
        className={SOFT}
        d='M5 46a8 8 0 0 1 16 0zM27 46a8 8 0 0 1 16 0zM28 10h13a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-2v4l-5-4h-6a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3z'
      />
      <path
        className={SOLID}
        d='M7 3h13a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 6v-6H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z'
      />
    </>
  ),
  /** Statistics: bars that are people. */
  stats: (
    <>
      <circle cx='10' cy='25' r='3.5' />
      <circle cx='38' cy='19' r='3.5' />
      <path
        className={SOFT}
        d='M5 44v-8a5 5 0 0 1 10 0v8zM33 44V30a5 5 0 0 1 10 0v14z'
      />
      <circle className={SOLID} cx='24' cy='7.5' r='4.5' />
      <path className={SOLID} d='M18 44V21a6 6 0 0 1 12 0v23z' />
      <path d='M2 44h44' />
    </>
  ),
  /** Gallery: a framed photo hanging from its nail. */
  gallery: (
    <>
      <path d='M15 12l9-8 9 8' />
      <rect className={SOFT} x='4' y='12' width='40' height='31' rx='2' />
      <circle cx='14' cy='21' r='3' />
      <path className={SOLID} d='M9 38l10-12 6 6 5-7 9 13z' />
    </>
  ),
  /** The app: a phone with a small tree on it. */
  app: (
    <>
      <rect className={SOFT} x='12' y='3' width='24' height='42' rx='5' />
      <path d='M24 26v10M19 36h10M21 8h6' />
      <circle className={SOLID} cx='24' cy='21' r='7' />
    </>
  ),
  /** Users: a person and the key they hold. */
  users: (
    <>
      <circle cx='15' cy='14' r='6.5' />
      <path className={SOFT} d='M3 42c0-8 5-14 12-14s12 6 12 14z' />
      <path
        className='stroke-primary'
        strokeWidth='4'
        d='M38 24v20M38 35h6M38 43h6'
      />
      <circle
        className='stroke-primary'
        strokeWidth='4'
        cx='38'
        cy='17'
        r='5'
      />
    </>
  ),
  /** Lineage order: generations numbered one under the other. */
  lineage: (
    <>
      <path d='M11 17v7M17 30v8M23 10h21M28 24h16M34 38h10' />
      <circle className={SOFT} cx='17' cy='24' r='6' />
      <circle className={SOFT} cx='23' cy='38' r='6' />
      <path
        strokeWidth='1.75'
        d='M14.9 22.6a2.2 2.2 0 1 1 3.8 1.4l-3.9 3.2h4.5M20.9 34.8h4.2l-2.3 2.7a2.1 2.1 0 1 1-2.1 3'
      />
      <circle className={SOLID} cx='11' cy='10' r='7' />
      <path className='stroke-on-primary' d='M9 8.5l2.5-2v7.5' />
    </>
  ),
  /** Backup: a chest that takes the data in. */
  backup: (
    <>
      <rect className={SOFT} x='5' y='23' width='38' height='21' rx='2' />
      <path d='M5 31h13M30 31h13M13 23v21M35 23v21' />
      <rect
        className='fill-raised'
        x='20'
        y='27'
        width='8'
        height='9'
        rx='1.5'
      />
      <path className={SOLID} d='M21 2h6v8h5.5L24 20l-8.5-10H21z' />
    </>
  ),
  /** Upgrade: an arrow rising from stacked layers. */
  upgrade: (
    <>
      <path className={SOFT} d='M24 22l20 8.5L24 39 4 30.5z' />
      <path d='M4 37.5L24 46l20-8.5' />
      <path className={SOLID} d='M24 2l8.5 10H27v8h-6v-8h-5.5z' />
    </>
  )
} satisfies Record<string, ReactNode>

export type FeatureIconName = keyof typeof ICONS

export const FEATURE_ICON_NAMES = Object.keys(ICONS) as FeatureIconName[]

/** Decorative: it always sits beside the feature's title. */
export default function FeatureIcon({
  name,
  className
}: {
  name: FeatureIconName
  className?: string
}) {
  return (
    <svg
      viewBox='0 0 48 48'
      fill='none'
      strokeWidth='2.25'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      className={`shrink-0 stroke-ink ${className ?? ''}`}>
      {ICONS[name]}
    </svg>
  )
}
