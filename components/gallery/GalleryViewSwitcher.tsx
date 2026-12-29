'use client'

import { ClockIcon, LayoutGridIcon } from '@homielab/vui-react/icons'
import { Toggle, ToggleGroup } from '@homielab/vui-react/toggle-group'

import { useI18n } from '@/lib/i18n/useI18n'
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
    <ToggleGroup
      aria-label={t('viewAs')}
      value={value ? [value] : []}
      // Pressing the view already shown sends an empty list: it stays.
      onValueChange={([view]) => view && onChange(view as GalleryView)}>
      {options.map(({ view, label, Icon }) => (
        <Toggle key={view} value={view} aria-label={label} title={label}>
          <Icon className='size-4' aria-hidden='true' />
          <span className='hidden sm:inline'>{label}</span>
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
