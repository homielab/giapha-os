// Gradients, patterns and filters of the hall scene. A fixed-colour
// illustration (lacquer red, gilt, dark wood) in both themes: it pictures a
// place, like a photo would. See DESIGN.md.

const stops = (colors: [string, string, number?][]) =>
  colors.map(([offset, color, opacity]) => (
    <stop
      key={offset}
      offset={offset}
      stopColor={color}
      stopOpacity={opacity}
    />
  ))

export function HallSceneDefs() {
  return (
    <defs>
      <radialGradient
        id='hs-wall'
        cx='500'
        cy='330'
        r='640'
        gradientUnits='userSpaceOnUse'>
        {stops([
          ['0', '#5c2616'],
          ['.5', '#34130b'],
          ['1', '#120504']
        ])}
      </radialGradient>
      <linearGradient id='hs-floor' x1='0' y1='0' x2='0' y2='1'>
        {stops([
          ['0', '#7a3b25'],
          ['.45', '#56261a'],
          ['1', '#27100a']
        ])}
      </linearGradient>
      <linearGradient id='hs-column' x1='0' y1='0' x2='1' y2='0'>
        {stops([
          ['0', '#2c0806'],
          ['.22', '#7c1a12'],
          ['.42', '#c8452e'],
          ['.52', '#e06a4a'],
          ['.62', '#a82c1c'],
          ['.82', '#5d120c'],
          ['1', '#240705']
        ])}
      </linearGradient>
      <linearGradient id='hs-gold' x1='0' y1='0' x2='0' y2='1'>
        {stops([
          ['0', '#fbeab2'],
          ['.45', '#dcb25c'],
          ['1', '#8a6524']
        ])}
      </linearGradient>
      <linearGradient id='hs-gold-h' x1='0' y1='0' x2='1' y2='0'>
        {stops([
          ['0', '#8a6524'],
          ['.3', '#e9c877'],
          ['.5', '#fff3c4'],
          ['.7', '#d9b05a'],
          ['1', '#7d5a1f']
        ])}
      </linearGradient>
      <linearGradient id='hs-brass' x1='0' y1='0' x2='1' y2='0'>
        {stops([
          ['0', '#5e4014'],
          ['.35', '#d8b25a'],
          ['.5', '#fbe7a6'],
          ['.68', '#b98c38'],
          ['1', '#6a4a18']
        ])}
      </linearGradient>
      <linearGradient id='hs-bronze' x1='0' y1='0' x2='1' y2='0'>
        {stops([
          ['0', '#2e200e'],
          ['.3', '#8a6a2a'],
          ['.48', '#f0d78c'],
          ['.62', '#a8843a'],
          ['1', '#33240f']
        ])}
      </linearGradient>
      <linearGradient id='hs-lacquer' x1='0' y1='0' x2='0' y2='1'>
        {stops([
          ['0', '#9c261a'],
          ['.5', '#7a1a12'],
          ['1', '#430d09']
        ])}
      </linearGradient>
      <linearGradient id='hs-top' x1='0' y1='0' x2='0' y2='1'>
        {stops([
          ['0', '#8a2016'],
          ['1', '#c0402c']
        ])}
      </linearGradient>
      <linearGradient id='hs-board' x1='0' y1='0' x2='1' y2='1'>
        {stops([
          ['0', '#8a1d14'],
          ['.5', '#6c1510'],
          ['1', '#430c09']
        ])}
      </linearGradient>
      <linearGradient id='hs-cloth' x1='0' y1='0' x2='0' y2='1'>
        {stops([
          ['0', '#c23a26'],
          ['.6', '#9a2318'],
          ['1', '#6e150e']
        ])}
      </linearGradient>
      <linearGradient id='hs-ceramic' x1='0' y1='0' x2='1' y2='0'>
        {stops([
          ['0', '#8597a5'],
          ['.3', '#eef3f5'],
          ['.45', '#ffffff'],
          ['.7', '#c9d5dc'],
          ['1', '#73858f']
        ])}
      </linearGradient>
      <linearGradient id='hs-beam' x1='0' y1='0' x2='0' y2='1'>
        {stops([
          ['0', '#150705'],
          ['1', '#4a1c11']
        ])}
      </linearGradient>
      <linearGradient id='hs-door' x1='0' y1='0' x2='0' y2='1'>
        {stops([
          ['0', '#2b100a'],
          ['1', '#1a0806']
        ])}
      </linearGradient>
      <linearGradient id='hs-flame' x1='0' y1='1' x2='0' y2='0'>
        {stops([
          ['0', '#ff6a12'],
          ['.4', '#ffb52e'],
          ['1', '#fff1b8']
        ])}
      </linearGradient>
      <linearGradient id='hs-mat' x1='0' y1='0' x2='0' y2='1'>
        {stops([
          ['0', '#a8854a'],
          ['1', '#caa765']
        ])}
      </linearGradient>
      <radialGradient id='hs-glow'>
        {stops([
          ['0', '#ffd08a', 0.62],
          ['.35', '#ff9a3c', 0.24],
          ['1', '#ff9a3c', 0]
        ])}
      </radialGradient>
      <radialGradient id='hs-halo'>
        {stops([
          ['0', '#fff6d0', 0.95],
          ['.25', '#ffc966', 0.5],
          ['1', '#ff9a3c', 0]
        ])}
      </radialGradient>
      <radialGradient id='hs-lantern' cx='.5' cy='.42' r='.62'>
        {stops([
          ['0', '#ffe2a0'],
          ['.4', '#e0452a'],
          ['1', '#6a130c']
        ])}
      </radialGradient>
      <radialGradient
        id='hs-vignette'
        cx='500'
        cy='400'
        r='650'
        gradientUnits='userSpaceOnUse'>
        {stops([
          ['.42', '#000', 0],
          ['1', '#000', 0.78]
        ])}
      </radialGradient>
      <radialGradient id='hs-fruit' cx='.35' cy='.3' r='.8'>
        {stops([
          ['0', '#fff', 0.55],
          ['.5', '#fff', 0],
          ['1', '#000', 0.28]
        ])}
      </radialGradient>

      {/* Diamond lattice of the back wall */}
      <pattern
        id='hs-lattice'
        width='26'
        height='26'
        patternUnits='userSpaceOnUse'>
        <path
          d='M13 2 24 13 13 24 2 13Z M13 8 18 13 13 18 8 13Z'
          fill='none'
          stroke='#d1a550'
          strokeWidth='.8'
          opacity='.3'
        />
      </pattern>
      {/* Hồi văn: the squared meander of carved borders */}
      <pattern
        id='hs-meander'
        width='18'
        height='12'
        patternUnits='userSpaceOnUse'>
        <path
          d='M0 10.5H15V2.5H5V7H10.5'
          fill='none'
          stroke='#e3bf6c'
          strokeWidth='1.3'
        />
      </pattern>
      <pattern
        id='hs-rays'
        width='12'
        height='12'
        patternUnits='userSpaceOnUse'>
        <path d='M0 12 12 0' stroke='#d1a550' strokeWidth='.6' opacity='.2' />
      </pattern>
      <pattern id='hs-weave' width='8' height='6' patternUnits='userSpaceOnUse'>
        <path
          d='M0 1.5H8M0 4.5H8'
          stroke='#7d5f2c'
          strokeWidth='.7'
          opacity='.5'
        />
        <path
          d='M2 0V6M6 0V6'
          stroke='#e6cf96'
          strokeWidth='.5'
          opacity='.35'
        />
      </pattern>

      <filter id='hs-grain' x='0' y='0' width='100%' height='100%'>
        <feTurbulence
          type='fractalNoise'
          baseFrequency='.012 .55'
          numOctaves='2'
          seed='7'
        />
        <feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 -.12' />
      </filter>
      <filter id='hs-shadow' x='-30%' y='-30%' width='160%' height='170%'>
        <feDropShadow
          dx='0'
          dy='5'
          stdDeviation='5'
          floodColor='#000'
          floodOpacity='.55'
        />
      </filter>
      <filter id='hs-shadow-sm' x='-30%' y='-30%' width='160%' height='170%'>
        <feDropShadow
          dx='0'
          dy='2.5'
          stdDeviation='2.2'
          floodColor='#000'
          floodOpacity='.5'
        />
      </filter>
      {/* Gilt lettering: a dark edge below, a light one above */}
      <filter id='hs-gilt' x='-10%' y='-20%' width='120%' height='140%'>
        <feDropShadow
          dx='0'
          dy='1.4'
          stdDeviation='.5'
          floodColor='#2a0a05'
          floodOpacity='.95'
          result='low'
        />
        <feDropShadow
          in='low'
          dx='0'
          dy='-.6'
          stdDeviation='.15'
          floodColor='#fff6cf'
          floodOpacity='.55'
        />
      </filter>
      <filter id='hs-blur'>
        <feGaussianBlur stdDeviation='3' />
      </filter>
      <filter id='hs-blur-lg' x='-50%' y='-50%' width='200%' height='200%'>
        <feGaussianBlur stdDeviation='9' />
      </filter>
    </defs>
  )
}
