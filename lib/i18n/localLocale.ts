import { getLocale, localeFromAcceptLanguage, type Locale } from './locales'

// The language of the app on a device: there is no server to read a cookie, so the choice
// is kept in the browser's storage. Before any choice it is the device's language.

const STORAGE_KEY = 'locale'

/** What the functions below need from the browser; a test passes its own. */
export interface LocaleDevice {
  storage: Pick<Storage, 'getItem' | 'setItem'> | null
  languages: readonly string[]
}

function browserDevice(): LocaleDevice {
  let storage: Storage | null = null
  try {
    storage = window.localStorage
  } catch {
    // Storage switched off: the choice lasts until the app is closed.
  }
  return { storage, languages: navigator.languages ?? [] }
}

// The choice of this run, for a device that refuses to store it.
let chosen: Locale | undefined
const listeners = new Set<() => void>()

export function readLocalLocale(
  device: LocaleDevice = browserDevice()
): Locale {
  if (chosen) return chosen
  let stored: string | null = null
  try {
    stored = device.storage?.getItem(STORAGE_KEY) ?? null
  } catch {
    // Unreadable storage counts as no choice.
  }
  return stored
    ? getLocale(stored)
    : localeFromAcceptLanguage(device.languages.join(','))
}

export function storeLocalLocale(
  locale: Locale,
  device: LocaleDevice = browserDevice()
) {
  chosen = locale
  try {
    device.storage?.setItem(STORAGE_KEY, locale)
  } catch {
    // Full or refused: `chosen` still holds it for this run.
  }
  listeners.forEach((listener) => listener())
}

/** For `useSyncExternalStore`: called when the language is changed. */
export function subscribeLocalLocale(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Tests only: forget the choice of this run. */
export function forgetLocalLocale() {
  chosen = undefined
}
