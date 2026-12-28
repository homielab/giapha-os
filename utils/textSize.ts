export const TEXT_SIZES = ['normal', 'large', 'xlarge'] as const
export type TextSize = (typeof TEXT_SIZES)[number]

/** localStorage key that remembers the text size on this device. */
export const TEXT_SIZE_KEY = 'giapha-text-size'

/** Stored value → size; anything unknown is the normal size. */
export function parseTextSize(raw: string | null | undefined): TextSize {
  return raw === 'large' || raw === 'xlarge' ? raw : 'normal'
}

/**
 * Inline script for <head>: sets <html data-text-size> from the saved choice before the
 * page paints, so the other size never flashes. `app/globals.css` turns the attribute
 * into the root font size.
 */
export const TEXT_SIZE_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('${TEXT_SIZE_KEY}');if(s==='large'||s==='xlarge')document.documentElement.dataset.textSize=s}catch(e){}})()`

const listeners = new Set<() => void>()

/** The size the page shows now. */
export function readTextSize(): TextSize {
  return parseTextSize(document.documentElement.dataset.textSize)
}

/** Shows a size and remembers it. */
export function writeTextSize(size: TextSize) {
  try {
    if (size === 'normal') localStorage.removeItem(TEXT_SIZE_KEY)
    else localStorage.setItem(TEXT_SIZE_KEY, size)
  } catch {
    // Storage off (private mode): the choice lasts for this page only.
  }
  applyTextSize(size)
}

function applyTextSize(size: TextSize) {
  const root = document.documentElement
  if (size === 'normal') delete root.dataset.textSize
  else root.dataset.textSize = size
  listeners.forEach((listener) => listener())
}

/** For useSyncExternalStore: this tab's choice, and the one made in another tab. */
export function subscribeTextSize(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === TEXT_SIZE_KEY)
      applyTextSize(parseTextSize(event.newValue))
  }
  listeners.add(listener)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}
