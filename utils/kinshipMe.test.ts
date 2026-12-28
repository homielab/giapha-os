import { describe, expect, test } from 'bun:test'

import { parseRemembered, pickRemembered, rememberId } from '@/utils/kinshipMe'

describe('the remembered "I am"', () => {
  test('the latest choice comes first and is kept once', () => {
    expect(rememberId(['a', 'b'], 'b')).toEqual(['b', 'a'])
    expect(rememberId([], 'a')).toEqual(['a'])
  })

  test('old choices fall off the end', () => {
    let list: string[] = []
    for (let i = 0; i < 50; i++) list = rememberId(list, `p${i}`)
    expect(list[0]).toBe('p49')
    expect(list.length).toBeLessThan(50)
  })

  test('each family tree gets its own latest member', () => {
    const list = rememberId(rememberId([], 'tree1-an'), 'tree2-binh')
    expect(pickRemembered(list, (id) => id.startsWith('tree1'))).toBe(
      'tree1-an'
    )
    expect(pickRemembered(list, (id) => id.startsWith('tree2'))).toBe(
      'tree2-binh'
    )
  })

  test('a deleted member is passed over', () => {
    expect(pickRemembered(['gone', 'kept'], (id) => id === 'kept')).toBe('kept')
    expect(pickRemembered(['gone'], () => false)).toBeNull()
  })

  test('anything else in the storage is no choice', () => {
    expect(parseRemembered(null)).toEqual([])
    expect(parseRemembered('not json')).toEqual([])
    expect(parseRemembered('{"a":1}')).toEqual([])
    expect(parseRemembered('["a",2,"b"]')).toEqual(['a', 'b'])
  })
})
