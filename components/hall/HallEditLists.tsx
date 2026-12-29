'use client'

import {
  ArrowDownIcon,
  ArrowUpIcon,
  PlusIcon,
  Trash2Icon,
  UserXIcon
} from '@homielab/vui-react/icons'
import type { ReactNode } from 'react'

import PersonSelector from '@/components/member/PersonSelector'
import type { Person } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import { HALL_LIMITS } from '@/utils/hall/parse'
import type {
  HallCeremony,
  HallInscription,
  HallMilestone,
  HallWorshipped
} from '@/utils/hall/types'

/** A text field with its label; `area` makes it a textarea. */
export function Field({
  label,
  value,
  onChange,
  hint,
  area,
  className,
  ...input
}: {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  area?: boolean
  className?: string
  maxLength?: number
  placeholder?: string
  inputMode?: 'numeric'
  required?: boolean
  lang?: string
}) {
  return (
    <label className={`vui-field ${className ?? ''}`}>
      <span className='vui-label'>{label}</span>
      {area ? (
        <textarea
          className='vui-input'
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          {...input}
        />
      ) : (
        <input
          className='vui-input'
          value={value}
          onChange={(e) => onChange(e.target.value)}
          {...input}
        />
      )}
      {hint && <span className='vui-hint'>{hint}</span>}
    </label>
  )
}

interface ListProps<T> {
  items: T[]
  onChange: (items: T[]) => void
  max: number
  /** One button per kind of row that can be added. */
  add: { label: string; make: () => T }[]
  children: (item: T, update: (patch: Partial<T>) => void) => ReactNode
}

/** Rows that can be added, removed and moved up or down. */
export function ListEditor<T>({
  items,
  onChange,
  max,
  add,
  children
}: ListProps<T>) {
  const { t } = useI18n()
  const move = (from: number, to: number) => {
    const next = [...items]
    next.splice(to, 0, ...next.splice(from, 1))
    onChange(next)
  }
  return (
    <div className='space-y-3'>
      {items.map((item, index) => (
        <div
          key={index}
          className='flex items-start gap-2 rounded-lg border border-line p-3 sm:p-4'>
          <div className='grid min-w-0 flex-1 gap-3 sm:grid-cols-2'>
            {children(item, (patch) =>
              onChange(
                items.map((row, i) =>
                  i === index ? { ...row, ...patch } : row
                )
              )
            )}
          </div>
          <div className='flex shrink-0 flex-col gap-1'>
            {(
              [
                [
                  'hallMoveUp',
                  ArrowUpIcon,
                  index === 0,
                  () => move(index, index - 1)
                ],
                [
                  'hallMoveDown',
                  ArrowDownIcon,
                  index === items.length - 1,
                  () => move(index, index + 1)
                ],
                [
                  'hallRemoveItem',
                  Trash2Icon,
                  false,
                  () => onChange(items.filter((_, i) => i !== index))
                ]
              ] as const
            ).map(([key, Icon, disabled, onClick]) => (
              <button
                key={key}
                type='button'
                className='vui-btn'
                data-variant='quiet'
                data-size='sm'
                data-icon
                disabled={disabled}
                aria-label={t(key, { index: index + 1 })}
                title={t(key, { index: index + 1 })}
                onClick={onClick}>
                <Icon className='size-4' aria-hidden='true' />
              </button>
            ))}
          </div>
        </div>
      ))}
      {items.length < max && (
        <div className='flex flex-wrap gap-2'>
          {add.map(({ label, make }) => (
            <button
              key={label}
              type='button'
              className='vui-btn'
              data-variant='secondary'
              data-size='sm'
              onClick={() => onChange([...items, make()])}>
              <PlusIcon className='size-4' aria-hidden='true' />
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** Picks a member of the tree, or none. */
export function PersonPick({
  persons,
  selectedId,
  onSelect
}: {
  persons: Person[]
  selectedId: string | null
  onSelect: (person: Person | null) => void
}) {
  const { t } = useI18n()
  return (
    <PersonSelector
      persons={persons}
      selectedId={selectedId}
      onSelect={(id) => onSelect(persons.find((p) => p.id === id) ?? null)}
      label={t('hallWorshippedPerson')}
      className='w-full'
      showAllOption
      allOptionLabel={t('hallNoProfile')}
      allOptionIcon={UserXIcon}
    />
  )
}

type Change<T> = (items: T[]) => void

export function WorshippedEditor({
  items,
  onChange,
  persons
}: {
  items: HallWorshipped[]
  onChange: Change<HallWorshipped>
  persons: Person[]
}) {
  const { t } = useI18n()
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={HALL_LIMITS.worshipped}
      add={[
        {
          label: t('hallAddWorshipped'),
          make: () => ({ personId: null, name: '', title: '' })
        }
      ]}>
      {(item, update) => (
        <>
          <div className='sm:col-span-2'>
            <PersonPick
              persons={persons}
              selectedId={item.personId}
              onSelect={(person) =>
                update({
                  personId: person?.id ?? null,
                  name: person?.full_name ?? item.name
                })
              }
            />
          </div>
          <Field
            label={t('hallWorshippedName')}
            value={item.name}
            maxLength={HALL_LIMITS.name}
            onChange={(name) => update({ name })}
          />
          <Field
            label={t('hallWorshippedTitle')}
            value={item.title}
            maxLength={HALL_LIMITS.short}
            placeholder={t('hallWorshippedTitlePlaceholder')}
            onChange={(title) => update({ title })}
          />
        </>
      )}
    </ListEditor>
  )
}

const setLine = (lines: string[], index: number, value: string) =>
  lines.map((line, i) => (i === index ? value : line))

export function InscriptionEditor({
  items,
  onChange
}: {
  items: HallInscription[]
  onChange: Change<HallInscription>
}) {
  const { t } = useI18n()
  const blank = (kind: HallInscription['kind']): HallInscription => ({
    kind,
    han: kind === 'couplet' ? ['', ''] : [''],
    reading: kind === 'couplet' ? ['', ''] : [''],
    meaning: '',
    place: ''
  })
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={HALL_LIMITS.inscriptions}
      add={[
        { label: t('hallAddBoard'), make: () => blank('board') },
        { label: t('hallAddCouplet'), make: () => blank('couplet') }
      ]}>
      {(item, update) => (
        <>
          <p className='text-sm font-semibold text-ink sm:col-span-2'>
            {t(item.kind === 'couplet' ? 'hallCouplet' : 'hallBoard')}
          </p>
          {item.reading.map((_, line) => {
            const suffix =
              item.kind === 'couplet'
                ? ` · ${t('hallLineNumber', { line: line + 1 })}`
                : ''
            return (
              <div key={line} className='contents'>
                <Field
                  label={t('hallReadingLine') + suffix}
                  value={item.reading[line] ?? ''}
                  maxLength={HALL_LIMITS.line}
                  onChange={(value) =>
                    update({ reading: setLine(item.reading, line, value) })
                  }
                />
                <Field
                  label={t('hallHanLine') + suffix}
                  value={item.han[line] ?? ''}
                  maxLength={HALL_LIMITS.hanLine}
                  lang='zh-Hant'
                  onChange={(value) =>
                    update({ han: setLine(item.han, line, value) })
                  }
                />
              </div>
            )
          })}
          <Field
            label={t('hallMeaning')}
            value={item.meaning}
            area
            maxLength={HALL_LIMITS.text}
            onChange={(meaning) => update({ meaning })}
          />
          <Field
            label={t('hallPlace')}
            value={item.place}
            maxLength={HALL_LIMITS.short}
            placeholder={t('hallPlacePlaceholder')}
            onChange={(place) => update({ place })}
          />
        </>
      )}
    </ListEditor>
  )
}

export function MilestoneEditor({
  items,
  onChange
}: {
  items: HallMilestone[]
  onChange: Change<HallMilestone>
}) {
  const { t } = useI18n()
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={HALL_LIMITS.milestones}
      add={[
        {
          label: t('hallAddMilestone'),
          make: () => ({ year: null, title: '', text: '' })
        }
      ]}>
      {(item, update) => (
        <>
          <Field
            label={t('hallMilestoneYear')}
            value={item.year === null ? '' : String(item.year)}
            inputMode='numeric'
            maxLength={4}
            onChange={(value) =>
              update({ year: toNumber(value) as number | null })
            }
          />
          <Field
            label={t('hallMilestoneTitle')}
            value={item.title}
            maxLength={HALL_LIMITS.name}
            onChange={(title) => update({ title })}
          />
          <Field
            className='sm:col-span-2'
            label={t('hallMilestoneText')}
            value={item.text}
            area
            maxLength={HALL_LIMITS.note}
            onChange={(text) => update({ text })}
          />
        </>
      )}
    </ListEditor>
  )
}

/**
 * Digits typed in a number box as a number; anything else is kept as typed
 * (the server refuses it with a message) and an empty box is null.
 */
export function toNumber(value: string): number | string | null {
  const text = value.trim()
  if (!text) return null
  return /^\d+$/.test(text) ? Number(text) : text
}

export function CeremonyEditor({
  items,
  onChange
}: {
  items: HallCeremony[]
  onChange: Change<HallCeremony>
}) {
  const { t } = useI18n()
  return (
    <ListEditor
      items={items}
      onChange={onChange}
      max={HALL_LIMITS.ceremonies}
      add={[
        {
          label: t('hallAddCeremony'),
          make: () => ({
            id: crypto.randomUUID(),
            name: '',
            calendar: 'lunar' as const,
            month: 1,
            day: 15,
            note: ''
          })
        }
      ]}>
      {(item, update) => (
        <>
          <Field
            label={t('hallCeremonyName')}
            value={item.name}
            maxLength={HALL_LIMITS.name}
            placeholder={t('hallCeremonyNamePlaceholder')}
            onChange={(name) => update({ name })}
          />
          <div className='grid grid-cols-[1fr_4.5rem_4.5rem] gap-2'>
            <label className='vui-field'>
              <span className='vui-label'>{t('hallCalendar')}</span>
              <span className='vui-select-wrap'>
                <select
                  className='vui-select'
                  value={item.calendar}
                  onChange={(e) =>
                    update({
                      calendar: e.target.value === 'solar' ? 'solar' : 'lunar'
                    })
                  }>
                  <option value='lunar'>{t('hallCalendarLunar')}</option>
                  <option value='solar'>{t('hallCalendarSolar')}</option>
                </select>
              </span>
            </label>
            <Field
              label={t('hallDay')}
              value={String(item.day ?? '')}
              inputMode='numeric'
              maxLength={2}
              onChange={(value) => update({ day: toNumber(value) as number })}
            />
            <Field
              label={t('hallMonth')}
              value={String(item.month ?? '')}
              inputMode='numeric'
              maxLength={2}
              onChange={(value) => update({ month: toNumber(value) as number })}
            />
          </div>
          <Field
            className='sm:col-span-2'
            label={t('hallNote')}
            value={item.note}
            area
            maxLength={HALL_LIMITS.note}
            onChange={(note) => update({ note })}
          />
        </>
      )}
    </ListEditor>
  )
}
