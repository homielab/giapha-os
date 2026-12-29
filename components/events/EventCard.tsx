'use client'

import { Card } from '@homielab/vui-react/card'
import {
  AlignLeftIcon,
  CakeIcon,
  ClockIcon,
  FlowerIcon,
  MapPinIcon,
  StarIcon
} from '@homielab/vui-react/icons'
import { Tag } from '@homielab/vui-react/tag'
import { cx } from '@homielab/vui-react/vui'
import { m } from 'framer-motion'

import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'
import { clickableProps } from '@/utils/a11y'
import {
  daysUntilLabel,
  eventTitle,
  formatEventDateLabel,
  getEventYearsInfo
} from '@/utils/eventCardLabels'
import { FamilyEvent } from '@/utils/eventHelpers'

type Tone = 'today' | 'past' | 'custom' | 'death'

// Custom events info, death anniversaries highlight (an occasion); today is
// the active item.
const CARD_TONE_CLASSES: Record<Tone, string> = {
  today: 'border-primary bg-primary-soft',
  past: 'border-line bg-fill',
  custom: 'border-line bg-raised hover:border-info',
  death: 'border-line bg-raised hover:border-highlight'
}

const ICON_TONE_CLASSES: Record<Tone, string> = {
  today: 'bg-primary-soft text-primary',
  past: 'bg-fill text-ink-muted',
  custom: 'bg-info-soft text-info',
  death: 'bg-highlight-soft text-highlight'
}

function getTone(event: FamilyEvent): Tone {
  if (event.daysUntil === 0) return 'today'
  if (event.daysUntil < 0) return 'past'
  return event.type === 'custom_event' ? 'custom' : 'death'
}

interface EventCardProps {
  event: FamilyEvent
  index: number
  /** Custom events open the edit form only for their creator or an admin. */
  canEdit?: boolean
  onEditCustomEvent: (e: FamilyEvent) => void
}

interface EventLookProps {
  event: FamilyEvent
  index: number
  onOpen: (() => void) | null
}

const twoDigits = (n: number) => n.toString().padStart(2, '0')

/** A birthday: one line, so the anniversaries around it stay in sight. */
function BirthdayRow({ event, index, onOpen }: EventLookProps) {
  const { t } = useI18n()
  const isToday = event.daysUntil === 0
  const isPast = event.daysUntil < 0
  // The month heading and the date already place it: on a phone the
  // countdown shows only within a week, so the name keeps the room.
  const isNear = Math.abs(event.daysUntil) <= 7
  const yearsInfo = getEventYearsInfo(event, true, t)
  const date = event.nextOccurrence

  return (
    <m.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      {...clickableProps(onOpen)}
      className={`group flex w-full items-center gap-2.5 rounded-md px-3.5 py-2 text-left transition ${onOpen ? 'cursor-pointer hover:bg-fill' : ''}`}>
      <span className='w-12 shrink-0 text-small text-ink-muted tabular-nums'>
        {t('shortDayMonth', {
          day: twoDigits(date.getDate()),
          month: twoDigits(date.getMonth() + 1)
        })}
      </span>
      <CakeIcon className='size-4 shrink-0 text-ink-muted' aria-hidden='true' />
      <p
        className={`min-w-0 flex-1 truncate text-sm ${isPast ? 'text-ink-muted' : 'text-ink'}`}>
        {eventTitle(event, t)}
        {yearsInfo && <span className='text-ink-muted'> · {yearsInfo}</span>}
      </p>
      {isToday ? (
        <Tag tone='primary' className='shrink-0 whitespace-nowrap'>
          {daysUntilLabel(0, t)}
        </Tag>
      ) : (
        <span
          className={`shrink-0 text-small whitespace-nowrap text-ink-muted ${isNear ? '' : 'max-sm:hidden'}`}>
          {daysUntilLabel(event.daysUntil, t)}
        </span>
      )}
    </m.div>
  )
}

/** A death anniversary or a family event: a card with its date and notes. */
function OccasionCard({ event, index, onOpen }: EventLookProps) {
  const { t } = useI18n()
  const isCustom = event.type === 'custom_event'
  const isToday = event.daysUntil === 0
  const isPast = event.daysUntil < 0
  const isSoon = event.daysUntil > 0 && event.daysUntil <= 7
  const tone = getTone(event)
  const Icon = isCustom ? StarIcon : FlowerIcon

  const yearsInfo = getEventYearsInfo(event, false, t)

  return (
    <m.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}>
      <Card
        role='none'
        {...clickableProps(onOpen)}
        className={cx(
          'group text-left transition *:flex-row *:items-start *:gap-3 *:p-3.5 sm:*:gap-4 sm:*:p-4',
          onOpen && 'cursor-pointer active:scale-[0.98]',
          CARD_TONE_CLASSES[tone]
        )}>
        <div
          className={`flex size-10 shrink-0 items-center justify-center rounded-md sm:size-11 ${ICON_TONE_CLASSES[tone]}`}>
          <Icon className='size-4.5 sm:size-5' aria-hidden='true' />
        </div>

        <div className='min-w-0 flex-1'>
          {/* Top row: name + badge */}
          <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
            <p
              className={`truncate text-sm font-semibold transition-colors ${
                isPast
                  ? 'text-ink-muted'
                  : `text-ink ${onOpen ? 'group-hover:text-primary' : ''}`
              }`}>
              {eventTitle(event, t)}
            </p>
            <Tag
              tone={isToday ? 'primary' : isSoon ? 'accent' : 'neutral'}
              className='shrink-0 gap-1 whitespace-nowrap'>
              {isToday ? (
                <span className='relative flex size-1.5'>
                  <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75' />
                  <span className='relative inline-flex size-1.5 rounded-full bg-primary' />
                </span>
              ) : (
                <ClockIcon className='size-2.5' aria-hidden='true' />
              )}
              {daysUntilLabel(event.daysUntil, t)}
            </Tag>
          </div>

          <div className='mt-1 flex flex-col gap-0.5'>
            <p className='text-sm leading-snug text-ink-muted'>
              <span className='font-medium'>
                {formatEventDateLabel(event, t)}
              </span>
              {yearsInfo && <span> · {yearsInfo}</span>}
            </p>

            {event.location && (
              <p className='flex items-center gap-1.5 text-sm leading-snug text-ink-muted'>
                <MapPinIcon className='size-3.5 shrink-0' aria-hidden='true' />
                <span className='truncate'>{event.location}</span>
              </p>
            )}
            {event.content && (
              <p className='mt-0.5 flex items-start gap-1.5 text-sm leading-snug text-ink-muted'>
                <AlignLeftIcon
                  className='mt-0.5 size-3.5 shrink-0'
                  aria-hidden='true'
                />
                <span className='line-clamp-2'>{event.content}</span>
              </p>
            )}
          </div>
        </div>
      </Card>
    </m.div>
  )
}

export default function EventCard({
  event,
  index,
  canEdit = true,
  onEditCustomEvent
}: EventCardProps) {
  const { setMemberModalId } = useMemberListView()
  const isCustom = event.type === 'custom_event'
  const isClickable = isCustom ? canEdit : Boolean(event.personId)

  const handleClick = () => {
    if (isCustom) {
      if (canEdit) onEditCustomEvent(event)
    } else if (event.personId) {
      setMemberModalId(event.personId)
    }
  }
  const onOpen = isClickable ? handleClick : null

  return event.type === 'birthday' ? (
    <BirthdayRow event={event} index={index} onOpen={onOpen} />
  ) : (
    <OccasionCard event={event} index={index} onOpen={onOpen} />
  )
}
