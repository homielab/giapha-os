'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Checkbox } from '@homielab/vui-react/checkbox'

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
    <Alert tone='danger' live title={t('mergeWarningsTitle')} className='mt-4'>
      <ul className='list-disc pl-5'>
        {warnings.map((warning) => (
          <li key={warning}>{t(`mergeWarning_${warning}`)}</li>
        ))}
      </ul>
      <Checkbox
        label={t('mergeWarningsAcknowledge')}
        checked={acknowledged}
        onChange={(e) => onAcknowledgedChange(e.target.checked)}
        fieldClassName='mt-2 font-medium'
      />
    </Alert>
  )
}
