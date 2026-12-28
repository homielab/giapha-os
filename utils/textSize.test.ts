import { describe, expect, test } from 'bun:test'

import {
  parseTextSize,
  TEXT_SIZE_INIT_SCRIPT,
  TEXT_SIZE_KEY,
  TEXT_SIZES
} from '@/utils/textSize'

describe('parseTextSize', () => {
  test('keeps the known sizes', () => {
    for (const size of TEXT_SIZES) expect(parseTextSize(size)).toBe(size)
  })

  test('falls back to normal', () => {
    expect(parseTextSize(null)).toBe('normal')
    expect(parseTextSize(undefined)).toBe('normal')
    expect(parseTextSize('huge')).toBe('normal')
  })
})

describe('TEXT_SIZE_INIT_SCRIPT', () => {
  function run(saved: string | null | Error) {
    const dataset: Record<string, string> = {}
    const localStorage = {
      getItem(key: string) {
        if (saved instanceof Error) throw saved
        return key === TEXT_SIZE_KEY ? saved : null
      }
    }
    new Function('localStorage', 'document', TEXT_SIZE_INIT_SCRIPT)(
      localStorage,
      { documentElement: { dataset } }
    )
    return dataset.textSize
  }

  test('sets the saved size on the root element', () => {
    expect(run('large')).toBe('large')
    expect(run('xlarge')).toBe('xlarge')
  })

  test('leaves the root alone without a valid choice or storage', () => {
    expect(run(null)).toBeUndefined()
    expect(run('normal')).toBeUndefined()
    expect(run('<script>')).toBeUndefined()
    expect(run(new Error('blocked'))).toBeUndefined()
  })
})
