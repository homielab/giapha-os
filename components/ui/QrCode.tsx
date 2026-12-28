import qrcode from 'qrcode-generator'
import { useMemo } from 'react'

/** Light modules around the code, which scanners need. */
const QUIET = 4

/** The QR code of a text as one SVG path, drawn here: no image service is asked. */
function qrPath(text: string): { size: number; path: string } {
  const qr = qrcode(0, 'M')
  qr.addData(text)
  qr.make()
  const count = qr.getModuleCount()
  let path = ''
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++)
      if (qr.isDark(row, col)) path += `M${col + QUIET},${row + QUIET}h1v1h-1z`
  return { size: count + QUIET * 2, path }
}

/** A QR code holding exactly `text`. Black on white whatever the theme: scanners read that. */
export function QrCode({
  text,
  label,
  className = 'size-48 shrink-0 rounded-md'
}: {
  text: string
  /** What the code holds, for people who cannot see it. */
  label: string
  className?: string
}) {
  const qr = useMemo(() => qrPath(text), [text])
  return (
    <svg
      role='img'
      aria-label={label}
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      shapeRendering='crispEdges'
      className={className}>
      <rect width={qr.size} height={qr.size} fill='white' />
      <path d={qr.path} fill='black' />
    </svg>
  )
}
