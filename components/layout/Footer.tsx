const LINKS = [
  ['Gia Phả OS', 'https://github.com/homielab/giapha-os'],
  ['HomieLab', 'https://homielab.com'],
  ['Vietnam UI', 'https://vui.homielab.com']
] as const

/** One quiet line of credits under a page. */
export default function Footer({ className = '' }: { className?: string }) {
  return (
    <footer
      className={`px-4 py-4 text-center text-small text-ink-muted ${className} print:hidden`}>
      <p className='flex flex-wrap items-center justify-center gap-x-2 gap-y-1'>
        {LINKS.map(([name, href], i) => (
          <span key={href} className='inline-flex items-center gap-2'>
            {i > 0 && <span aria-hidden='true'>·</span>}
            <a
              href={href}
              target='_blank'
              rel='noopener noreferrer'
              className='rounded-sm py-1 transition-colors hover:text-primary'>
              {name}
            </a>
          </span>
        ))}
      </p>
    </footer>
  )
}
