'use client'

import { useRef, type KeyboardEvent, type PointerEvent } from 'react'

import {
  HallFrontAltar,
  HallIncenseBowl
} from '@/components/hall/HallSceneAltar'
import { HallSceneDefs } from '@/components/hall/HallSceneDefs'
import { HallSceneLight } from '@/components/hall/HallSceneLight'
import { HallCenser, HallSideProps } from '@/components/hall/HallSceneProps'
import {
  HallSceneColumns,
  HallSceneRoom
} from '@/components/hall/HallSceneRoom'
import {
  HallInnerAltar,
  HallShrine,
  HallShrineCurtain
} from '@/components/hall/HallSceneShrine'
import { useIncenseSmoke } from '@/hooks/useIncenseSmoke'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  boardText,
  coupletText,
  tabletSlots,
  tabletText,
  type BoardText,
  type IncenseStick,
  type TabletSlot
} from '@/utils/hall/scene'
import type { HallInscription } from '@/utils/hall/types'

/** What can be chosen in the scene: `tablet:<index>` for a tablet. */
export type HallSpot = 'board' | 'couplet' | 'bowl' | `tablet:${number}`

export interface SceneTablet {
  name: string
  /** The death anniversary is today: the tablet glows. */
  today: boolean
}

interface Props {
  label: string
  board?: HallInscription
  couplet?: HallInscription
  /** At most MAX_TABLETS, in the order they stand (see `tabletSlots`). */
  tablets: SceneTablet[]
  tet: boolean
  feast: boolean
  /** The sticks while incense burns, null otherwise. */
  sticks: IncenseStick[] | null
  selected: HallSpot | null
  onSelect: (spot: HallSpot) => void
}

const BOARD_Y = 112
const COUPLET_TOP = 150
const COUPLET_HEIGHT = 338
/** Line 1 hangs on the right column, line 2 on the left, seen from the door. */
const COUPLET_XS = [750, 250] as const
const TABLET_BASE = 404

/** A small ring that breathes on something that can be touched. */
function Hint({ x, y }: { x: number; y: number }) {
  return (
    <circle
      aria-hidden='true'
      className='hall-hint'
      cx={x}
      cy={y}
      r='5'
      pointerEvents='none'
    />
  )
}

function Couplet({ x, text }: { x: number; text: BoardText }) {
  const half = text.han ? 21 : 32
  const top =
    COUPLET_TOP +
    (COUPLET_HEIGHT - text.glyphs.length * text.step) / 2 +
    text.step * 0.5 +
    text.fontSize * 0.36
  const bottom = COUPLET_TOP + COUPLET_HEIGHT
  return (
    <>
      {/* Lotus caps above and below the board */}
      <g fill='url(#hs-gold)'>
        <path
          d={`M${x - half + 3} ${COUPLET_TOP + 1}q${half - 3}-17 ${2 * half - 6} 0Z`}
        />
        <path
          d={`M${x - half + 3} ${bottom - 1}q${half - 3} 17 ${2 * half - 6} 0Z`}
        />
      </g>
      <rect
        x={x - half}
        y={COUPLET_TOP}
        width={half * 2}
        height={COUPLET_HEIGHT}
        rx='5'
        fill='url(#hs-board)'
        stroke='url(#hs-gold)'
        strokeWidth='3'
      />
      <rect
        className='hall-ring'
        x={x - half + 5}
        y={COUPLET_TOP + 6}
        width={half * 2 - 10}
        height={COUPLET_HEIGHT - 12}
        rx='2'
        fill='none'
        stroke='#d1a550'
        strokeOpacity='.55'
      />
      <path
        d={`M${x - half + 4} ${COUPLET_TOP + 14}V${bottom - 14}`}
        stroke='#fff'
        strokeWidth='2'
        opacity='.12'
      />
      <g
        aria-hidden='true'
        className={text.han ? 'hall-han' : 'font-display'}
        fontSize={text.fontSize}
        fontWeight='700'
        fill='url(#hs-gold)'
        filter='url(#hs-gilt)'
        textAnchor='middle'>
        {text.glyphs.map((glyph, i) => (
          <text key={i} x={x} y={top + i * text.step}>
            {glyph}
          </text>
        ))}
      </g>
    </>
  )
}

function Tablet({ slot, tablet }: { slot: TabletSlot; tablet: SceneTablet }) {
  const { x, width: w, height: h } = slot
  const top = TABLET_BASE - h
  const text = tabletText(tablet.name, slot)
  return (
    <>
      {tablet.today && (
        <circle
          className='hall-flick'
          cx={x}
          cy={top + h / 2}
          r={h * 0.85}
          fill='url(#hs-halo)'
          opacity='.8'
          style={{ mixBlendMode: 'screen' }}
        />
      )}
      <g filter='url(#hs-shadow-sm)'>
        {/* Stepped base */}
        <path
          d={`M${x - w / 2 - 11} ${TABLET_BASE}h${w + 22}l-4-7h${-(w + 14)}Z`}
          fill='url(#hs-gold-h)'
        />
        <path
          d={`M${x - w / 2 - 6} ${TABLET_BASE - 7}h${w + 12}l-4-7h${-(w + 4)}Z`}
          fill='url(#hs-gold)'
        />
        {/* Frame with a cloud crest */}
        <path
          d={`M${x - w / 2} ${TABLET_BASE - 14}V${top + 26}Q${x - w / 2 - 4} ${top + 12} ${x - w / 4} ${top + 8}Q${x - w / 8} ${top - 6} ${x} ${top - 8}Q${x + w / 8} ${top - 6} ${x + w / 4} ${top + 8}Q${x + w / 2 + 4} ${top + 12} ${x + w / 2} ${top + 26}V${TABLET_BASE - 14}Z`}
          fill='url(#hs-gold)'
        />
        <path
          className='hall-ring'
          d={`M${x - w / 2 + 6} ${TABLET_BASE - 19}V${top + 28}Q${x - w / 2 + 6} ${top + 16} ${x} ${top + 12}Q${x + w / 2 - 6} ${top + 16} ${x + w / 2 - 6} ${top + 28}V${TABLET_BASE - 19}Z`}
          fill={tablet.today ? '#a8231a' : '#6e150e'}
        />
        <circle cx={x} cy={top + 2} r={w / 14} fill='#c2412c' />
      </g>
      <g
        aria-hidden='true'
        className='font-display'
        fontSize={text.fontSize}
        fontWeight='700'
        fill='#f9e7b0'
        filter='url(#hs-gilt)'
        textAnchor='middle'>
        {text.lines.map((line, k) => (
          <text key={k} x={x} y={top + 26 + (k + 1) * text.step}>
            {line}
          </text>
        ))}
      </g>
    </>
  )
}

/**
 * The middle bay of the hall as a picture: the board, the couplet, the
 * tablets and the incense bowl are buttons, the rest is scenery. The texts
 * come from the family's own data. On a phone the picture is cropped to the
 * altar.
 */
export default function HallScene({
  label,
  board,
  couplet,
  tablets,
  tet,
  feast,
  sticks,
  selected,
  onSelect
}: Props) {
  const { t } = useI18n()
  const sceneRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useIncenseSmoke(
    sceneRef,
    canvasRef,
    sticks ? sticks.map((stick) => stick.tip) : null
  )

  const spot = (id: HallSpot, name: string) => ({
    className: 'hall-spot',
    role: 'button',
    tabIndex: 0,
    'aria-label': name,
    'aria-pressed': selected === id,
    onClick: () => onSelect(id),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      onSelect(id)
    }
  })

  // The room shifts a little against the altar as the pointer moves, like
  // looking around: the far layers follow CSS variables set here.
  const frame = useRef(0)
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || frame.current) return
    const { clientX, clientY, currentTarget } = event
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      const box = currentTarget.getBoundingClientRect()
      const x = ((clientX - box.left) / box.width) * 2 - 1
      const y = ((clientY - box.top) / box.height) * 2 - 1
      currentTarget.style.setProperty('--hall-x', x.toFixed(3))
      currentTarget.style.setProperty('--hall-y', y.toFixed(3))
    })
  }
  const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty('--hall-x', '0')
    event.currentTarget.style.setProperty('--hall-y', '0')
  }

  const boardLine = boardText(board)
  const coupletLines = [coupletText(couplet, 0), coupletText(couplet, 1)]
  const slots = tabletSlots(tablets.length)

  return (
    <div
      ref={sceneRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className='hall-scene relative aspect-[3/4] overflow-hidden rounded-lg bg-scrim sm:aspect-[1000/760] print:hidden'>
      <svg
        viewBox='0 0 1000 760'
        preserveAspectRatio='xMidYMid slice'
        role='group'
        aria-label={label}
        className='block size-full'>
        <HallSceneDefs />
        <g className='hall-layer hall-far'>
          <HallSceneRoom />
        </g>
        <g className='hall-layer hall-mid'>
          <HallShrine />

          {slots.map((slot, i) => (
            <g
              key={i}
              {...spot(
                `tablet:${i}`,
                t('hallHotTablet', { name: tablets[i].name })
              )}>
              <Tablet slot={slot} tablet={tablets[i]} />
            </g>
          ))}
          <HallShrineCurtain />
          <HallInnerAltar />
        </g>
        <g className='hall-layer hall-near'>
          <HallSceneColumns />
          <HallSideProps tet={tet} />

          {COUPLET_XS.map((x, line) => {
            const text = coupletLines[line]
            if (!text || !couplet) return null
            return (
              <g
                key={x}
                filter='url(#hs-shadow)'
                {...spot(
                  'couplet',
                  t('hallHotCouplet', {
                    line: line + 1,
                    text: couplet.reading[line] || couplet.han[line]
                  })
                )}>
                <Couplet x={x} text={text} />
              </g>
            )
          })}

          {boardLine && board && (
            <g
              filter='url(#hs-shadow)'
              {...spot(
                'board',
                t('hallHotBoard', { text: board.reading[0] || board.han[0] })
              )}>
              <path
                d='M372 60v12M628 60v12'
                stroke='url(#hs-gold-h)'
                strokeWidth='4'
              />
              {/* Curled ears of the frame */}
              <g fill='url(#hs-gold)'>
                <path d='M334 80q-20 6-20 32t20 32q-8-14-8-32t8-32Z' />
                <path d='M666 80q20 6 20 32t-20 32q8-14 8-32t-8-32Z' />
              </g>
              <rect
                x='332'
                y='70'
                width='336'
                height='84'
                rx='6'
                fill='url(#hs-gold)'
              />
              <rect
                x='338'
                y='76'
                width='324'
                height='72'
                rx='3'
                fill='url(#hs-board)'
              />
              <rect
                className='hall-ring'
                x='345'
                y='83'
                width='310'
                height='58'
                rx='2'
                fill='none'
                stroke='#d1a550'
                strokeOpacity='.6'
              />
              <path
                d='M344 82h312'
                stroke='#fff'
                strokeWidth='2'
                opacity='.12'
              />
              <g
                aria-hidden='true'
                className={boardLine.han ? 'hall-han' : 'font-display'}
                fontSize={boardLine.fontSize}
                fontWeight='700'
                fill='url(#hs-gold)'
                filter='url(#hs-gilt)'
                textAnchor='middle'>
                {boardLine.han ? (
                  boardLine.glyphs.map((glyph, i) => (
                    <text
                      key={i}
                      x={
                        500 +
                        (i - (boardLine.glyphs.length - 1) / 2) * boardLine.step
                      }
                      y={BOARD_Y + boardLine.fontSize * 0.36}>
                      {glyph}
                    </text>
                  ))
                ) : (
                  <text x='500' y={BOARD_Y + boardLine.fontSize * 0.36}>
                    {boardLine.glyphs.join(' ')}
                  </text>
                )}
              </g>
            </g>
          )}
        </g>

        <HallFrontAltar tet={tet} feast={feast} />
        <HallCenser />
        <g {...spot('bowl', t('hallHotBowl'))}>
          <HallIncenseBowl />
        </g>

        <g
          aria-hidden='true'
          pointerEvents='none'
          className={sticks ? 'hall-sticks hall-sticks-in' : 'hall-sticks'}>
          {sticks?.map((stick, i) => (
            <g key={i}>
              <path
                d={`M${stick.base}L${stick.foot}`}
                stroke='#b3261c'
                strokeWidth='2.2'
                strokeLinecap='round'
              />
              <path
                d={`M${stick.foot}L${stick.tip}`}
                stroke='#8a6a3c'
                strokeWidth='2.8'
                strokeLinecap='round'
              />
              <circle
                cx={stick.tip[0]}
                cy={stick.tip[1]}
                r='9'
                fill='#ff8a2a'
                opacity='.75'
                filter='url(#hs-blur)'
              />
              <circle
                className='hall-ember'
                cx={stick.tip[0]}
                cy={stick.tip[1]}
                r='2.6'
                fill='#ffe0a6'
              />
            </g>
          ))}
        </g>

        <HallSceneLight lit={sticks !== null} />

        {/* What can be touched, until something is */}
        {selected === null && (
          <g>
            {boardLine && <Hint x={656} y={150} />}
            {coupletLines[0] && <Hint x={750} y={COUPLET_TOP - 10} />}
            {coupletLines[1] && <Hint x={250} y={COUPLET_TOP - 10} />}
            {slots.map((slot, i) => (
              <Hint
                key={i}
                x={slot.x + slot.width / 2}
                y={TABLET_BASE - slot.height + 14}
              />
            ))}
            <Hint x={548} y={446} />
          </g>
        )}
      </svg>
      <canvas
        ref={canvasRef}
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 size-full'
      />
    </div>
  )
}
