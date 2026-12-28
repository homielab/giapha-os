import { beforeEach, describe, expect, test } from 'bun:test'

import {
  forgetLocalLocale,
  readLocalLocale,
  storeLocalLocale,
  subscribeLocalLocale,
  type LocaleDevice
} from './localLocale'

function device(languages: string[], stored: Record<string, string> = {}) {
  const values = new Map(Object.entries(stored))
  return {
    values,
    languages,
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => void values.set(key, value)
    }
  } satisfies LocaleDevice & { values: Map<string, string> }
}

beforeEach(forgetLocalLocale)

describe('the language of the app on a device', () => {
  test('follows the device until one is chosen', () => {
    expect(readLocalLocale(device(['en-US', 'vi']))).toBe('en')
    expect(readLocalLocale(device(['vi-VN', 'en']))).toBe('vi')
    expect(readLocalLocale(device(['fr-FR']))).toBe('vi')
  })

  test('a stored choice wins over the device', () => {
    expect(readLocalLocale(device(['en-US'], { locale: 'vi' }))).toBe('vi')
  })

  test('a choice is stored, announced, and read back after a restart', () => {
    const phone = device(['vi-VN'])
    let announced = 0
    const stop = subscribeLocalLocale(() => announced++)
    storeLocalLocale('en', phone)
    stop()
    storeLocalLocale('en', phone)
    expect(announced).toBe(1)

    forgetLocalLocale()
    expect(readLocalLocale(phone)).toBe('en')
  })

  test('a device that refuses to store keeps the choice for this run', () => {
    const refusing: LocaleDevice = {
      languages: ['vi-VN'],
      storage: {
        getItem: () => {
          throw new Error('denied')
        },
        setItem: () => {
          throw new Error('denied')
        }
      }
    }
    expect(readLocalLocale(refusing)).toBe('vi')
    storeLocalLocale('en', refusing)
    expect(readLocalLocale(refusing)).toBe('en')
    expect(readLocalLocale({ languages: ['vi'], storage: null })).toBe('en')
  })
})
