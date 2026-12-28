import type { PersonRow, RelationshipRow } from '@/core'

/**
 * Person columns the members and lineage views read. `note` and `created_at`
 * are left out: no list, tree or mindmap view uses them. `updated_at` is kept
 * because the members list sorts by it ("Recently updated"). The member detail
 * and edit pages still load the whole row.
 */
export const PERSON_LIST_FIELDS = [
  'id',
  'full_name',
  'gender',
  'birth_year',
  'birth_month',
  'birth_day',
  'death_year',
  'death_month',
  'death_day',
  'death_lunar_year',
  'death_lunar_month',
  'death_lunar_day',
  'is_deceased',
  'is_in_law',
  'birth_order',
  'generation',
  'other_names',
  'avatar_url',
  'updated_at'
] as const satisfies readonly (keyof PersonRow)[]

/** `PERSON_LIST_FIELDS` as a select list, for queries that embed persons. */
export const PERSON_LIST_COLUMNS = PERSON_LIST_FIELDS.join(', ')

/** Columns of the relationship picker's name list. */
export const PERSON_PICKER_FIELDS = [
  'id',
  'full_name',
  'gender',
  'birth_year',
  'birth_month',
  'birth_day',
  'other_names'
] as const satisfies readonly (keyof PersonRow)[]

/**
 * The same with the member's photo, for a picker that shows it: `updated_at` changes with
 * the photo and is part of its address.
 */
export const PERSON_PICKER_PHOTO_FIELDS = [
  ...PERSON_PICKER_FIELDS,
  'avatar_url',
  'updated_at'
] as const satisfies readonly (keyof PersonRow)[]

/** What a picker reads of a member, with the photo only where the picker can show it. */
export const personPickerFields = (photos: boolean) =>
  photos ? PERSON_PICKER_PHOTO_FIELDS : PERSON_PICKER_FIELDS

/**
 * Relationship columns the members and lineage views read: only the links.
 * `note`, `created_at` and `updated_at` are left out (the detail modal, the
 * member page and the edit form still load the whole row).
 */
export const RELATIONSHIP_FIELDS = [
  'id',
  'type',
  'person_a',
  'person_b',
  'created_at'
] as const satisfies readonly (keyof RelationshipRow)[]

/** `RELATIONSHIP_FIELDS` as a select list. */
export const RELATIONSHIP_COLUMNS = RELATIONSHIP_FIELDS.join(', ')
