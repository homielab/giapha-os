'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'

import {
  CeremonyEditor,
  Field,
  InscriptionEditor,
  MilestoneEditor,
  PersonPick,
  toNumber,
  WorshippedEditor
} from '@/components/hall/HallEditLists'
import type { Person } from '@/core/types'
import { useConnector } from '@/lib/data/ConnectorProvider'
import { useI18n } from '@/lib/i18n/useI18n'
import { saveHall } from '@/services/hall'
import { hallHref } from '@/utils/hall/links'
import { MERIT_LIMITS } from '@/utils/hall/merit'
import { hallErrorMessage } from '@/utils/hall/messages'
import { HALL_LIMITS } from '@/utils/hall/parse'
import { HALL_KINDS, type HallInput, type HallKind } from '@/utils/hall/types'
import { BANKS, TRANSFER_NOTE_MAX } from '@/utils/hall/vietqr'

const OTHER_BANK = 'other'

function Section({
  title,
  hint,
  children
}: {
  title: string
  hint?: string
  children: ReactNode
}) {
  return (
    <section className='vui-card p-4 sm:p-6'>
      <h2 className='font-display text-xl font-semibold text-ink'>{title}</h2>
      {hint && <p className='mt-1 text-sm text-ink-muted'>{hint}</p>}
      <div className='mt-4'>{children}</div>
    </section>
  )
}

/** The whole hall in one form, saved at once. Admins only (the data source refuses others). */
export default function HallEditForm({
  initial,
  persons
}: {
  initial: HallInput
  persons: Person[]
}) {
  const { t } = useI18n()
  const router = useRouter()
  const { gateway } = useConnector()
  const [hall, setHall] = useState(initial)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const set = (patch: Partial<HallInput>) =>
    setHall((current) => ({ ...current, ...patch }))
  const setAccount = (patch: Partial<HallInput['meritAccount']>) =>
    setHall((current) => ({
      ...current,
      meritAccount: { ...current.meritAccount, ...patch }
    }))
  // A bank the list does not know is entered by its code.
  const [otherBank, setOtherBank] = useState(
    () =>
      initial.meritAccount.bin !== '' &&
      !BANKS.some((bank) => bank.bin === initial.meritAccount.bin)
  )
  const bankChoice = otherBank ? OTHER_BANK : hall.meritAccount.bin

  const save = async () => {
    setIsSaving(true)
    setError(null)
    try {
      const result = await saveHall(gateway, hall)
      if (result.status !== 'saved') {
        setError(
          result.status === 'invalid'
            ? hallErrorMessage(result.error, t)
            : t(result.status === 'missing' ? 'hallUpgrade' : 'hallSaveFailed')
        )
        return
      }
      router.push(hallHref(result.id))
    } catch {
      setError(t('hallSaveFailed'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form
      className='space-y-4'
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}>
      <Section title={t('hallInfoHeading')}>
        <div className='grid gap-3 sm:grid-cols-2'>
          <Field
            className='sm:col-span-2'
            label={t('hallName')}
            value={hall.name}
            required
            maxLength={HALL_LIMITS.name}
            placeholder={t('hallNamePlaceholder')}
            onChange={(name) => set({ name })}
          />
          <Field
            label={t('hallFormalName')}
            value={hall.formalName}
            maxLength={HALL_LIMITS.name}
            onChange={(formalName) => set({ formalName })}
          />
          <Field
            label={t('hallHanName')}
            value={hall.hanName}
            maxLength={HALL_LIMITS.hanName}
            lang='zh-Hant'
            onChange={(hanName) => set({ hanName })}
          />
          <label className='vui-field'>
            <span className='vui-label'>{t('hallFieldKind')}</span>
            <span className='vui-select-wrap'>
              <select
                className='vui-select'
                value={hall.kind}
                onChange={(e) => set({ kind: e.target.value as HallKind })}>
                {HALL_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {t(`hallKind_${kind}`)}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <Field
            label={t('hallFieldBuiltYear')}
            value={hall.builtYear === null ? '' : String(hall.builtYear)}
            inputMode='numeric'
            maxLength={4}
            onChange={(value) =>
              set({ builtYear: toNumber(value) as number | null })
            }
          />
          <Field
            className='sm:col-span-2'
            label={t('hallFieldAddress')}
            value={hall.address}
            maxLength={HALL_LIMITS.address}
            onChange={(address) => set({ address })}
          />
          <Field
            className='sm:col-span-2'
            label={t('hallMapUrl')}
            value={hall.mapUrl}
            maxLength={HALL_LIMITS.mapUrl}
            hint={t('hallMapUrlHint')}
            onChange={(mapUrl) => set({ mapUrl })}
          />
          <Field
            label={t('hallFieldFacing')}
            value={hall.facing}
            maxLength={HALL_LIMITS.short}
            onChange={(facing) => set({ facing })}
          />
          <Field
            label={t('hallFieldArchitecture')}
            value={hall.architecture}
            maxLength={HALL_LIMITS.text}
            onChange={(architecture) => set({ architecture })}
          />

          <fieldset className='space-y-2 sm:col-span-2'>
            <legend className='vui-label'>{t('hallHead')}</legend>
            <div className='grid gap-3 sm:grid-cols-2'>
              <PersonPick
                persons={persons}
                selectedId={hall.headPersonId}
                onSelect={(person) =>
                  set({
                    headPersonId: person?.id ?? null,
                    headName: person?.full_name ?? hall.headName
                  })
                }
              />
              <Field
                label={t('hallPersonName')}
                value={hall.headName}
                maxLength={HALL_LIMITS.name}
                onChange={(headName) => set({ headName })}
              />
            </div>
          </fieldset>
          <fieldset className='space-y-2 sm:col-span-2'>
            <legend className='vui-label'>{t('hallKeeper')}</legend>
            <div className='grid gap-3 sm:grid-cols-2'>
              <PersonPick
                persons={persons}
                selectedId={hall.keeperPersonId}
                onSelect={(person) =>
                  set({
                    keeperPersonId: person?.id ?? null,
                    keeperName: person?.full_name ?? hall.keeperName
                  })
                }
              />
              <Field
                label={t('hallPersonName')}
                value={hall.keeperName}
                maxLength={HALL_LIMITS.name}
                onChange={(keeperName) => set({ keeperName })}
              />
              <Field
                className='sm:col-span-2'
                label={t('hallKeeperContact')}
                value={hall.keeperContact}
                maxLength={HALL_LIMITS.name}
                onChange={(keeperContact) => set({ keeperContact })}
              />
            </div>
          </fieldset>

          <Field
            className='sm:col-span-2'
            label={t('hallIntroductionLabel')}
            value={hall.introduction}
            area
            maxLength={HALL_LIMITS.introduction}
            onChange={(introduction) => set({ introduction })}
          />
          <label className='flex items-start gap-2.5 sm:col-span-2'>
            <input
              type='checkbox'
              className='vui-checkbox mt-0.5'
              checked={hall.incenseEnabled}
              onChange={(e) => set({ incenseEnabled: e.target.checked })}
            />
            <span>
              <span className='block text-sm font-medium text-ink'>
                {t('hallIncenseToggle')}
              </span>
              <span className='block text-sm text-ink-muted'>
                {t('hallIncenseToggleHint')}
              </span>
            </span>
          </label>
        </div>
      </Section>

      <Section title={t('hallSectionMerit')}>
        <label className='flex cursor-pointer items-start gap-3'>
          <input
            type='checkbox'
            className='vui-checkbox mt-0.5'
            checked={hall.meritEnabled}
            onChange={(e) => set({ meritEnabled: e.target.checked })}
          />
          <span>
            <span className='block text-sm font-medium text-ink'>
              {t('hallMeritToggle')}
            </span>
            <span className='block text-sm text-ink-muted'>
              {t('hallMeritToggleHint')}
            </span>
          </span>
        </label>
        <p className='mt-4 text-sm text-ink-muted'>
          {t('hallMeritAccountHint')}
        </p>
        <div className='mt-3 grid gap-3 sm:grid-cols-2'>
          <label className='vui-field'>
            <span className='vui-label'>{t('hallMeritBank')}</span>
            <span className='vui-select-wrap'>
              <select
                className='vui-select'
                value={bankChoice}
                onChange={(e) => {
                  const choice = e.target.value
                  setOtherBank(choice === OTHER_BANK)
                  setAccount({ bin: choice === OTHER_BANK ? '' : choice })
                }}>
                <option value=''>{t('hallMeritBankNone')}</option>
                {BANKS.map((bank) => (
                  <option key={bank.bin} value={bank.bin}>
                    {bank.name}
                  </option>
                ))}
                <option value={OTHER_BANK}>{t('hallMeritBankOther')}</option>
              </select>
            </span>
          </label>
          {bankChoice === OTHER_BANK && (
            <Field
              label={t('hallMeritBankCode')}
              value={hall.meritAccount.bin}
              inputMode='numeric'
              maxLength={6}
              onChange={(bin) => setAccount({ bin })}
            />
          )}
          <Field
            label={t('hallMeritAccountNumber')}
            value={hall.meritAccount.account}
            maxLength={24}
            onChange={(account) => setAccount({ account })}
          />
          <Field
            label={t('hallMeritAccountHolder')}
            value={hall.meritAccount.holder}
            maxLength={MERIT_LIMITS.holder}
            onChange={(holder) => setAccount({ holder })}
          />
          <Field
            className='sm:col-span-2'
            label={t('hallMeritTransferNote')}
            value={hall.meritAccount.note}
            maxLength={TRANSFER_NOTE_MAX}
            hint={t('hallMeritTransferNoteHint')}
            onChange={(note) => setAccount({ note })}
          />
        </div>
      </Section>

      <Section
        title={t('hallSectionWorshipped')}
        hint={t('hallWorshippedOrderHint')}>
        <WorshippedEditor
          items={hall.worshipped}
          persons={persons}
          onChange={(worshipped) => set({ worshipped })}
        />
      </Section>
      <Section
        title={t('hallSectionInscriptions')}
        hint={t('hallInscriptionsHint')}>
        <InscriptionEditor
          items={hall.inscriptions}
          onChange={(inscriptions) => set({ inscriptions })}
        />
      </Section>
      <Section
        title={t('hallSectionCeremonies')}
        hint={t('hallCeremoniesIntro')}>
        <CeremonyEditor
          items={hall.ceremonies}
          onChange={(ceremonies) => set({ ceremonies })}
        />
      </Section>
      <Section title={t('hallSectionMilestones')}>
        <MilestoneEditor
          items={hall.milestones}
          onChange={(milestones) => set({ milestones })}
        />
      </Section>

      {error && (
        <p role='alert' className='vui-alert text-sm' data-tone='danger'>
          {error}
        </p>
      )}
      <div className='flex justify-end gap-2'>
        <Link
          href={hallHref(initial.id)}
          className='vui-btn'
          data-variant='secondary'>
          {t('cancel')}
        </Link>
        <button
          type='submit'
          className='vui-btn'
          data-variant='primary'
          disabled={isSaving}>
          {isSaving ? t('saving') : t('save')}
        </button>
      </div>
    </form>
  )
}
