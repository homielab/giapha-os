import type { TranslationValues } from '@/lib/i18n/interpolate'
import type { TranslationKey } from '@/lib/i18n/messages'

type Translate = (key: TranslationKey, values?: TranslationValues) => string

/**
 * A generation's name as a book prints it: in words for the first ten ("Đời
 * thứ nhất", "First generation"), with the number after that ("Đời 11").
 */
export function generationName(generation: number, t: Translate): string {
  const words = t('lineageBookGenerationWords').split('|')
  return words[generation - 1] ?? t('lineageBookGeneration', { n: generation })
}
