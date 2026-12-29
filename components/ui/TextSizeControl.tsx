'use client'

import { cx } from '@homielab/vui-react/vui'
import { useSyncExternalStore } from 'react'

import { useI18n } from '@/lib/i18n/useI18n'
import {
  readTextSize,
  subscribeTextSize,
  TEXT_SIZES,
  writeTextSize,
  type TextSize
} from '@/utils/textSize'

const LABEL_KEYS = {
  normal: 'textSizeNormal',
  large: 'textSizeLarge',
  xlarge: 'textSizeXLarge'
} as const

/** How large each button draws its "A": a picture of the size, so it is in em. */
const LETTER_SIZE: Record<TextSize, string> = {
  normal: '0.8em',
  large: '1em',
  xlarge: '1.25em'
}

/**
 * Three buttons that pick the size of the text on every page (<html data-text-size>) and
 * remember it on this device. Pair with TEXT_SIZE_INIT_SCRIPT.
 */
export default function TextSizeControl({ className }: { className?: string }) {
  const { t } = useI18n()
  const current = useSyncExternalStore(
    subscribeTextSize,
    readTextSize,
    (): TextSize => 'normal'
  )
  return (
    <div
      role='group'
      aria-label={t('textSize')}
      data-size='sm'
      className={cx('vui-join vui-toggle-group shrink-0', className)}>
      {TEXT_SIZES.map((size) => (
        <button
          key={size}
          type='button'
          className='vui-toggle px-2.5'
          aria-pressed={size === current}
          aria-label={t(LABEL_KEYS[size])}
          title={t(LABEL_KEYS[size])}
          onClick={() => writeTextSize(size)}>
          <span aria-hidden='true' style={{ fontSize: LETTER_SIZE[size] }}>
            A
          </span>
        </button>
      ))}
    </div>
  )
}
