'use client'

import { useI18n } from '@/lib/i18n/useI18n'
import type { MergeWarning } from '@/utils/mergePersons'

interface MergeWarningsProps {
  warnings: MergeWarning[]
  acknowledged: boolean
  onAcknowledgedChange: (acknowledged: boolean) => void
}

/**
 * What the merge would break in the tree, with the "I understand" box the
 * merge button waits for. Renders nothing without warnings.
 */
export default function MergeWarnings({
  warnings,
  acknowledged,
  onAcknowledgedChange
}: MergeWarningsProps) {
  const { t } = useI18n()
  if (warnings.length === 0) return null
  return (
    <div role='alert' className='vui-alert mt-4' data-tone='danger'>
      <p className='vui-alert-title'>{t('mergeWarningsTitle')}</p>
      <ul className='vui-alert-text list-disc pl-5'>
        {warnings.map((warning) => (
          <li key={warning}>{t(`mergeWarning_${warning}`)}</li>
        ))}
      </ul>
      <label className='vui-check mt-1 font-medium'>
        <input
          type='checkbox'
          className='vui-checkbox'
          checked={acknowledged}
          onChange={(e) => onAcknowledgedChange(e.target.checked)}
        />
        {t('mergeWarningsAcknowledge')}
      </label>
    </div>
  )
}
