'use client'

import { CakeIcon, FlowerIcon, StarIcon } from '@homielab/vui-react/icons'
import { Tag } from '@homielab/vui-react/tag'
import { cx } from '@homielab/vui-react/vui'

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

/** Further away than this, the month heading says enough. */
const COUNTDOWN_DAYS = 30

const EVENT_ICONS = {
  birthday: { Icon: CakeIcon, tone: 'text-ink-muted' },
  death_anniversary: { Icon: FlowerIcon, tone: 'text-highlight' },
  custom_event: { Icon: StarIcon, tone: 'text-info' }
} as const

interface EventCardProps {
  event: FamilyEvent
  /** Custom events open the edit form only for their creator or an admin. */
  canEdit?: boolean
  onEditCustomEvent: (e: FamilyEvent) => void
}

const twoDigits = (n: number) => n.toString().padStart(2, '0')

/**
 * One event of a month's card. Every kind shares the same columns (date, icon,
 * text). A birthday is one line; a death anniversary or a family event stands
 * out with a bold title and its full date, place and notes below.
 */
export default function EventCard({
  event,
  canEdit = true,
  onEditCustomEvent
}: EventCardProps) {
  const { t } = useI18n()
  const { setMemberModalId } = useMemberListView()
  const isBirthday = event.type === 'birthday'
  const isCustom = event.type === 'custom_event'
  const isClickable = isCustom ? canEdit : Boolean(event.personId)

  const handleClick = () => {
    if (isCustom) {
      if (canEdit) onEditCustomEvent(event)
    } else if (event.personId) {
      setMemberModalId(event.personId)
    }
  }

  const { daysUntil, nextOccurrence: date } = event
  const isToday = daysUntil === 0
  const isPast = daysUntil < 0
  const isSoon = daysUntil > 0 && daysUntil <= 7
  const yearsInfo = getEventYearsInfo(event, isBirthday, t)
  const { Icon, tone } = EVENT_ICONS[event.type]
  const details = isBirthday
    ? [t('eventBirthday'), yearsInfo]
    : [formatEventDateLabel(event, t), yearsInfo, event.location]

  return (
    <div
      {...clickableProps(isClickable ? handleClick : null)}
      className={cx(
        'flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors',
        isToday && 'bg-primary-soft',
        isClickable && 'cursor-pointer',
        isClickable && !isToday && 'hover:bg-fill'
      )}>
      <span className='w-12 shrink-0 text-sm text-ink-muted tabular-nums'>
        {t('shortDayMonth', {
          day: twoDigits(date.getDate()),
          month: twoDigits(date.getMonth() + 1)
        })}
      </span>
      <Icon className={cx('mt-1 size-4 shrink-0', tone)} aria-hidden='true' />
      <div
        className={cx(
          'min-w-0 flex-1',
          isBirthday && 'sm:flex sm:items-baseline sm:justify-between sm:gap-4'
        )}>
        <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
          <p
            className={cx(
              'min-w-0 text-sm wrap-break-word',
              !isBirthday && 'font-semibold',
              isPast ? 'text-ink-muted' : 'text-ink'
            )}>
            {isBirthday ? event.personName : eventTitle(event, t)}
          </p>
          {Math.abs(daysUntil) <= COUNTDOWN_DAYS && (
            <Tag
              tone={isToday ? 'primary' : isSoon ? 'accent' : 'neutral'}
              className='shrink-0 whitespace-nowrap'>
              {daysUntilLabel(daysUntil, t)}
            </Tag>
          )}
        </div>
        <p
          className={cx(
            'text-small text-ink-muted',
            isBirthday && 'sm:shrink-0'
          )}>
          {details.filter(Boolean).join(' · ')}
        </p>
        {!isBirthday && event.content && (
          <p className='mt-1 line-clamp-2 text-small text-ink-muted'>
            {event.content}
          </p>
        )}
      </div>
    </div>
  )
}
