// Two columns up to `lg`, three from there: six tracks, so that the cards of a
// last row that is not full can share it.
export const FEATURE_GRID = 'grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6'

/**
 * The width of card `index` among `count`, so that no row ends with a hole or a
 * single card: in two columns an odd last card takes the row; in three columns
 * the cards left over share their row (two) or the last two rows (four cards,
 * two a row).
 */
export function cardSpan(index: number, count: number): string {
  const narrow = count % 2 === 1 && index === count - 1 ? 'col-span-2' : ''
  const rest = count % 3
  const halves = rest === 2 ? 2 : rest === 1 ? Math.min(4, count) : 0
  const wide =
    count === 1
      ? 'lg:col-span-6'
      : index >= count - halves
        ? 'lg:col-span-3'
        : 'lg:col-span-2'
  return `${narrow} ${wide}`.trim()
}
