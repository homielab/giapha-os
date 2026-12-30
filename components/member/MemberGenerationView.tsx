'use client'

import { Card } from '@homielab/vui-react/card'
import { Seal } from '@homielab/vui-react/seal'

import PersonCard from '@/components/member/PersonCard'
import {
  divorcedInGroup,
  FamilySortedPerson,
  groupIntoCoupleGroups
} from '@/core/members/memberSorting'
import { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'

interface MemberGenerationViewProps {
  sortedPersons: FamilySortedPerson[]
  generationSort: 'generation_asc' | 'generation_desc'
  parentsOf: Map<string, string[]>
  spousesOf: Map<string, string[]>
  /** Each person's former spouses; they stay in `spousesOf`. */
  divorcedFrom: Map<string, string[]>
  personMap: Map<string, Person>
  /** People of each generation (0 = unknown) in the whole list, shown or not. */
  generationCounts: Map<number, number>
}

export default function MemberGenerationView({
  sortedPersons,
  generationSort,
  parentsOf,
  spousesOf,
  divorcedFrom,
  personMap,
  generationCounts
}: MemberGenerationViewProps) {
  const { t } = useI18n()

  return (
    <div className='space-y-6'>
      {Object.entries(
        sortedPersons.reduce(
          (acc, person) => {
            const gen = person.generation || 0
            if (!acc[gen]) acc[gen] = []
            acc[gen].push(person)
            return acc
          },
          {} as Record<number, FamilySortedPerson[]>
        )
      )
        .sort(([genA], [genB]) => {
          if (generationSort === 'generation_desc') {
            return Number(genB) - Number(genA)
          }
          return Number(genA) - Number(genB)
        })
        .map(([gen, persons]) => {
          const familiesMap = new Map<string, typeof persons>()
          persons.forEach((p) => {
            const fid = p._familyId || 'unknown'
            if (!familiesMap.has(fid)) familiesMap.set(fid, [])
            familiesMap.get(fid)!.push(p)
          })

          return (
            <section key={gen}>
              {/* Stays under the 64 px page header while its generation scrolls by. */}
              <h2 className='sticky top-16 z-10 -mx-4 flex items-center gap-2.5 bg-canvas px-4 py-2 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8'>
                {gen !== '0' && (
                  <Seal size='sm' decorative>
                    {gen}
                  </Seal>
                )}
                <span className='font-display text-title font-semibold text-ink'>
                  {gen === '0'
                    ? t('unknownGeneration')
                    : t('generationOf', { generation: gen })}
                </span>
                <span className='font-sans text-sm font-normal text-ink-muted'>
                  {t('peopleCount', {
                    count: generationCounts.get(Number(gen)) ?? persons.length
                  })}
                </span>
              </h2>
              <div className='mt-1 flex flex-col gap-5'>
                {Array.from(familiesMap.values()).map((famPersons, idx) => (
                  // Off-screen families skip rendering. The padding keeps the
                  // cards' shadow inside the paint-contained box.
                  <div
                    key={idx}
                    className='-m-1 p-1 [contain-intrinsic-size:auto_160px] [content-visibility:auto]'>
                    <FamilyLabel
                      famPersons={famPersons}
                      familyIndex={idx}
                      familyCount={familiesMap.size}
                      parentsOf={parentsOf}
                      personMap={personMap}
                    />
                    <div className='grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3'>
                      {groupIntoCoupleGroups(famPersons, spousesOf).map(
                        (group) => (
                          <PersonGroupCard
                            key={group[0].id}
                            group={group}
                            divorced={divorcedInGroup(group, divorcedFrom)}
                          />
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )
        })}
    </div>
  )
}

/**
 * One card for a person and their spouses. The card's own colour shows through
 * the 1 px gaps as the line between them; the last row's people grow to fill it.
 */
function PersonGroupCard({
  group,
  divorced
}: {
  group: Person[]
  divorced: Set<string>
}) {
  const span =
    group.length === 1
      ? ''
      : group.length === 2
        ? 'md:col-span-2'
        : 'md:col-span-2 lg:col-span-3'
  return (
    <Card
      role='none'
      className={`overflow-hidden *:h-full *:gap-px *:bg-line *:p-0 md:*:flex-row md:*:flex-wrap ${span}`}>
      {group.map((person) => (
        <div
          key={person.id}
          className='min-w-0 bg-raised md:flex-1 md:basis-56'>
          <PersonCard person={person} isDivorced={divorced.has(person.id)} />
        </div>
      ))}
    </Card>
  )
}

function FamilyLabel({
  famPersons,
  familyIndex,
  familyCount,
  parentsOf,
  personMap
}: {
  famPersons: Person[]
  familyIndex: number
  familyCount: number
  parentsOf: Map<string, string[]>
  personMap: Map<string, Person>
}) {
  const { t } = useI18n()
  const firstBloodline = famPersons.find((p) => !p.is_in_law) || famPersons[0]
  const parentIds = parentsOf.get(firstBloodline.id) || []
  const parents = parentIds
    .map((id) => personMap.get(id))
    .filter(Boolean) as Person[]
  const parentNames = parents
    .map((p) => p.full_name.trim().split(' ').splice(-2).join(' '))
    .join(' & ')

  const label = parentNames
    ? t('childOf', { parents: parentNames })
    : familyCount > 1
      ? t('familyNumber', { number: familyIndex + 1 })
      : null

  if (!label) return null

  return <h3 className='mb-1.5 text-sm font-medium text-ink-muted'>{label}</h3>
}
