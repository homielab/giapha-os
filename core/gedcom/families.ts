import { parseGedcomDate } from './dates'
import { createNoteReader } from './notes'
import type { PersonContext } from './persons'
import type { ParseRecord } from './records'
import { sourceNotes } from './sources'
import type { GedcomRelationship } from './types'

// Relationships of the FAM records: a marriage between HUSB and WIFE (with
// the family's NOTEs and cited sources as its note) and a parent link from
// each of them to every CHIL. `ctx.adoptedLinks` holds `${indiXref}
// ${famXref}` of FAMC links marked PEDI ADOPTED, FOSTER, STEP
// or SEALING. Members missing from `idMap`
// are skipped. DIV marks the marriage as divorced, in the year of its DATE.
// MARR (DATE, PLAC), and what a DIV says beyond a year, become
// "Kết hôn: …" / "Ly hôn: …" lines of the note, unless the note already has
// that line (a file this app exported). A family without both spouses has no
// marriage, so its notes, sources and divorce are dropped and counted in
// `ctx.stats.droppedFamilyNotes`.
export function readFamilies(
  records: ParseRecord[],
  idMap: Map<string, string>,
  ctx: PersonContext
): GedcomRelationship[] {
  const relationships: GedcomRelationship[] = []
  for (const record of records.filter((r) => r.type === 'FAM')) {
    let husb = null
    let wife = null
    const children: { uuid: string; xref: string }[] = []
    const noteReader = createNoteReader(ctx.noteTexts, ctx.stats)
    let inNote = false
    let divorced = false
    let divorceYear: number | null = null
    let event: { label: string; parts: string[] } | null = null
    const events: { label: string; parts: string[] }[] = []

    for (const line of record.lines) {
      const noteMatch = line.match(/^(1|2)\s+(NOTE|CONC|CONT)(?:\s(.*))?$/)
      if (noteMatch && noteMatch[1] === '1' && noteMatch[2] === 'NOTE') {
        noteReader.start(noteMatch[3] ?? '')
        inNote = true
        continue
      }
      if (noteMatch && noteMatch[1] === '2' && inNote) {
        noteReader.continue(noteMatch[2], noteMatch[3] ?? '')
        continue
      }
      if (line.startsWith('1 ')) {
        inNote = false
        const [, tag, value] = line.split(/\s+/)
        event =
          tag === 'MARR'
            ? { label: 'Kết hôn', parts: [] }
            : // Some programs write "DIV N" for a couple who did not divorce.
              tag === 'DIV' && value?.toUpperCase() !== 'N'
              ? { label: 'Ly hôn', parts: [] }
              : null
        if (event) {
          if (event.label === 'Ly hôn') divorced = true
          events.push(event)
          continue
        }
      }
      const detail = line.match(/^2\s+(DATE|PLAC)\s+(.+)$/)
      if (event && detail && detail[2].trim()) {
        const text = detail[2].trim()
        if (event.label === 'Ly hôn' && detail[1] === 'DATE') {
          const { year } = parseGedcomDate(text)
          if (year !== null && year >= 1 && year <= 9999) {
            divorceYear ??= year
            // The year has its own place; the note keeps only what adds to it.
            if (text === String(year)) continue
          }
        }
        event.parts.push(text)
        continue
      }

      const match = line.match(/^1\s+(HUSB|WIFE|CHIL)\s+@([^@]+)@/)
      if (match) {
        const tag = match[1]
        const refId = match[2]
        const uuid = idMap.get(refId)
        if (!uuid) continue

        if (tag === 'HUSB') husb = uuid
        else if (tag === 'WIFE') wife = uuid
        else if (tag === 'CHIL') children.push({ uuid, xref: refId })
      }
    }

    const baseNote = [
      ...noteReader.notes,
      ...sourceNotes(record.lines, ctx.sourTexts)
    ]
      .filter((n) => n.trim())
      .join('\n\n')
    const noteLines = new Set(baseNote.split('\n'))
    const eventLines = events
      .filter((e) => e.parts.length > 0)
      .map((e) => `${e.label}: ${e.parts.join(', ')}`)
      .filter((l, i, all) => !noteLines.has(l) && all.indexOf(l) === i)
    const note = [baseNote, eventLines.join('\n')].filter(Boolean).join('\n\n')
    if (husb && wife && husb !== wife) {
      relationships.push({
        type: 'marriage',
        person_a: husb,
        person_b: wife,
        ...(note ? { note } : {}),
        ...(divorced ? { divorced, divorce_year: divorceYear } : {})
      })
    } else if (note || divorced) {
      // No marriage to hold them: the import drops it and warns
      ctx.stats.droppedFamilyNotes++
    }

    // Link each child to the parents this family actually has
    for (const { uuid: childId, xref } of children) {
      const type = ctx.adoptedLinks.has(`${xref} ${record.id}`)
        ? 'adopted_child'
        : 'biological_child'
      for (const parent of [husb, wife]) {
        if (parent && parent !== childId) {
          relationships.push({ type, person_a: parent, person_b: childId })
        }
      }
    }
  }
  return relationships
}
