'use client'

import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { ChevronDownIcon, InfoIcon } from '@homielab/vui-react/icons'
import { m } from 'framer-motion'
import { useState } from 'react'

import { itemVariants } from '@/components/member/detail/memberDetailShared'
import { useI18n } from '@/lib/i18n/useI18n'

export default function MemberNotesSection({ note }: { note: string }) {
  const { t } = useI18n()
  const [isNoteExpanded, setIsNoteExpanded] = useState(false)
  const isNoteLong = note.length > 300

  return (
    <m.section variants={itemVariants}>
      <h2 className='mb-4 flex items-center gap-2 text-base font-semibold text-ink sm:text-lg'>
        <InfoIcon className='size-5 text-ink-muted' aria-hidden='true' />
        {t('notes')}
      </h2>
      <Card role='none' className='*:block *:p-5 sm:*:p-6'>
        {note ? (
          <div className='flex flex-col'>
            <div
              className='relative overflow-hidden print:max-h-none!'
              style={{
                maxHeight: !isNoteExpanded && isNoteLong ? '120px' : 'none'
              }}>
              <p className='text-sm leading-relaxed whitespace-pre-wrap text-ink'>
                {note}
              </p>
            </div>

            {isNoteLong && (
              <Button
                variant='quiet'
                size='sm'
                aria-expanded={isNoteExpanded}
                onClick={() => setIsNoteExpanded(!isNoteExpanded)}
                className='mt-4 w-fit print:hidden'>
                <span>{isNoteExpanded ? t('collapse') : t('showMore')}</span>
                <m.div
                  animate={{ rotate: isNoteExpanded ? 180 : 0 }}
                  transition={{ duration: 0.3 }}>
                  <ChevronDownIcon
                    className='block size-3.5'
                    aria-hidden='true'
                  />
                </m.div>
              </Button>
            )}
          </div>
        ) : (
          <p className='text-sm text-ink-muted'>{t('noNotes')}</p>
        )}
      </Card>
    </m.section>
  )
}
