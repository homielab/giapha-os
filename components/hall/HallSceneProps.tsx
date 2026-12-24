// Bronze and porcelain that flank the altar on screens wide enough to show
// them: a pair of cranes standing on turtles, a pair of tall vases, and the
// censer behind the incense bowl. Fixed colours: see HallSceneDefs.

const BLOSSOMS: [number, number, number][] = [
  [800, 352, 7],
  [904, 344, 7],
  [782, 380, 6.5],
  [912, 400, 6],
  [822, 312, 7],
  [818, 396, 6],
  [868, 404, 6.5],
  [884, 372, 6],
  [808, 338, 5.5],
  [836, 430, 6],
  [846, 462, 5.5],
  [896, 360, 5],
  [826, 372, 6],
  [790, 334, 5],
  [856, 330, 6],
  [872, 352, 5],
  [842, 300, 5.5],
  [900, 322, 5],
  [776, 360, 4.5],
  [926, 380, 4.5],
  [862, 436, 5],
  [830, 344, 4.5]
]

function Blossom({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={a}
          cy={-r * 0.62}
          rx={r * 0.5}
          ry={r * 0.66}
          transform={`rotate(${a})`}
          fill='#f7b3c4'
          stroke='#d9728c'
          strokeWidth='.5'
        />
      ))}
      <circle r={r * 0.24} fill='#c8324e' />
    </g>
  )
}

/** A tall blue and white vase; `blossom` puts a branch of peach in it. */
function TallVase({ blossom }: { blossom: boolean }) {
  return (
    <g filter='url(#hs-shadow)'>
      {blossom && (
        <g>
          <path
            d='M850 492C846 440 824 400 800 352M848 450C864 410 886 384 904 344M836 420C820 396 806 388 782 380M860 424C872 408 890 404 912 400M812 372C808 350 812 332 822 312M824 396C836 370 846 340 842 300M872 396C880 370 892 344 900 322M800 352C794 346 792 340 790 334M882 380C896 378 912 380 926 380'
            fill='none'
            stroke='#3f2318'
            strokeWidth='3.6'
            strokeLinecap='round'
          />
          {BLOSSOMS.map(([x, y, r]) => (
            <Blossom key={`${x}-${y}`} x={x} y={y} r={r} />
          ))}
          <g fill='#c0392b' stroke='#e3bf6c' strokeWidth='.8'>
            <path d='M806 398v14M888 400v16' fill='none' stroke='#e3bf6c' />
            <rect x='800' y='412' width='12' height='18' rx='1.5' />
            <rect x='882' y='416' width='12' height='18' rx='1.5' />
          </g>
        </g>
      )}
      <path
        d='M820 642C798 600 798 556 822 530 830 520 830 502 825 490H875C870 502 870 520 878 530 902 556 902 600 880 642Z'
        fill='url(#hs-ceramic)'
      />
      <g fill='none' stroke='#2f5f9e'>
        <path
          d='M806 572q9-12 18 0t18 0 18 0 18 0 16 0M810 600q8-10 16 0t16 0 16 0 16 0 16 0'
          strokeWidth='2.2'
        />
        <path
          d='M826 497h48M828 503h44M822 533h56M816 618h68M822 630h56'
          strokeWidth='1.8'
        />
        <path d='M838 546q12-10 24 0q-12 10-24 0Z' strokeWidth='1.4' />
      </g>
      <path
        d='M836 500C826 540 818 560 818 600'
        fill='none'
        stroke='#fff'
        strokeWidth='5'
        strokeLinecap='round'
        opacity='.5'
      />
      <path d='M810 642h80l6 12h-92Z' fill='#3a170e' />
      <path d='M810 642h80' stroke='#d1a550' strokeWidth='1.2' />
    </g>
  )
}

/**
 * A bronze crane standing on a turtle (hạc đứng trên rùa), drawn facing
 * right with its feet at the origin.
 */
function Crane() {
  return (
    <g filter='url(#hs-shadow)'>
      {/* Turtle */}
      <ellipse cy='-2' rx='30' ry='5' fill='#2e200e' />
      <path d='M-22-6l-8 6h10ZM20-6l8 6h-10Z' fill='url(#hs-bronze)' />
      <path d='M22-10q12-8 18-1q-4 8-18 5Z' fill='url(#hs-bronze)' />
      <circle cx='35' cy='-9' r='1' fill='#1a1208' />
      <path d='M-26-4Q-26-24 0-24Q26-24 26-4Z' fill='url(#hs-bronze)' />
      <path
        d='M-18-8q4-10 12-12M-4-6q0-12 4-17M10-6q2-10 8-12M-24-10h48'
        fill='none'
        stroke='#3b2a12'
        strokeWidth='1'
        opacity='.7'
      />
      {/* Legs */}
      <path
        d='M-4-24L-2-52L-5-84M6-24L4-54L7-84'
        fill='none'
        stroke='url(#hs-bronze)'
        strokeWidth='3.4'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <path d='M-4-52h4M3-54h4' stroke='#f0d78c' strokeWidth='2' />
      {/* Tail, body and wing */}
      <path
        d='M-14-92C-30-86-38-70-36-50C-28-62-18-72-6-80Z'
        fill='url(#hs-bronze)'
      />
      <path
        d='M-18-88C-24-114 0-128 16-118C28-110 26-92 12-84C0-76-14-78-18-88Z'
        fill='url(#hs-bronze)'
      />
      <path
        d='M-12-104q12 12 26 4M-14-96q14 12 28 2M-13-88q12 8 22 0M-28-70q8-8 16-12M-32-58q8-10 18-16'
        fill='none'
        stroke='#3b2a12'
        strokeWidth='1.1'
        opacity='.75'
      />
      {/* Neck, head and beak */}
      <path
        d='M12-112C26-134 4-152 8-174C10-184 16-190 24-191'
        fill='none'
        stroke='url(#hs-bronze)'
        strokeWidth='6.5'
        strokeLinecap='round'
      />
      <path
        d='M10-114C22-134 2-152 6-172'
        fill='none'
        stroke='#f6e6aa'
        strokeWidth='1.2'
        opacity='.6'
      />
      <circle cx='26' cy='-192' r='6' fill='url(#hs-bronze)' />
      <path d='M30-195L52-200L31-188Z' fill='url(#hs-bronze)' />
      <circle cx='27' cy='-193.500' r='1' fill='#1a1208' />
      <path
        d='M22-197q4-5 9-2'
        fill='none'
        stroke='#c2412c'
        strokeWidth='2.4'
      />
    </g>
  )
}

/** Cranes and vases either side of the altar. Outside the phone's crop. */
export function HallSideProps({ tet }: { tet: boolean }) {
  return (
    <g aria-hidden='true'>
      <g transform='translate(112 654) scale(-.74 .74) translate(-850 -654)'>
        <TallVase blossom={false} />
      </g>
      <g transform='translate(888 654) scale(.74) translate(-850 -654)'>
        <TallVase blossom={tet} />
      </g>
      <g transform='translate(160 652) scale(1.06)'>
        <Crane />
      </g>
      <g transform='translate(840 652) scale(-1.06 1.06)'>
        <Crane />
      </g>
    </g>
  )
}

/**
 * The bronze censer (đỉnh đồng) standing behind the incense bowl, a lion on
 * its lid. Only on screens wide enough: on a phone it would crowd the
 * tablets.
 */
export function HallCenser() {
  return (
    <g
      aria-hidden='true'
      className='max-sm:hidden'
      transform='translate(500 452) scale(.86)'
      filter='url(#hs-shadow-sm)'>
      <path d='M-20-8l-5 10h9ZM20-8l5 10h-9Z' fill='url(#hs-bronze)' />
      {/* Upright handles */}
      <path
        d='M-22-40C-34-42-36-58-27-64M22-40C34-42 36-58 27-64'
        fill='none'
        stroke='url(#hs-bronze)'
        strokeWidth='4.5'
        strokeLinecap='round'
      />
      <ellipse cy='-26' rx='28' ry='20' fill='url(#hs-bronze)' />
      <path
        d='M-26-30q6-6 12 0t12 0 12 0 12 0M-27-22h54'
        fill='none'
        stroke='#3b2a12'
        strokeWidth='1.1'
        opacity='.75'
      />
      <circle
        cy='-14'
        r='5'
        fill='none'
        stroke='#3b2a12'
        strokeWidth='1'
        opacity='.7'
      />
      <ellipse cy='-45' rx='22' ry='4.500' fill='url(#hs-bronze)' />
      <path d='M-20-46Q0-68 20-46Z' fill='url(#hs-bronze)' />
      <path
        d='M-12-50q4-6 8 0M-2-52q4-6 8 0M8-50q3-4 6 0'
        fill='none'
        stroke='#1a1208'
        strokeWidth='1.2'
        opacity='.8'
      />
      {/* The lion on the lid */}
      <path
        d='M-9-58C-12-68-4-74 2-72C10-74 13-66 10-58Z'
        fill='url(#hs-bronze)'
      />
      <circle cx='3' cy='-76' r='5.500' fill='url(#hs-bronze)' />
      <path d='M-1-80l-2-5 5 2ZM7-80l3-4 1 5Z' fill='url(#hs-bronze)' />
      <path
        d='M-9-60q-6-2-5-9'
        fill='none'
        stroke='url(#hs-bronze)'
        strokeWidth='2.4'
        strokeLinecap='round'
      />
      <path
        d='M-16-38C-20-30-20-22-16-14'
        fill='none'
        stroke='#fff6cf'
        strokeWidth='2.4'
        strokeLinecap='round'
        opacity='.55'
      />
    </g>
  )
}
