import type { KinshipResult } from './types'

/** Default term → the term this family uses. */
export type KinshipTermMap = Record<string, string>

export const MAX_CUSTOM_TERMS = 200
export const MAX_TERM_LENGTH = 60

/** Common default terms, offered while typing; any other term works too. */
export const COMMON_KINSHIP_TERMS = [
  'Bố',
  'Mẹ',
  'Ông nội',
  'Bà nội',
  'Ông ngoại',
  'Bà ngoại',
  'Cụ ông (ông cố) nội',
  'Cụ bà (bà cố) nội',
  'Cụ ông (ông cố) ngoại',
  'Cụ bà (bà cố) ngoại',
  'Kỵ',
  'Bác',
  'Bác gái',
  'Chú',
  'Thím',
  'Cô',
  'Dượng',
  'Cậu',
  'Mợ',
  'Dì',
  'Ông Bác',
  'Bà Bác',
  'Ông Chú',
  'Bà Thím',
  'Bà Cô',
  'Ông Cậu',
  'Bà Mợ',
  'Bà Dì',
  'Ông Dượng',
  'Anh trai',
  'Chị gái',
  'Em trai',
  'Em gái',
  'Anh họ',
  'Chị họ',
  'Em họ',
  'Anh rể',
  'Chị dâu',
  'Em rể',
  'Em dâu',
  'Con',
  'Con dâu',
  'Con rể',
  'Cháu',
  'Chắt',
  'Chít',
  'Vợ',
  'Chồng',
  'Vợ cũ',
  'Chồng cũ',
  'Bố vợ',
  'Mẹ vợ',
  'Bố chồng',
  'Mẹ chồng',
  'Bố dượng',
  'Mẹ kế',
  'Ông thông gia',
  'Bà thông gia'
]

const normalize = (text: string) =>
  text.normalize('NFC').trim().replace(/\s+/g, ' ')

/** Reads a stored or submitted map: unusable, unchanged and extra entries go. */
export function parseKinshipTerms(value: unknown): KinshipTermMap {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const entries: [string, string][] = []
  for (const [rawFrom, rawTo] of Object.entries(value)) {
    if (typeof rawTo !== 'string') continue
    const from = normalize(rawFrom)
    const to = normalize(rawTo)
    if (!from || !to || from === to) continue
    if (from.length > MAX_TERM_LENGTH || to.length > MAX_TERM_LENGTH) continue
    entries.push([from, to])
    if (entries.length === MAX_CUSTOM_TERMS) break
  }
  return Object.fromEntries(entries)
}

const SPOUSE_OF = /^(Vợ|Chồng|Vợ\/Chồng) của (.+)$/

/**
 * The family's term for a default one. A term that lists alternatives
 * ("Bác/Chú") is replaced part by part unless it has an entry of its own, and
 * so is the relative in "Vợ của Ông nội".
 */
export function customKinshipTerm(term: string, terms: KinshipTermMap): string {
  if (Object.hasOwn(terms, term)) return terms[term]
  const spouse = SPOUSE_OF.exec(term)
  if (spouse) return `${spouse[1]} của ${customKinshipTerm(spouse[2], terms)}`
  if (!term.includes('/')) return term
  const parts = term
    .split('/')
    .map((part) => (Object.hasOwn(terms, part) ? terms[part] : part))
  return [...new Set(parts)].join('/')
}

/** A kinship result with both terms in the family's own words. */
export function withCustomTerms(
  result: KinshipResult,
  terms: KinshipTermMap
): KinshipResult {
  return {
    ...result,
    aCallsB: customKinshipTerm(result.aCallsB, terms),
    bCallsA: customKinshipTerm(result.bCallsA, terms)
  }
}
