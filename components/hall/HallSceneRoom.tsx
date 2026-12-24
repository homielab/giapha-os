// The room of the hall scene: wall, roof beams, panel doors, floor, columns
// and lanterns. Fixed colours: see HallSceneDefs.

const LANTERN_XS = [160, 840]
const TILE_COLUMNS = Array.from({ length: 33 }, (_, i) => i - 16)
const TILE_ROWS = [1, 2, 3, 4].map((k) => 624 + 136 * Math.pow(k / 5, 1.5))
/** Left edges of the four panel-door leaves between the columns. */
const DOOR_XS = [92, 158, 780, 846]
const BALUSTERS = [10, 21, 32, 43, 54]
/** A panel door leaf (cửa bức bàn): turned balusters over two carved panels. */
function DoorLeaf({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect y='70' width='62' height='540' fill='url(#hs-door)' />
      <rect
        x='.5'
        y='70.5'
        width='61'
        height='539'
        fill='none'
        stroke='#3d1a10'
      />
      <rect x='6' y='88' width='50' height='222' fill='#0c0403' />
      {BALUSTERS.map((bx) => (
        <path
          key={bx}
          d={`M${bx} 88v222`}
          stroke='#4a2114'
          strokeWidth='5'
          strokeDasharray='26 3'
        />
      ))}
      <rect
        x='6'
        y='88'
        width='50'
        height='222'
        fill='none'
        stroke='#5a2a18'
        strokeWidth='1.5'
      />
      <rect x='6' y='322' width='50' height='40' fill='#241009' />
      <path
        d='M31 328 48 342 31 356 14 342Z'
        fill='none'
        stroke='#b98c38'
        strokeWidth='1'
        opacity='.45'
      />
      <rect x='6' y='374' width='50' height='220' fill='#241009' />
      <rect
        x='12'
        y='382'
        width='38'
        height='204'
        fill='none'
        stroke='#b98c38'
        strokeWidth='1'
        opacity='.3'
      />
      <path
        d='M31 446 44 484 31 522 18 484Z'
        fill='none'
        stroke='#b98c38'
        strokeWidth='1'
        opacity='.4'
      />
    </g>
  )
}

/** A red column on a carved stone base, with gilt rings under the beam. */
function Column({ x, width }: { x: number; width: number }) {
  const mid = x + width / 2
  return (
    <g>
      <rect x={x} y='64' width={width} height='560' fill='url(#hs-column)' />
      <rect x={x} y='74' width={width} height='5' fill='url(#hs-gold-h)' />
      <rect
        x={x}
        y='84'
        width={width}
        height='2.5'
        fill='url(#hs-gold-h)'
        opacity='.7'
      />
      <ellipse
        cx={mid}
        cy='612'
        rx={width / 2 + 5}
        ry='7'
        fill='#b5b0a8'
        stroke='#6f6a63'
      />
      <path
        d={`M${x - 12} 630h${width + 24}l-7-14h${-(width + 10)}Z`}
        fill='#8d8982'
      />
      <path
        d={`M${x - 12} 630h${width + 24}`}
        stroke='#5c5852'
        strokeWidth='2'
      />
    </g>
  )
}

/** Walls, beams, doors, floor, outer columns and lanterns. */
export function HallSceneRoom() {
  return (
    <g aria-hidden='true'>
      <rect width='1000' height='760' fill='url(#hs-wall)' />
      {DOOR_XS.map((x) => (
        <DoorLeaf key={x} x={x} />
      ))}
      <rect
        width='1000'
        height='624'
        filter='url(#hs-grain)'
        style={{ mixBlendMode: 'multiply' }}
      />

      {/* Roof beam and its carved, gilt frieze */}
      <rect width='1000' height='44' fill='url(#hs-beam)' />
      <rect y='42' width='1000' height='24' fill='#4d110c' />
      <rect
        y='48'
        width='1000'
        height='12'
        fill='url(#hs-meander)'
        opacity='.8'
      />
      <path
        d='M0 43H1000M0 65.5H1000'
        stroke='url(#hs-gold-h)'
        strokeWidth='2'
      />
      {/* Brackets carrying the beam on the inner columns */}
      {[228, 728].map((x) => (
        <g key={x} fill='#5a140e' stroke='#d1a550' strokeWidth='.9'>
          <path d={`M${x} 66h-44q30 8 44 54Z`} />
          <path d={`M${x + 44} 66h44q-30 8-44 54Z`} />
        </g>
      ))}

      {/* Floor of square bricks, lit in front of the altar */}
      <polygon points='0,624 1000,624 1000,760 0,760' fill='url(#hs-floor)' />
      <g stroke='#1c0a06' strokeOpacity='.55' strokeWidth='1.2'>
        {TILE_COLUMNS.map((i) => (
          <path key={i} d={`M${500 + i * 44} 624L${500 + i * 105.6} 760`} />
        ))}
        {TILE_ROWS.map((y) => (
          <path key={y} d={`M0 ${y}H1000`} />
        ))}
      </g>
      <ellipse
        cx='500'
        cy='690'
        rx='360'
        ry='72'
        fill='url(#hs-glow)'
        opacity='.5'
        style={{ mixBlendMode: 'screen' }}
      />
      <rect y='614' width='1000' height='10' fill='#150604' />

      {/* The mat one stands on to bow */}
      <g>
        <polygon points='372,680 628,680 668,754 332,754' fill='url(#hs-mat)' />
        <polygon
          points='372,680 628,680 668,754 332,754'
          fill='url(#hs-weave)'
        />
        <polygon
          points='372,680 628,680 668,754 332,754'
          fill='none'
          stroke='#8f2217'
          strokeWidth='6'
        />
        <polygon
          points='380,686 620,686 656,748 344,748'
          fill='none'
          stroke='#e3bf6c'
          strokeWidth='1'
          opacity='.7'
        />
      </g>

      <Column x={36} width={48} />
      <Column x={916} width={48} />

      {LANTERN_XS.map((x, i) => (
        <g
          key={x}
          className={i ? 'hall-sway hall-late' : 'hall-sway'}
          transform={`translate(${x} 0)`}>
          <path d='M0 66V106' stroke='#d1a550' strokeWidth='2' />
          <path d='M-15 106h30l-3 9h-24Z' fill='url(#hs-gold-h)' />
          <ellipse cy='158' rx='38' ry='45' fill='url(#hs-lantern)' />
          <path
            d='M-20 118C-33 142-33 174-20 198M20 118C33 142 33 174 20 198M0 115V201M-10 116C-16 142-16 174-10 200M10 116C16 142 16 174 10 200'
            fill='none'
            stroke='#ffe2a0'
            strokeOpacity='.4'
          />
          <path
            d='M-22 146q22 8 44 0M-22 170q22 8 44 0'
            fill='none'
            stroke='#f6e2a4'
            strokeOpacity='.5'
            strokeWidth='1.4'
          />
          <path d='M-12 201h24l3 9h-30Z' fill='url(#hs-gold-h)' />
          <path
            d='M-8 210v28M-3 210v36M3 210v36M8 210v28'
            stroke='#c0392b'
            strokeWidth='2'
          />
          <circle cy='212' r='4' fill='url(#hs-gold)' />
        </g>
      ))}
    </g>
  )
}

/** The inner columns the couplet hangs on, in front of the carved screen. */
export function HallSceneColumns() {
  return (
    <g aria-hidden='true'>
      <Column x={228} width={44} />
      <Column x={728} width={44} />
    </g>
  )
}
