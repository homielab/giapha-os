'use client'

import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { FlameIcon } from '@homielab/vui-react/icons'
import { Tag } from '@homielab/vui-react/tag'
import Link from 'next/link'
import { useMemo, useState } from 'react'

import HallOfferDialog from '@/components/hall/HallOfferDialog'
import HallScene, {
  type HallSpot,
  type SceneTablet
} from '@/components/hall/HallScene'
import { useBurnProgress } from '@/hooks/useBurnProgress'
import { useI18n } from '@/lib/i18n/useI18n'
import { burningOffering, burnProgress } from '@/utils/hall/incense'
import { incenseSticks } from '@/utils/hall/scene'
import type { HallInscription, IncenseOffering } from '@/utils/hall/types'
import { memberHref } from '@/utils/memberLinks'

/** A tablet of the scene with what its panel says. */
export interface HallTablet extends SceneTablet {
  title: string
  /** Years and generation, already worded. */
  details: string
  /** "Giỗ 16/07 ÂL", or null when the date is not known. */
  anniversary: string | null
  /** Set when the member still has a profile in the tree. */
  personId: string | null
}

interface Props {
  hallId: string
  hallName: string
  incenseEnabled: boolean
  board?: HallInscription
  couplet?: HallInscription
  tablets: HallTablet[]
  tet: boolean
  feast: boolean
  /** Offerings since the start of today (Vietnam) or still burning. */
  offerings: IncenseOffering[]
  /** Names of today's offerers, each once, in the order they came. */
  todayNames: string[]
  currentUserId: string | null
  defaultName: string
  forPersonId: string | null
  /** When the offerings were read. */
  serverNow: number
}

/**
 * The hall scene with what happens around it: the panel of the thing that
 * was touched, who offered incense today, and offering incense.
 */
export default function HallExperience({
  hallId,
  hallName,
  incenseEnabled,
  board,
  couplet,
  tablets,
  tet,
  feast,
  offerings,
  todayNames,
  currentUserId,
  defaultName,
  forPersonId,
  serverNow
}: Props) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<HallSpot | null>(null)
  const [isOffering, setIsOffering] = useState(false)
  /** The offering made on this page: its caption, and the bowl before the reload brings it. */
  const [mine, setMine] = useState<IncenseOffering | null>(null)

  const all = useMemo(
    () =>
      mine && !offerings.some((o) => o.id === mine.id)
        ? [mine, ...offerings]
        : offerings,
    [mine, offerings]
  )
  // The stick that will burn longest decides what the bowl shows.
  const burning = burningOffering(all, serverNow)
  const progress = useBurnProgress(burning?.litAt ?? null, serverNow)
  const isBurning = incenseEnabled && burning !== null && progress < 1
  const sticks = useMemo(
    () => (isBurning ? incenseSticks(progress) : null),
    [isBurning, progress]
  )
  const myIncense =
    isBurning &&
    all.some(
      (o) => o.userId === currentUserId && burnProgress(o.litAt, serverNow) < 1
    )

  const names =
    mine && !todayNames.includes(mine.offeredBy)
      ? [...todayNames, mine.offeredBy]
      : todayNames

  const tabletIndex = selected?.startsWith('tablet:')
    ? Number(selected.slice(7))
    : -1
  const tablet = tablets[tabletIndex]

  return (
    <section aria-label={t('hallSceneLabel', { name: hallName })}>
      <div className='relative'>
        <HallScene
          label={t('hallSceneLabel', { name: hallName })}
          board={board}
          couplet={couplet}
          tablets={tablets}
          tet={tet}
          feast={feast}
          sticks={sticks}
          selected={selected}
          onSelect={setSelected}
        />
        {/* Over the mat: the caption of a fresh offering, and the way to offer */}
        <div className='pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 px-4 pb-4 sm:pb-5'>
          {mine && isBurning && (
            <p
              key={mine.id}
              className='hall-caption text-center font-display text-lg font-semibold text-snow sm:text-xl'>
              {t('hallOfferCaption', { name: mine.offeredBy })}
            </p>
          )}
          {incenseEnabled &&
            (myIncense ? (
              <p className='hall-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium text-snow'>
                <FlameIcon className='size-4' aria-hidden='true' />
                {t('hallYourIncense')}
              </p>
            ) : (
              <Button
                icon={<FlameIcon className='block size-4' />}
                className='hall-offer pointer-events-auto'
                onClick={() => setIsOffering(true)}>
                {t('hallOffer')}
              </Button>
            ))}
        </div>
      </div>

      {incenseEnabled && (
        <p className='mt-3 text-sm text-ink-muted' role='status'>
          {names.length > 0
            ? t('hallOfferedToday', {
                count: names.length,
                names: names.join(', ')
              })
            : t('hallNoOfferingToday')}
        </p>
      )}

      <Card role='none' className='mt-3 min-h-20 text-sm *:block *:px-5 *:py-4'>
        <div aria-live='polite'>
          {selected === 'board' && board ? (
            <Inscription
              heading={t('hallBoard')}
              inscription={board}
              lines={1}
            />
          ) : selected === 'couplet' && couplet ? (
            <Inscription
              heading={t('hallCouplet')}
              inscription={couplet}
              lines={2}
            />
          ) : selected === 'bowl' ? (
            <>
              <h3 className='text-base font-semibold text-ink'>
                {t('hallHotBowl')}
              </h3>
              <p className='text-ink-muted'>
                {incenseEnabled ? t('hallBowlText') : t('hallBowlOff')}
              </p>
            </>
          ) : tablet ? (
            <>
              <h3 className='flex flex-wrap items-center gap-2 text-base font-semibold text-ink'>
                {tablet.name}
                {tablet.anniversary && (
                  <Tag tone='highlight'>{tablet.anniversary}</Tag>
                )}
              </h3>
              <p className='text-ink-muted'>
                {[tablet.title, tablet.details].filter(Boolean).join(' · ')}
              </p>
              {tablet.personId && (
                <Link
                  href={memberHref(tablet.personId)}
                  className='mt-1 inline-block font-medium text-primary underline underline-offset-2'>
                  {t('hallViewProfile')}
                </Link>
              )}
            </>
          ) : (
            <>
              <h3 className='text-base font-semibold text-ink'>
                {t('hallSceneHintTitle')}
              </h3>
              <p className='text-ink-muted'>{t('hallSceneHintText')}</p>
            </>
          )}
        </div>
      </Card>

      {isOffering && (
        <HallOfferDialog
          hallId={hallId}
          defaultName={defaultName}
          forPersonId={forPersonId}
          onClose={() => setIsOffering(false)}
          onOffered={(offering) => {
            setMine(offering)
            setIsOffering(false)
          }}
        />
      )}
    </section>
  )
}

function Inscription({
  heading,
  inscription,
  lines
}: {
  heading: string
  inscription: HallInscription
  lines: 1 | 2
}) {
  const shown = Array.from({ length: lines }, (_, i) => i)
  const hasHan = inscription.han.some(Boolean)
  return (
    <>
      <h3 className='flex flex-wrap items-center gap-2 text-base font-semibold text-ink'>
        {heading}
        {inscription.place && <Tag>{inscription.place}</Tag>}
      </h3>
      {hasHan && (
        <p className='hall-han text-lg text-ink' lang='zh-Hant'>
          {shown.map((i) => (
            <span key={i} className='block'>
              {inscription.han[i]}
            </span>
          ))}
        </p>
      )}
      <p className='font-display text-lg font-semibold text-ink'>
        {shown.map((i) => (
          <span key={i} className='block'>
            {inscription.reading[i]}
          </span>
        ))}
      </p>
      {inscription.meaning && (
        <p className='whitespace-pre-line text-ink-muted'>
          {inscription.meaning}
        </p>
      )}
    </>
  )
}
