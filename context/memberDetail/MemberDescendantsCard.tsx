'use client'

import { m } from 'framer-motion'
import { Baby, UserPlus, Users } from 'lucide-react'

import { FemaleIcon, MaleIcon } from '@/components/GenderIcons'
import {
  itemVariants,
  RelationshipStats
} from '@/context/memberDetail/memberDetailShared'
import { useI18n } from '@/lib/i18n/useI18n'

export default function MemberDescendantsCard({
  relStats
}: {
  relStats: RelationshipStats
}) {
  const { t } = useI18n()
  return (
    <m.div
      variants={itemVariants}
      className='rounded-lg border border-line bg-raised p-4 transition-colors hover:border-primary/30 sm:col-span-2 md:col-span-3'>
      <div className='mb-3 flex items-center gap-2'>
        <span className='size-2 rounded-full bg-info shadow-[0_0_8px_rgba(96,165,250,0.5)]'></span>
        <h3 className='text-base font-semibold text-ink-muted'>
          {t('descendants')}
        </h3>
      </div>
      <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
        {/* Biological Children */}
        {relStats.biologicalChildren > 0 && (
          <div className='group flex flex-col justify-between rounded-lg border border-line bg-canvas/80 p-3 transition-colors hover:bg-sunken/80'>
            <div className='mb-2 flex items-center gap-3'>
              <div className='rounded-md bg-info-soft/50 p-2 text-info transition-colors group-hover:bg-info-soft'>
                <Users className='size-4' />
              </div>
              <div className='flex-1'>
                <p className='text-sm leading-tight font-medium text-ink-muted'>
                  {t('biologicalChildren')}
                </p>
                <p className='mt-0.5 text-sm leading-none font-medium text-ink'>
                  {relStats.biologicalChildren}
                </p>
              </div>
            </div>

            <div className='mt-auto flex flex-wrap gap-1.5 border-t border-line pt-1'>
              {relStats.maleBiologicalChildren > 0 && (
                <span className='flex items-center gap-1 rounded bg-info-soft/50 px-1.5 py-0.5 text-sm font-medium text-info'>
                  <MaleIcon className='size-3 shrink-0' />{' '}
                  {relStats.maleBiologicalChildren}
                </span>
              )}
              {relStats.femaleBiologicalChildren > 0 && (
                <span className='flex items-center gap-1 rounded bg-danger-soft/50 px-1.5 py-0.5 text-sm font-medium text-danger'>
                  <FemaleIcon className='size-3 shrink-0' />{' '}
                  {relStats.femaleBiologicalChildren}
                </span>
              )}
            </div>
          </div>
        )}

        {/* In-Laws */}
        {(relStats.sonInLaw > 0 || relStats.daughterInLaw > 0) && (
          <div className='group flex flex-col rounded-lg border border-line bg-canvas/80 p-3 transition-colors hover:bg-sunken/80'>
            <div className='mb-2 flex items-center gap-3'>
              <div className='rounded-md bg-line/50 p-2 text-ink-muted transition-colors group-hover:bg-line'>
                <UserPlus className='size-4' />
              </div>
              <p className='text-sm font-medium text-ink-muted'>
                {t('inLaws')}
              </p>
            </div>

            <div className='mt-auto w-full space-y-1 border-t border-line pt-1'>
              {relStats.daughterInLaw > 0 && (
                <div className='flex items-center justify-between text-sm'>
                  <span className='font-medium text-ink-muted'>
                    {t('daughterInLawChild')}
                  </span>
                  <span className='font-medium text-ink'>
                    {relStats.daughterInLaw}
                  </span>
                </div>
              )}
              {relStats.sonInLaw > 0 && (
                <div className='flex items-center justify-between text-sm'>
                  <span className='font-medium text-ink-muted'>
                    {t('sonInLawChild')}
                  </span>
                  <span className='font-medium text-ink'>
                    {relStats.sonInLaw}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Grandchildren */}
        {(relStats.paternalGrandchildren > 0 ||
          relStats.maternalGrandchildren > 0) && (
          <div className='group flex flex-col rounded-lg border border-line bg-canvas/80 p-3 transition-colors hover:bg-sunken/80'>
            <div className='mb-2 flex items-center gap-3'>
              <div className='rounded-md bg-success-soft/50 p-2 text-success transition-colors group-hover:bg-success-soft'>
                <Baby className='size-4' />
              </div>
              <p className='text-sm font-medium text-ink-muted'>
                {t('grandchildren')}
              </p>
            </div>

            <div className='mt-auto w-full space-y-1 border-t border-line pt-1'>
              {relStats.paternalGrandchildren > 0 && (
                <div className='flex items-center justify-between text-sm'>
                  <span className='font-medium text-ink-muted'>
                    {t('paternalGrandchildren')}
                  </span>
                  <span className='font-medium text-ink'>
                    {relStats.paternalGrandchildren}
                  </span>
                </div>
              )}
              {relStats.maternalGrandchildren > 0 && (
                <div className='flex items-center justify-between text-sm'>
                  <span className='font-medium text-ink-muted'>
                    {t('maternalGrandchildren')}
                  </span>
                  <span className='font-medium text-ink'>
                    {relStats.maternalGrandchildren}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </m.div>
  )
}
