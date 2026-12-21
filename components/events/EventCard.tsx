'use client'

import { m } from 'framer-motion'
import {
  AlignLeft,
  Cake,
  CalendarDays,
  Clock,
  Flower,
  MapPin,
  Star
} from 'lucide-react'

import { useMemberListView } from '@/context/useMemberListView'
import { useI18n } from '@/lib/i18n/useI18n'
import { clickableProps } from '@/utils/a11y'
import { getZodiacSign } from '@/utils/dateHelpers'
import {
  daysUntilLabel,
  eventTitle,
  formatEventDateLabel,
  getEventYearsInfo
} from '@/utils/eventCardLabels'
import { FamilyEvent } from '@/utils/eventHelpers'

// Birthdays success, custom events info, death anniversaries highlight (an
// occasion); today is the active item. Each card also has its own icon.
const CARD_TONE_CLASSES: Record<string, string> = {
  today: 'border-primary bg-primary-soft',
  past: 'border-line bg-sunken',
  birthday: 'border-line bg-raised hover:border-success',
  custom: 'border-line bg-raised hover:border-info',
  death: 'border-line bg-raised hover:border-highlight'
}

function getCardTone(
  isToday: boolean,
  isPast: boolean,
  isBirthday: boolean,
  isCustom: boolean
) {
  if (isToday) return CARD_TONE_CLASSES.today
  if (isPast) return CARD_TONE_CLASSES.past
  if (isBirthday) return CARD_TONE_CLASSES.birthday
  if (isCustom) return CARD_TONE_CLASSES.custom
  return CARD_TONE_CLASSES.death
}

const ICON_TONE_CLASSES: Record<string, string> = {
  today: 'bg-primary-soft text-primary',
  past: 'bg-sunken text-ink-muted',
  birthday: 'bg-success-soft text-success',
  custom: 'bg-info-soft text-info',
  death: 'bg-highlight-soft text-highlight'
}

function getIconTone(
  isToday: boolean,
  isPast: boolean,
  isBirthday: boolean,
  isCustom: boolean
) {
  if (isToday) return ICON_TONE_CLASSES.today
  if (isPast) return ICON_TONE_CLASSES.past
  if (isBirthday) return ICON_TONE_CLASSES.birthday
  if (isCustom) return ICON_TONE_CLASSES.custom
  return ICON_TONE_CLASSES.death
}

/** data-tone of the days badge (a vui-tag); neutral when undefined. */
function getDaysBadgeTone(isToday: boolean, isPast: boolean, isSoon: boolean) {
  if (isToday) return 'primary'
  if (isPast) return undefined
  if (isSoon) return 'accent'
  return undefined
}

function EventIcon({
  isBirthday,
  isCustom
}: {
  isBirthday: boolean
  isCustom: boolean
}) {
  if (isBirthday)
    return <Cake className='size-4.5 sm:size-5' aria-hidden='true' />
  if (isCustom)
    return <Star className='size-4.5 sm:size-5' aria-hidden='true' />
  return <Flower className='size-4.5 sm:size-5' aria-hidden='true' />
}

export default function EventCard({
  event,
  index,
  canEdit = true,
  onEditCustomEvent
}: {
  event: FamilyEvent
  index: number
  /** Custom events open the edit form only for their creator or an admin. */
  canEdit?: boolean
  onEditCustomEvent: (e: FamilyEvent) => void
}) {
  const { t } = useI18n()
  const isBirthday = event.type === 'birthday'
  const isCustom = event.type === 'custom_event'
  const isToday = event.daysUntil === 0
  const isPast = event.daysUntil < 0
  const isSoon = event.daysUntil > 0 && event.daysUntil <= 7

  const { setMemberModalId } = useMemberListView()

  const isClickable = isCustom ? canEdit : Boolean(event.personId)

  const handleClick = () => {
    if (isCustom) {
      if (canEdit) onEditCustomEvent(event)
    } else if (event.personId) {
      setMemberModalId(event.personId)
    }
  }

  const yearsInfo = getEventYearsInfo(event, isBirthday, t)
  const dateLabel = formatEventDateLabel(event, t)

  return (
    <m.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.04 }}
      {...clickableProps(isClickable ? handleClick : null)}
      className={`group flex w-full ${isClickable ? 'cursor-pointer active:scale-[0.98]' : ''} items-start gap-3 rounded-lg border p-3.5 text-left transition sm:gap-4 sm:p-4 ${getCardTone(isToday, isPast, isBirthday, isCustom)}`}>
      {/* Icon */}
      <div
        className={`flex size-10 shrink-0 items-center justify-center rounded-md sm:size-11 ${getIconTone(isToday, isPast, isBirthday, isCustom)}`}>
        <EventIcon isBirthday={isBirthday} isCustom={isCustom} />
      </div>

      {/* Info */}
      <div className='min-w-0 flex-1'>
        {/* Top row: name + badge */}
        <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
          <p
            className={`truncate text-sm font-medium transition-colors ${
              isPast
                ? 'text-ink-muted'
                : `text-ink ${isClickable ? 'group-hover:text-primary' : ''}`
            }`}>
            {eventTitle(event, t)}
          </p>
          {isBirthday &&
            event.originDay &&
            event.originMonth &&
            getZodiacSign(event.originDay, event.originMonth) && (
              <span className='vui-tag shrink-0 whitespace-nowrap'>
                {t(getZodiacSign(event.originDay, event.originMonth)!)}
              </span>
            )}
          {/* Days badge — inline with name */}
          <span
            className='vui-tag shrink-0 gap-1 whitespace-nowrap'
            data-tone={getDaysBadgeTone(isToday, isPast, isSoon)}>
            {isToday && (
              <span className='relative flex size-1.5'>
                <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75' />
                <span className='relative inline-flex size-1.5 rounded-full bg-primary' />
              </span>
            )}
            {!isToday && <Clock className='size-2.5' aria-hidden='true' />}
            {daysUntilLabel(event.daysUntil, t)}
          </span>
        </div>

        {/* Details */}
        <div className='mt-1 flex flex-col gap-0.5'>
          <p className='flex items-center gap-1.5 text-sm leading-snug text-ink-muted'>
            <CalendarDays className='size-3.5 shrink-0' aria-hidden='true' />
            <span className='font-medium text-ink-muted'>{dateLabel}</span>
            {yearsInfo && <span className='text-ink-muted'>· {yearsInfo}</span>}
          </p>

          {event.location && (
            <p className='flex items-center gap-1.5 text-sm leading-snug text-ink-muted'>
              <MapPin className='size-3.5 shrink-0' aria-hidden='true' />
              <span className='truncate'>{event.location}</span>
            </p>
          )}
          {event.content && (
            <p className='mt-0.5 flex items-start gap-1.5 text-sm leading-snug text-ink-muted'>
              <AlignLeft
                className='mt-0.5 size-3.5 shrink-0'
                aria-hidden='true'
              />
              <span className='line-clamp-2'>{event.content}</span>
            </p>
          )}
        </div>
      </div>
    </m.div>
  )
}
