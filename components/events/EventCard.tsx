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

const CARD_TONE_CLASSES: Record<string, string> = {
  today: 'border-primary/30 bg-primary-soft',
  past: 'border-line bg-canvas/60',
  birthday: 'border-line bg-raised/80 hover:border-info/30',
  custom: 'border-line bg-raised/80 hover:border-highlight/30',
  death: 'border-line bg-raised/80 hover:border-danger/30'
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
  birthday: 'bg-info-soft text-info',
  custom: 'bg-highlight-soft text-highlight',
  death: 'bg-danger-soft text-danger'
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

function getDaysBadgeClasses(
  isToday: boolean,
  isPast: boolean,
  isSoon: boolean
) {
  if (isToday) return 'bg-primary-soft text-primary'
  if (isPast) return 'bg-line/80 text-ink-muted'
  if (isSoon) return 'bg-danger-soft text-danger'
  return 'bg-sunken text-ink-muted'
}

function EventIcon({
  isBirthday,
  isCustom
}: {
  isBirthday: boolean
  isCustom: boolean
}) {
  if (isBirthday) return <Cake className='size-4.5 sm:size-5' />
  if (isCustom) return <Star className='size-4.5 sm:size-5' />
  return <Flower className='size-4.5 sm:size-5' />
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
        className={`flex size-10 shrink-0 items-center justify-center rounded-lg sm:size-11 ${getIconTone(isToday, isPast, isBirthday, isCustom)}`}>
        <EventIcon isBirthday={isBirthday} isCustom={isCustom} />
      </div>

      {/* Info */}
      <div className='min-w-0 flex-1'>
        {/* Top row: name + badge */}
        <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
          <p
            className={`truncate text-sm font-medium transition-colors sm:text-sm ${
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
              <span className='shrink-0 rounded-md border border-info/30 bg-info-soft px-1.5 py-0.5 font-sans text-sm font-medium whitespace-nowrap text-info'>
                {t(getZodiacSign(event.originDay, event.originMonth)!)}
              </span>
            )}
          {/* Days badge — inline with name */}
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-sm leading-tight font-medium whitespace-nowrap ${getDaysBadgeClasses(isToday, isPast, isSoon)}`}>
            {isToday && (
              <span className='relative flex size-1.5'>
                <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75' />
                <span className='relative inline-flex size-1.5 rounded-full bg-primary' />
              </span>
            )}
            {!isToday && <Clock className='size-2.5' />}
            {daysUntilLabel(event.daysUntil, t)}
          </span>
        </div>

        {/* Details */}
        <div className='mt-1 flex flex-col gap-0.5'>
          <p className='flex items-center gap-1.5 text-sm leading-snug text-ink-muted sm:text-sm'>
            <CalendarDays className='size-3.5 shrink-0' />
            <span className='font-medium text-ink-muted'>{dateLabel}</span>
            {yearsInfo && <span className='text-ink-muted'>· {yearsInfo}</span>}
          </p>

          {event.location && (
            <p className='flex items-center gap-1.5 text-sm leading-snug text-ink-muted sm:text-sm'>
              <MapPin className='size-3.5 shrink-0' />
              <span className='truncate'>{event.location}</span>
            </p>
          )}
          {event.content && (
            <p className='mt-0.5 flex items-start gap-1.5 text-sm leading-snug text-ink-muted sm:text-sm'>
              <AlignLeft className='mt-0.5 size-3.5 shrink-0' />
              <span className='line-clamp-2'>{event.content}</span>
            </p>
          )}
        </div>
      </div>
    </m.div>
  )
}
