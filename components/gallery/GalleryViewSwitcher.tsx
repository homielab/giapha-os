'use client'

import { ClockIcon, LayoutGridIcon } from '@homielab/vui-react/icons'

import { useI18n } from '@/lib/i18n/useI18n'
import { toggleButtonProps } from '@/utils/a11y'
import type { GalleryView } from '@/utils/galleryView'

export default function GalleryViewSwitcher({
  value,
  onChange
}: {
  /** null until hydrated: no button shows as pressed. */
  value: GalleryView | null
  onChange: (view: GalleryView) => void
}) {
  const { t } = useI18n()
  const options = [
    { view: 'timeline' as const, label: t('timelineView'), Icon: ClockIcon },
    { view: 'grid' as const, label: t('gridView'), Icon: LayoutGridIcon }
  ]
  return (
    <div className='vui-join vui-toggle-group'>
      {options.map(({ view, label, Icon }) => (
        <button
          key={view}
          type='button'
          onClick={() => onChange(view)}
          {...toggleButtonProps(label, value === view)}
          className='vui-toggle'
          title={label}>
          <Icon className='size-4' aria-hidden='true' />
          <span className='hidden sm:inline'>{label}</span>
        </button>
      ))}
    </div>
  )
}
