// The middle bay behind the altar: the carved screen (cửa võng), the shrine
// the tablets stand in, its curtain, and the inner altar with oil lamps and
// wine cups. Fixed colours: see HallSceneDefs.

/** Back wall, carved screen and the shrine itself. Drawn behind the tablets. */
export function HallShrine() {
  return (
    <g aria-hidden='true'>
      <rect x='272' y='66' width='456' height='424' fill='#350d09' />
      <rect x='272' y='66' width='456' height='424' fill='url(#hs-lattice)' />

      {/* Cửa võng: the gilt screen arching over the altar */}
      <path
        d='M272 160H728V356q-14-8-20-34-8-46-44-70-32-20-76-24H412q-44 4-76 24-36 24-44 70-6 26-20 34Z'
        fill='#641510'
        stroke='url(#hs-gold)'
        strokeWidth='3'
      />
      <path
        d='M286 172H714V304q-10-36-42-58-36-24-86-28H414q-50 4-86 28-32 22-42 58Z'
        fill='url(#hs-lattice)'
      />
      <g fill='none' stroke='url(#hs-gold)' strokeLinecap='round'>
        {/* Cloud scrolls meeting at a sun in the middle */}
        <path
          d='M300 190c30 20 56-6 84 4s40 10 62 6M700 190c-30 20-56-6-84 4s-40 10-62 6'
          strokeWidth='2.6'
        />
        <path
          d='M312 206c16 8 26-4 24-12M356 208c14 8 26-2 26-12M412 210c12 6 24 0 24-10M688 206c-16 8-26-4-24-12M644 208c-14 8-26-2-26-12M588 210c-12 6-24 0-24-10'
          strokeWidth='1.8'
          opacity='.85'
        />
        <path
          d='M296 236c8 22 4 44-8 62M704 236c-8 22-4 44 8 62M304 262c10-6 18 2 14 12M696 262c-10-6-18 2-14 12'
          strokeWidth='1.8'
          opacity='.8'
        />
      </g>
      <circle cx='500' cy='196' r='15' fill='url(#hs-gold)' />
      <circle cx='500' cy='196' r='9' fill='#c2412c' />
      <g stroke='url(#hs-gold)' strokeWidth='1.6' strokeLinecap='round'>
        <path d='M500 174v-8M519 185l7-4M481 185l-7-4M522 200l8 2M478 200l-8 2' />
      </g>

      {/* The shrine: gilt posts, a dark niche */}
      <path d='M324 252q176-46 352 0v158H324Z' fill='url(#hs-gold)' />
      <path d='M332 258q168-42 336 0v150H332Z' fill='#200705' />
      <path d='M332 258q168-42 336 0v150H332Z' fill='url(#hs-rays)' />
      <ellipse
        cx='500'
        cy='340'
        rx='150'
        ry='90'
        fill='url(#hs-glow)'
        opacity='.55'
        style={{ mixBlendMode: 'screen' }}
      />
      <g fill='url(#hs-gold-h)'>
        <rect x='324' y='262' width='12' height='148' />
        <rect x='664' y='262' width='12' height='148' />
      </g>
      <path
        d='M330 270q6 12 0 24t0 24 0 24 0 24 0 24M670 270q-6 12 0 24t0 24 0 24 0 24 0 24'
        fill='none'
        stroke='#7d5a1f'
        strokeWidth='1.2'
      />
    </g>
  )
}

/** The embroidered curtain (y môn) drawn back over the tablets. */
export function HallShrineCurtain() {
  return (
    <g aria-hidden='true' pointerEvents='none'>
      <path
        d='M334 256Q500 216 666 256V338Q648 304 622 290 562 256 500 252 438 256 378 290 352 304 334 338Z'
        fill='url(#hs-cloth)'
      />
      <path
        d='M352 262q-6 30-14 56M392 250q-10 20-30 40M608 250q10 20 30 40M648 262q6 30 14 56'
        fill='none'
        stroke='#5d120c'
        strokeWidth='1.6'
        opacity='.6'
      />
      <path
        d='M334 338Q352 304 378 290 438 256 500 252 562 256 622 290 648 304 666 338'
        fill='none'
        stroke='url(#hs-gold)'
        strokeWidth='2.4'
      />
      {/* Fringe */}
      <path
        d='M336 341Q354 308 380 294 440 261 500 257 560 261 620 294 646 308 664 341'
        fill='none'
        stroke='#e3bf6c'
        strokeWidth='5'
        strokeDasharray='1.4 3'
        opacity='.9'
      />
      <g fill='url(#hs-gold)'>
        <circle cx='500' cy='244' r='4.500' />
        <circle cx='430' cy='250' r='3.4' />
        <circle cx='570' cy='250' r='3.4' />
        <circle cx='372' cy='276' r='3' />
        <circle cx='628' cy='276' r='3' />
      </g>
      <path
        d='M334 256Q500 216 666 256'
        fill='none'
        stroke='url(#hs-gold)'
        strokeWidth='3'
      />
    </g>
  )
}

const LAMP_XS = [454, 546]
const CUP_XS = [482, 500, 518]

/** The inner altar under the tablets, with two oil lamps and three wine cups. */
export function HallInnerAltar() {
  return (
    <g aria-hidden='true'>
      <polygon points='316,402 684,402 696,418 304,418' fill='url(#hs-top)' />
      <rect x='304' y='418' width='392' height='74' fill='url(#hs-lacquer)' />
      <rect x='304' y='418' width='392' height='11' fill='#3d0d09' />
      <rect
        x='304'
        y='418'
        width='392'
        height='11'
        fill='url(#hs-meander)'
        opacity='.75'
      />
      <rect
        x='314'
        y='436'
        width='372'
        height='48'
        fill='none'
        stroke='url(#hs-gold)'
        strokeWidth='1.4'
        opacity='.7'
      />
      {CUP_XS.map((x) => (
        <g key={x} transform={`translate(${x} 414)`}>
          <path d='M-5 0h10l-2-5v-7h-6v7Z' fill='url(#hs-brass)' />
          <path
            d='M-6-12h12l-2 5h-8Z'
            fill='#b3261c'
            stroke='#e3bf6c'
            strokeWidth='.6'
          />
          <ellipse cy='-12' rx='6' ry='1.6' fill='#e3bf6c' />
        </g>
      ))}
      {LAMP_XS.map((x, i) => (
        <g key={x} transform={`translate(${x} 414)`}>
          <path d='M-7 0h14l-3-5v-9h-8v9Z' fill='url(#hs-brass)' />
          <ellipse cy='-15' rx='8' ry='2.4' fill='url(#hs-brass)' />
          <circle
            className={i ? 'hall-flick hall-late' : 'hall-flick'}
            cy='-22'
            r='12'
            fill='url(#hs-halo)'
            style={{ mixBlendMode: 'screen' }}
          />
          <path
            className={i ? 'hall-flame hall-late' : 'hall-flame'}
            d='M0-16C-3.4-19.6-2-24 0-28C2-24 3.4-19.6 0-16Z'
            fill='url(#hs-flame)'
          />
        </g>
      ))}
    </g>
  )
}
