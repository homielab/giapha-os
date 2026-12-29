'use client'

import { Toggle, ToggleGroup } from '@homielab/vui-react/toggle-group'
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
export default function TextSizeControl() {
  const { t } = useI18n()
  const current = useSyncExternalStore(
    subscribeTextSize,
    readTextSize,
    (): TextSize => 'normal'
  )
  return (
    <ToggleGroup
      size='sm'
      aria-label={t('textSize')}
      value={[current]}
      // Pressing the size already chosen sends an empty list: it stays.
      onValueChange={([size]) => size && writeTextSize(size as TextSize)}
      className='shrink-0'>
      {TEXT_SIZES.map((size) => (
        <Toggle
          key={size}
          value={size}
          className='px-2.5'
          aria-label={t(LABEL_KEYS[size])}
          title={t(LABEL_KEYS[size])}>
          <span aria-hidden='true' style={{ fontSize: LETTER_SIZE[size] }}>
            A
          </span>
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
