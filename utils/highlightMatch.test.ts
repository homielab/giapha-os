import { describe, expect, test } from 'bun:test'

import { highlightMatch } from './highlightMatch'

const marked = (text: string, query: string) =>
  highlightMatch(text, query)
    .filter((p) => p.match)
    .map((p) => p.text)

describe('highlightMatch', () => {
  test('ignores accents, case and đ', () => {
    expect(marked('Nguyễn Văn Đức', 'nguyen')).toEqual(['Nguyễn'])
    expect(marked('Nguyễn Văn Đức', 'DUC')).toEqual(['Đức'])
  })
  test('a decomposed name is marked at the right place', () => {
    expect(marked('Nguyễn Đức'.normalize('NFD'), 'duc')).toEqual(['Đức'])
  })
  test('a whole word, then a word start, wins over the inside of a word', () => {
    expect(marked('Vạn Văn An', 'an')).toEqual(['An'])
    expect(marked('Hoàng Anh', 'an')).toEqual(['An'])
    expect(marked('Hoàng', 'an')).toEqual(['àn'])
  })
  test('years and empty queries mark nothing; the text is kept', () => {
    expect(highlightMatch('Trần An', '1950')).toEqual([
      { text: 'Trần An', match: false }
    ])
    expect(highlightMatch('Trần An', ' ')).toEqual([
      { text: 'Trần An', match: false }
    ])
  })
})
