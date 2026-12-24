// Light and air of the hall scene, drawn over everything else: the glow of
// candles and lanterns, glints on the gilt, dust in the light, dark corners.

/** Where gilt catches the light: x, y, size. */
const GLINTS: [number, number, number][] = [
  [352, 80, 5],
  [648, 140, 4],
  [250, 160, 4],
  [750, 470, 4],
  [500, 196, 5],
  [392, 440, 4],
  [632, 438, 4],
  [500, 546, 4.5],
  [330, 268, 3.5],
  [672, 300, 3.5]
]

/** Dust drifting in the candlelight: x, y, radius. */
const MOTES: [number, number, number][] = [
  [330, 330, 1.2],
  [372, 250, 0.9],
  [418, 380, 1.4],
  [446, 210, 1],
  [472, 300, 0.8],
  [528, 240, 1.2],
  [556, 360, 0.9],
  [590, 200, 1.3],
  [624, 310, 1],
  [662, 260, 1.4],
  [300, 460, 1],
  [700, 440, 1.1],
  [540, 150, 0.9],
  [400, 150, 1.1],
  [610, 520, 0.9],
  [380, 540, 1.2]
]

export function HallSceneLight({ lit }: { lit: boolean }) {
  return (
    <g aria-hidden='true' pointerEvents='none'>
      <g style={{ mixBlendMode: 'screen' }}>
        <circle
          className='hall-flick'
          cx='380'
          cy='372'
          r='178'
          fill='url(#hs-glow)'
        />
        <circle
          className='hall-flick hall-late'
          cx='620'
          cy='372'
          r='178'
          fill='url(#hs-glow)'
        />
        <circle cx='160' cy='158' r='160' fill='url(#hs-glow)' opacity='.85' />
        <circle cx='840' cy='158' r='160' fill='url(#hs-glow)' opacity='.85' />
        {/* Candlelight on the table top */}
        <ellipse
          cx='500'
          cy='500'
          rx='250'
          ry='16'
          fill='url(#hs-glow)'
          opacity='.7'
        />
        <circle
          className='hall-bowl-glow'
          cx='500'
          cy='380'
          r='150'
          fill='url(#hs-glow)'
          opacity={lit ? 0.75 : 0}
        />
        <g fill='#fff6cf'>
          {GLINTS.map(([x, y, size], i) => (
            <path
              key={i}
              className='hall-glint'
              style={{ animationDelay: `${-i * 0.9}s` }}
              transform={`translate(${x} ${y}) scale(${size / 5})`}
              d='M0-6 1.300-1.300 6 0 1.300 1.300 0 6-1.300 1.300-6 0-1.300-1.300Z'
            />
          ))}
        </g>
        <g fill='#ffe9b0'>
          {MOTES.map(([x, y, r], i) => (
            <circle
              key={i}
              className='hall-mote'
              style={{
                animationDelay: `${-i * 1.7}s`,
                animationDuration: `${14 + (i % 5) * 3}s`
              }}
              cx={x}
              cy={y}
              r={r}
            />
          ))}
        </g>
      </g>
      <rect width='1000' height='760' fill='url(#hs-vignette)' />
    </g>
  )
}
