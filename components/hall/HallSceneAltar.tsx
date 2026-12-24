// The front altar (hương án) of the hall scene and what stands on it. Fixed
// colours: see HallSceneDefs.

const CANDLE_XS = [380, 620]
const LOTUS_XS = [344, 656]
const PETAL_ANGLES = [-64, -34, 0, 34, 64]

/** A lotus carved in gilt lines over water, for the side panels. */
function CarvedLotus({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 588)`} fill='none' stroke='url(#hs-gold)'>
      {PETAL_ANGLES.map((angle) => (
        <path
          key={angle}
          d='M0-34Q11-14 0 0Q-11-14 0-34Z'
          transform={`rotate(${angle})`}
          strokeWidth='1.5'
          fill='#8f2217'
        />
      ))}
      <path d='M-12 0h24' strokeWidth='1.5' />
      <path
        d='M-48 14q12-9 24 0t24 0 24 0 24 0M-40 24q10-7 20 0t20 0 20 0 20 0'
        strokeWidth='1.3'
        opacity='.8'
      />
      <path
        d='M-44-6q10-14 22-8M44-6q-10-14-22-8'
        strokeWidth='1.3'
        opacity='.8'
        strokeLinecap='round'
      />
    </g>
  )
}

/** Sticky rice cakes for Tết: two green squares tied with bamboo string. */
function BanhChung() {
  return (
    <g transform='translate(436 502)' filter='url(#hs-shadow-sm)'>
      {[0, -15].map((y) => (
        <g key={y} transform={`translate(0 ${y})`}>
          <rect x='-18' y='-14' width='36' height='14' rx='2' fill='#4f7a34' />
          <rect x='-18' y='-14' width='36' height='5' rx='2' fill='#6c9a48' />
          <path
            d='M-18-7h36M-6-14v14M6-14v14'
            stroke='#e6d59c'
            strokeWidth='1.2'
          />
        </g>
      ))}
    </g>
  )
}

/** A feast tray on a low table before the altar, on a ceremony day. */
function FeastTray() {
  return (
    <g filter='url(#hs-shadow)' transform='translate(0 -18)'>
      <path d='M404 690h16v22h-16ZM580 690h16v22h-16Z' fill='#3d0d09' />
      <rect
        x='392'
        y='676'
        width='216'
        height='16'
        rx='3'
        fill='url(#hs-lacquer)'
      />
      <path d='M392 680h216' stroke='url(#hs-gold-h)' strokeWidth='1.4' />
      <ellipse cx='500' cy='672' rx='94' ry='13' fill='url(#hs-brass)' />
      <ellipse cx='500' cy='670' rx='86' ry='10' fill='#7d5a1f' opacity='.55' />
      {/* Boiled chicken, sticky rice, bowls, wine */}
      <path
        d='M438 668c-6-18 10-28 28-24 8-10 20-6 20 4 10 2 12 14 2 20Z'
        fill='#e3b24a'
        stroke='#b07d1e'
        strokeWidth='1'
      />
      <path
        d='M446 656q14-10 30-2'
        fill='none'
        stroke='#f5d98a'
        strokeWidth='2'
      />
      <circle cx='489' cy='645' r='4' fill='#b3261c' />
      <path d='M500 668c2-22 46-22 48 0Z' fill='#f6eed8' />
      <path
        d='M508 660c8-8 24-8 32 0'
        fill='none'
        stroke='#e3b24a'
        strokeWidth='3'
      />
      <g fill='url(#hs-ceramic)' stroke='#2f5f9e' strokeWidth='.8'>
        <path d='M554 658h26l-5 12h-16ZM416 660h20l-4 10h-12Z' />
      </g>
      <path
        d='M470 676c-5-8-4-16 2-19v-8h6v8c6 3 7 11 2 19Z'
        fill='url(#hs-ceramic)'
        stroke='#2f5f9e'
        strokeWidth='.8'
      />
    </g>
  )
}

function Candle({ x, late }: { x: number; late: boolean }) {
  return (
    <g transform={`translate(${x} 500)`}>
      <g filter='url(#hs-shadow-sm)'>
        <path
          d='M-19 0H19L12-8 6-12V-20Q10-24 6-28V-46Q11-50 6-54L14-62H-14L-6-54Q-11-50-6-46V-28Q-10-24-6-20V-12L-12-8Z'
          fill='url(#hs-brass)'
        />
        <ellipse cy='-63' rx='16' ry='4.2' fill='url(#hs-brass)' />
        <rect x='-5.5' y='-112' width='11' height='49' rx='2' fill='#b3261c' />
        <rect
          x='-3.6'
          y='-110'
          width='2.6'
          height='45'
          fill='#fff'
          opacity='.28'
        />
        <path d='M-5.5-108q3 6 5.5 2t5.5 3v-9h-11Z' fill='#d9544a' />
        <path
          d='M-2-92q0 8 1 14M2-98q1 10 0 22'
          stroke='#e9c877'
          strokeWidth='.9'
          fill='none'
          opacity='.8'
        />
      </g>
      <path d='M0-112v-6' stroke='#2a1a10' strokeWidth='1.4' />
      <circle
        className={late ? 'hall-flick hall-late' : 'hall-flick'}
        cy='-128'
        r='30'
        fill='url(#hs-halo)'
        style={{ mixBlendMode: 'screen' }}
      />
      <g className={late ? 'hall-flame hall-late' : 'hall-flame'}>
        <path
          d='M0-115C-9-124-6-136 0-148C6-136 9-124 0-115Z'
          fill='url(#hs-flame)'
        />
        <path d='M0-116C-4-121-3-127 0-133C3-127 4-121 0-116Z' fill='#fffbe6' />
      </g>
    </g>
  )
}

/**
 * The front altar with flowers, candles, fruit and water, plus the things
 * only some days bring: bánh chưng at Tết, a feast on a ceremony day. The
 * incense bowl is drawn by the scene, which makes it a button.
 */
export function HallFrontAltar({
  tet,
  feast
}: {
  tet: boolean
  feast: boolean
}) {
  return (
    <g aria-hidden='true'>
      <ellipse
        cx='500'
        cy='654'
        rx='286'
        ry='15'
        fill='#000'
        opacity='.5'
        filter='url(#hs-blur)'
      />
      {/* Curved legs and the scalloped apron between them */}
      <g fill='#4a0e0a' stroke='#b98c38' strokeWidth='1'>
        <path d='M258 520h30v96q0 26-12 36h-22q10-12 4-36Z' />
        <path d='M742 520h-30v96q0 26 12 36h22q-10-12-4-36Z' />
      </g>
      <rect x='262' y='520' width='476' height='108' fill='url(#hs-lacquer)' />
      <path
        d='M288 622H712V634Q676 652 636 638 566 620 500 642 434 620 364 638 324 652 288 634Z'
        fill='#5d120c'
        stroke='url(#hs-gold)'
        strokeWidth='1.4'
      />
      <polygon points='266,488 734,488 756,510 244,510' fill='url(#hs-top)' />
      <path d='M266 488H734' stroke='#e77a5c' strokeWidth='1' opacity='.6' />
      {/* Lacquer catching the candlelight */}
      <path
        d='M300 497H700'
        stroke='#ffd9a0'
        strokeWidth='5'
        strokeLinecap='round'
        opacity='.16'
        filter='url(#hs-blur)'
      />
      <g fill='#ffe2a6' opacity='.3' filter='url(#hs-blur)'>
        <ellipse cx='380' cy='503' rx='20' ry='4' />
        <ellipse cx='620' cy='503' rx='20' ry='4' />
      </g>
      <rect x='244' y='510' width='512' height='14' fill='#3d0d09' />
      <rect x='244' y='510' width='512' height='14' fill='url(#hs-meander)' />
      <path
        d='M244 510.5h512M244 524h512'
        stroke='url(#hs-gold-h)'
        strokeWidth='1.3'
      />

      {/* Carved panels: lotuses either side of the character for long life */}
      <g fill='#6c1510' stroke='url(#hs-gold)' strokeWidth='1.6'>
        <rect x='280' y='536' width='128' height='80' rx='3' />
        <rect x='426' y='536' width='148' height='80' rx='3' />
        <rect x='592' y='536' width='128' height='80' rx='3' />
      </g>
      <g fill='none' stroke='url(#hs-gold)' strokeWidth='1' opacity='.5'>
        <rect x='285' y='541' width='118' height='70' rx='2' />
        <rect x='431' y='541' width='138' height='70' rx='2' />
        <rect x='597' y='541' width='118' height='70' rx='2' />
      </g>
      {LOTUS_XS.map((x) => (
        <CarvedLotus key={x} x={x} />
      ))}
      <circle
        cx='500'
        cy='576'
        r='30'
        fill='#8f2217'
        stroke='url(#hs-gold)'
        strokeWidth='2'
      />
      <circle
        cx='500'
        cy='576'
        r='35'
        fill='none'
        stroke='#e3bf6c'
        strokeWidth='3'
        strokeDasharray='1.5 5.4'
      />
      <path
        d='M440 576q10-10 20 0q-10 10-20 0ZM540 576q10-10 20 0q-10 10-20 0Z'
        fill='none'
        stroke='url(#hs-gold)'
        strokeWidth='1.3'
      />
      <text
        x='500'
        y='589'
        className='hall-han'
        fontSize='36'
        fontWeight='700'
        fill='url(#hs-gold)'
        filter='url(#hs-gilt)'
        textAnchor='middle'>
        壽
      </text>

      {/* Vase of chrysanthemums */}
      <g transform='translate(322 500)' filter='url(#hs-shadow-sm)'>
        <path
          d='M-3-58C-10-82-22-98-28-116M0-58C0-88 2-108 0-132M3-58C10-80 20-94 30-112M-2-58C-8-72-16-78-24-86M2-58C8-70 14-76 24-82M-1-58C-6-84-10-96-12-106M1-58C6-82 10-92 14-100'
          stroke='#3f6b2f'
          strokeWidth='2'
          fill='none'
        />
        <g fill='#4f8038'>
          <path d='M-10-74q-12-2-16 8q12 2 16-8ZM10-72q12-2 16 8q-12 2-16-8ZM-4-92q-10-6-16 0q8 8 16 0ZM6-96q10-6 16 0q-8 8-16 0Z' />
        </g>
        {(
          [
            [-28, -118, 11],
            [0, -134, 12],
            [30, -114, 11],
            [-24, -88, 8.5],
            [24, -84, 8.5],
            [-12, -108, 8],
            [14, -102, 8]
          ] as const
        ).map(([cx, cy, r]) => (
          <g key={`${cx}${cy}`}>
            <circle cx={cx} cy={cy} r={r} fill='#f4c531' />
            <circle
              cx={cx}
              cy={cy}
              r={r * 0.72}
              fill='none'
              stroke='#d99a14'
              strokeWidth={r * 0.5}
              strokeDasharray='1.6 1.6'
            />
            <circle cx={cx} cy={cy} r={r * 0.3} fill='#a9660a' />
          </g>
        ))}
        <path
          d='M-13 0C-24-18-20-44-8-50V-60H8V-50C20-44 24-18 13 0Z'
          fill='url(#hs-ceramic)'
        />
        <path
          d='M-17-24c8-7 12 6 17 0s9 6 17 0M-8-54H8M-12-5h24M-14-36q14 8 28 0'
          fill='none'
          stroke='#2f5f9e'
          strokeWidth='1.7'
        />
      </g>

      {/* Tray of five fruits */}
      <g transform='translate(678 500)' filter='url(#hs-shadow-sm)'>
        <path d='M-12 0h24l-5-8v-13h-14v13Z' fill='url(#hs-brass)' />
        <ellipse cy='-23' rx='42' ry='7.5' fill='url(#hs-brass)' />
        <ellipse cy='-25' rx='36' ry='4.5' fill='#7d5a1f' opacity='.5' />
        <path
          d='M-36-30C-32-58-8-68 16-60M-31-30C-25-52-6-60 16-54M-25-30C-19-46-4-52 14-48'
          fill='none'
          stroke='#c9c73c'
          strokeWidth='7.5'
          strokeLinecap='round'
        />
        <path
          d='M-36-30C-32-58-8-68 16-60'
          fill='none'
          stroke='#7f8f22'
          strokeWidth='1'
        />
        {(
          [
            [2, -56, 18, '#d9cf52'],
            [26, -40, 12, '#ec8a2c'],
            [-9, -36, 10, '#b3261c'],
            [11, -33, 9, '#f0a92e']
          ] as const
        ).map(([cx, cy, r, fill]) => (
          <g key={fill}>
            <circle cx={cx} cy={cy} r={r} fill={fill} />
            <circle cx={cx} cy={cy} r={r} fill='url(#hs-fruit)' />
          </g>
        ))}
        <g fill='#6b3a8a'>
          <circle cx='-26' cy='-34' r='4.4' />
          <circle cx='-19' cy='-31' r='4.4' />
          <circle cx='-28' cy='-27' r='4.2' />
          <circle cx='-21' cy='-25' r='4.2' />
        </g>
        <path d='M2-74q8-8 14-2q-6 6-14 2Z' fill='#4f8038' />
      </g>

      {/* Three cups of water; a wine flask, or bánh chưng at Tết */}
      <g
        transform='translate(566 502)'
        fill='url(#hs-ceramic)'
        stroke='#2f5f9e'
        strokeWidth='.8'
        filter='url(#hs-shadow-sm)'>
        <path d='M-23-10h13l-2 10h-9ZM-6.500-10h13l-2 10h-9ZM10-10h13l-2 10h-9Z' />
      </g>
      {tet ? (
        <BanhChung />
      ) : (
        <g transform='translate(434 502)' filter='url(#hs-shadow-sm)'>
          <path
            d='M-7 0C-14-9-12-20-3.500-24V-33H3.500V-24C12-20 14-9 7 0Z'
            fill='url(#hs-ceramic)'
            stroke='#2f5f9e'
            strokeWidth='.8'
          />
          <path
            d='M-9-12q9 5 18 0'
            fill='none'
            stroke='#2f5f9e'
            strokeWidth='1.2'
          />
          <rect x='-3' y='-37' width='6' height='5' rx='1' fill='#b3261c' />
        </g>
      )}

      {CANDLE_XS.map((x, i) => (
        <Candle key={x} x={x} late={i === 1} />
      ))}

      {feast && <FeastTray />}
    </g>
  )
}

/** The blue and white incense bowl with the feet of old sticks in its ash. */
export function HallIncenseBowl() {
  return (
    <>
      <g filter='url(#hs-shadow)'>
        <path d='M478 494h44l5 8h-54Z' fill='#7f909b' />
        <path
          d='M452 442C452 476 470 492 482 496H518C530 492 548 476 548 442Z'
          fill='url(#hs-ceramic)'
        />
        <g fill='none' stroke='#2f5f9e' strokeLinecap='round'>
          {/* Two bands, a running wave, lotus petals round the foot */}
          <path d='M454 449H546M456 454H544' strokeWidth='1.4' />
          <path
            d='M460 468q7-9 14 0t14 0 14 0 14 0 14 0 12 0'
            strokeWidth='2'
          />
          <path
            d='M474 492q-2-9 6-12 6 4 6 12M488 493q-1-10 6-13 6 4 6 13M502 493q0-10 6-13 7 3 6 13M516 492q0-8 6-12 8 3 6 12'
            strokeWidth='1.3'
          />
        </g>
        <path
          d='M466 458C467 472 473 483 481 490'
          fill='none'
          stroke='#fff'
          strokeWidth='5'
          strokeLinecap='round'
          opacity='.6'
        />
      </g>
      <ellipse cx='500' cy='442' rx='48' ry='9.5' fill='#f7f9fa' />
      <ellipse
        cx='500'
        cy='442'
        rx='48'
        ry='9.5'
        fill='none'
        stroke='#d9b05a'
        strokeWidth='1.2'
      />
      <ellipse cx='500' cy='442.500' rx='42' ry='6.8' fill='#8a8174' />
      <ellipse cx='494' cy='441' rx='24' ry='3.4' fill='#a39a8c' opacity='.7' />
      <path
        d='M484 442l-4-17M491 441l-2-23M510 441l3-20M517 442l5-15M497 440v-13M504 440l1-10'
        stroke='#a8231a'
        strokeWidth='1.6'
        strokeLinecap='round'
      />
    </>
  )
}
