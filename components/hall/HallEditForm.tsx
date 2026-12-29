'use client'

import { Alert } from '@homielab/vui-react/alert'
import { Button } from '@homielab/vui-react/button'
import { Card } from '@homielab/vui-react/card'
import { Checkbox } from '@homielab/vui-react/checkbox'
import { Fieldset } from '@homielab/vui-react/fieldset'
import { Select } from '@homielab/vui-react/select'
import { buttonProps } from '@homielab/vui-react/vui'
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
    <Card role='none' className='*:block *:p-4 sm:*:p-6'>
      <h2 className='font-display text-xl font-semibold text-ink'>{title}</h2>
      {hint && <p className='mt-1 text-sm text-ink-muted'>{hint}</p>}
      <div className='mt-4'>{children}</div>
    </Card>
  )
}

/**
 * A person with a duty in the hall: a member of the tree, or a name typed by hand. The name
 * box shows only when it says something the chosen member does not.
 */
function PersonInCharge({
  legend,
  persons,
  personId,
  name,
  onChange
}: {
  legend: string
  persons: Person[]
  personId: string | null
  name: string
  onChange: (personId: string | null, name: string) => void
}) {
  const { t } = useI18n()
  const isMemberName = (id: string | null, text: string) =>
    persons.some((person) => person.id === id && person.full_name === text)
  // Decided when a member is chosen, not on each key: the box never leaves under the cursor.
  const [showName, setShowName] = useState(() => !isMemberName(personId, name))
  return (
    <Fieldset legend={legend} className='min-w-0 gap-3'>
      <PersonPick
        persons={persons}
        selectedId={personId}
        onSelect={(person) => {
          setShowName(person === null)
          // Without a member the box opens empty, not with the last one's name.
          onChange(
            person?.id ?? null,
            person?.full_name ?? (isMemberName(personId, name) ? '' : name)
          )
        }}
      />
      {showName && (
        <Field
          label={t('hallPersonName')}
          value={name}
          maxLength={HALL_LIMITS.name}
          onChange={(text) => onChange(personId, text)}
        />
      )}
    </Fieldset>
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
    // The scroll margins keep a focused field clear of the Save bar.
    <form
      className='space-y-4 [&_input]:scroll-mb-28 [&_select]:scroll-mb-28 [&_textarea]:scroll-mb-28'
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}>
      <Section title={t('hallInfoHeading')}>
        <div className='grid gap-4 sm:grid-cols-2'>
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
          <Select
            label={t('hallFieldKind')}
            value={hall.kind}
            onChange={(e) => set({ kind: e.target.value as HallKind })}>
            {HALL_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {t(`hallKind_${kind}`)}
              </option>
            ))}
          </Select>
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

          <Field
            className='sm:col-span-2'
            label={t('hallIntroductionLabel')}
            value={hall.introduction}
            area
            rows={8}
            maxLength={HALL_LIMITS.introduction}
            onChange={(introduction) => set({ introduction })}
          />
        </div>
      </Section>

      <Section title={t('hallLocationHeading')}>
        <div className='grid gap-4'>
          <Field
            label={t('hallFieldAddress')}
            value={hall.address}
            maxLength={HALL_LIMITS.address}
            onChange={(address) => set({ address })}
          />
          <Field
            label={t('hallMapUrl')}
            value={hall.mapUrl}
            maxLength={HALL_LIMITS.mapUrl}
            hint={t('hallMapUrlHint')}
            onChange={(mapUrl) => set({ mapUrl })}
          />
        </div>
      </Section>

      <Section title={t('hallPeopleHeading')}>
        <div className='grid items-start gap-x-4 gap-y-6 sm:grid-cols-2'>
          <PersonInCharge
            legend={t('hallHead')}
            persons={persons}
            personId={hall.headPersonId}
            name={hall.headName}
            onChange={(headPersonId, headName) =>
              set({ headPersonId, headName })
            }
          />
          <PersonInCharge
            legend={t('hallKeeper')}
            persons={persons}
            personId={hall.keeperPersonId}
            name={hall.keeperName}
            onChange={(keeperPersonId, keeperName) =>
              set({ keeperPersonId, keeperName })
            }
          />
          <Field
            className='sm:col-span-2'
            label={t('hallKeeperContact')}
            value={hall.keeperContact}
            maxLength={HALL_LIMITS.name}
            placeholder={t('hallKeeperContactPlaceholder')}
            onChange={(keeperContact) => set({ keeperContact })}
          />
        </div>
      </Section>

      <Section title={t('hallOfferingHeading')}>
        <Checkbox
          label={
            <span className='text-sm font-medium'>
              {t('hallIncenseToggle')}
            </span>
          }
          hint={t('hallIncenseToggleHint')}
          checked={hall.incenseEnabled}
          onChange={(e) => set({ incenseEnabled: e.target.checked })}
        />
      </Section>

      <Section title={t('hallSectionMerit')}>
        <Checkbox
          label={
            <span className='text-sm font-medium'>{t('hallMeritToggle')}</span>
          }
          hint={t('hallMeritToggleHint')}
          checked={hall.meritEnabled}
          onChange={(e) => set({ meritEnabled: e.target.checked })}
        />
        <p className='mt-4 text-sm text-ink-muted'>
          {t('hallMeritAccountHint')}
        </p>
        <div className='mt-3 grid gap-4 sm:grid-cols-2'>
          <Select
            label={t('hallMeritBank')}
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
          </Select>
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
        <Alert tone='danger' live className='text-sm'>
          {error}
        </Alert>
      )}
      <Card
        role='none'
        className='sticky bottom-[calc(var(--bottom-bar,0px)+max(0.75rem,env(safe-area-inset-bottom)))] z-10 *:flex-row *:justify-end *:gap-2 *:p-3'>
        <Link
          href={hallHref(initial.id)}
          {...buttonProps({ variant: 'secondary' })}>
          {t('cancel')}
        </Link>
        <Button type='submit' loading={isSaving}>
          {isSaving ? t('saving') : t('save')}
        </Button>
      </Card>
    </form>
  )
}
