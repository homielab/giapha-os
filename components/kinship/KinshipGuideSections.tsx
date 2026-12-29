'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Card } from '@homielab/vui-react/card'
import {
  ArrowLeftRightIcon,
  BookOpenIcon,
  InfoIcon
} from '@homielab/vui-react/icons'
import { Table } from '@homielab/vui-react/table'
import { Toggle } from '@homielab/vui-react/toggle-group'
import { AnimatePresence, m } from 'framer-motion'
import { useState } from 'react'

import type { TranslationKey } from '@/lib/i18n/messages'
import { useI18n } from '@/lib/i18n/useI18n'

// ── Kinship reference table data ──────────────────────────────────────────────
const KINSHIP_TERMS: [TranslationKey, TranslationKey, TranslationKey][] = [
  ['kinshipTerm1Relation', 'kinshipTerm1Desc', 'kinshipTerm1Example'],
  ['kinshipTerm2Relation', 'kinshipTerm2Desc', 'kinshipTerm2Example'],
  ['kinshipTerm3Relation', 'kinshipTerm3Desc', 'kinshipTerm3Example'],
  ['kinshipTerm4Relation', 'kinshipTerm4Desc', 'kinshipTerm4Example'],
  ['kinshipTerm5Relation', 'kinshipTerm5Desc', 'kinshipTerm5Example'],
  ['kinshipTerm6Relation', 'kinshipTerm6Desc', 'kinshipTerm6Example'],
  ['kinshipTerm7Relation', 'kinshipTerm7Desc', 'kinshipTerm7Example'],
  ['kinshipTerm8Relation', 'kinshipTerm8Desc', 'kinshipTerm8Example']
]

// ── Regional kinship terms ────────────────────────────────────────────────────
const REGIONAL_TERMS: [TranslationKey, TranslationKey][] = [
  ['regionalTerm1Reference', 'regionalTerm1Other'],
  ['regionalTerm2Reference', 'regionalTerm2Other'],
  ['regionalTerm3Reference', 'regionalTerm3Other'],
  ['regionalTerm4Reference', 'regionalTerm4Other'],
  ['regionalTerm5Reference', 'regionalTerm5Other'],
  ['regionalTerm6Reference', 'regionalTerm6Other'],
  ['regionalTerm7Reference', 'regionalTerm7Other'],
  ['regionalTerm8Reference', 'regionalTerm8Other'],
  ['regionalTerm9Reference', 'regionalTerm9Other'],
  ['regionalTerm10Reference', 'regionalTerm10Other'],
  ['regionalTerm11Reference', 'regionalTerm11Other'],
  ['regionalTerm12Reference', 'regionalTerm12Other'],
  ['regionalTerm13Reference', 'regionalTerm13Other']
]

export default function KinshipGuideSections() {
  const { t } = useI18n()
  const [showGuide, setShowGuide] = useState(false)
  const [showReference, setShowReference] = useState(false)
  const [showRegional, setShowRegional] = useState(false)

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center gap-2'>
        <Toggle
          pressed={showGuide}
          onPressedChange={() => {
            setShowGuide((v) => !v)
            if (!showGuide) {
              setShowReference(false)
              setShowRegional(false)
            }
          }}>
          <InfoIcon className='size-4' aria-hidden='true' />
          {t('usageGuide')}
        </Toggle>
        <Toggle
          pressed={showReference}
          onPressedChange={() => {
            setShowReference((v) => !v)
            if (!showReference) {
              setShowGuide(false)
              setShowRegional(false)
            }
          }}>
          <BookOpenIcon className='size-4' aria-hidden='true' />
          {t('kinshipReference')}
        </Toggle>
        <Toggle
          pressed={showRegional}
          onPressedChange={() => {
            setShowRegional((v) => !v)
            if (!showRegional) {
              setShowGuide(false)
              setShowReference(false)
            }
          }}>
          <ArrowLeftRightIcon className='size-4' aria-hidden='true' />
          {t('regionalTerms')}
        </Toggle>
      </div>

      <AnimatePresence mode='wait'>
        {showGuide && (
          <m.div
            key='guide'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className='overflow-hidden'>
            <div className='space-y-5 pb-2'>
              {/* How it works */}
              <Alert
                tone='info'
                title={<span className='text-sm'>{t('howItWorks')}</span>}>
                <ol className='space-y-2 text-sm'>
                  <li className='flex gap-2'>
                    <span className='shrink-0 font-medium'>1.</span>
                    {t('guideStep1')}
                  </li>
                  <li className='flex gap-2'>
                    <span className='shrink-0 font-medium'>2.</span>
                    {t('guideStep2')}
                  </li>
                  <li className='flex gap-2'>
                    <span className='shrink-0 font-medium'>3.</span>
                    {t('guideStep3')}
                  </li>
                  <li className='flex gap-2'>
                    <span className='shrink-0 font-medium'>4.</span>
                    {t('guideStep4')}
                  </li>
                  <li className='flex gap-2'>
                    <span className='shrink-0 font-medium'>5.</span>
                    {t('guideStep5')}
                  </li>
                </ol>
              </Alert>

              {/* Data requirements */}
              <Alert
                tone='accent'
                title={
                  <span className='text-sm'>{t('dataRequirements')}</span>
                }>
                <ul className='space-y-1.5 text-sm'>
                  <li className='flex gap-2'>
                    <span
                      className='shrink-0 text-ink-muted'
                      aria-hidden='true'>
                      •
                    </span>
                    {t('dataRequirement1')}
                  </li>
                  <li className='flex gap-2'>
                    <span
                      className='shrink-0 text-ink-muted'
                      aria-hidden='true'>
                      •
                    </span>
                    {t('dataRequirement2')}
                  </li>
                  <li className='flex gap-2'>
                    <span
                      className='shrink-0 text-ink-muted'
                      aria-hidden='true'>
                      •
                    </span>
                    {t('dataRequirement3')}
                  </li>
                </ul>
              </Alert>
            </div>
          </m.div>
        )}

        {showReference && (
          <m.div
            key='reference'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className='overflow-hidden'>
            <div className='space-y-5 pb-2'>
              {/* Reference table */}
              <Card role='none' className='overflow-hidden *:block *:p-0'>
                <div className='border-b border-line bg-fill px-5 py-3'>
                  <p className='text-sm font-medium text-ink-muted'>
                    {t('referenceTableTitle')}
                  </p>
                </div>
                <div className='divide-y divide-line'>
                  {KINSHIP_TERMS.map((row) => (
                    <div
                      key={row[0]}
                      className='flex items-start gap-4 px-5 py-3'>
                      <span className='w-48 shrink-0 text-sm font-medium text-ink'>
                        {t(row[0])}
                      </span>
                      <div className='min-w-0'>
                        <p className='text-sm text-ink-muted'>{t(row[1])}</p>
                        <p className='mt-0.5 text-sm text-ink-muted'>
                          {t(row[2])}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </m.div>
        )}

        {showRegional && (
          <m.div
            key='regional'
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className='overflow-hidden'>
            <div className='space-y-5 pb-2'>
              {/* Regional Reference table */}
              <Table caption={t('regionalDescription')}>
                <thead>
                  <tr>
                    <th scope='col' className='w-1/2'>
                      {t('referenceColumn')}
                    </th>
                    <th scope='col' className='w-1/2'>
                      {t('alternateNames')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {REGIONAL_TERMS.map((row) => (
                    <tr key={row[0]}>
                      <th scope='row' className='whitespace-normal'>
                        {t(row[0])}
                      </th>
                      <td className='vui-table-muted whitespace-normal'>
                        {t(row[1])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              {/* Fun facts */}
              <Alert
                tone='info'
                title={
                  <span className='text-sm'>{t('regionalFactsTitle')}</span>
                }>
                <div className='mt-2 border-t border-line pt-3 text-sm'>
                  <p className='font-medium'>{t('regionalFactsHeading')}</p>
                  <p className='mt-2 leading-relaxed'>
                    {t('regionalFactsDescription')}
                  </p>
                </div>
              </Alert>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
