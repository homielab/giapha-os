import { normalizeSearchText } from './search'

export interface TextPart {
  text: string
  match: boolean
}

/**
 * Splits a name into the parts the query matched and the rest, ignoring
 * accents like the search itself: "nguyen" marks "Nguyễn". A word start wins
 * over a match inside a word ("an" marks the last word of "Vạn Văn An").
 */
export function highlightMatch(text: string, query: string): TextPart[] {
  const chars = Array.from(text.normalize('NFC'))
  // One normalised character per source character keeps the positions equal.
  const plain = chars.map((c) => normalizeSearchText(c)[0] ?? ' ').join('')
  const marked = new Array<boolean>(chars.length).fill(false)
  for (const word of normalizeSearchText(query).split(' ')) {
    if (!word || /^\d+$/.test(word)) continue
    const whole = ` ${plain} `.indexOf(` ${word} `)
    const start = whole >= 0 ? whole : ` ${plain}`.indexOf(` ${word}`)
    const at = start >= 0 ? start : plain.indexOf(word)
    if (at >= 0) marked.fill(true, at, at + word.length)
  }
  const parts: TextPart[] = []
  chars.forEach((c, i) => {
    const last = parts[parts.length - 1]
    if (last && last.match === marked[i]) last.text += c
    else parts.push({ text: c, match: marked[i] })
  })
  return parts
}
