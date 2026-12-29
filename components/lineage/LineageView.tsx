'use client'

import { Card } from '@homielab/vui-react/card'
import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger
} from '@homielab/vui-react/collapsible'
import { Link as VuiLink } from '@homielab/vui-react/link'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

import LoadingComponent from '@/components/layout/LoadingComponent'
import LineageManager from '@/components/lineage/LineageManager'
import { useAppConfig } from '@/lib/data/AppConfigProvider'
import { useData } from '@/lib/data/ConnectorProvider'
import { familyTree } from '@/lib/data/resources'
import { useI18n } from '@/lib/i18n/useI18n'

/** The administrator's tools that number the generations and the birth order. */
export default function LineageView() {
  const { session } = useAppConfig()
  const router = useRouter()

  useEffect(() => {
    if (!session.isAdmin) router.replace('/dashboard')
  }, [session.isAdmin, router])

  return session.isAdmin ? <LineageTools /> : null
}

/** What the tool does, one group of short sentences per column it fills. */
const RULES = [
  {
    title: 'lineageRulesGenerationTitle',
    rules: ['lineageRuleGenerationRoots', 'lineageRuleGenerationInLaw']
  },
  {
    title: 'lineageRulesOrderTitle',
    rules: [
      'lineageRuleOrderKept',
      'lineageRuleOrderFilled',
      'lineageRuleOrderOpen',
      'lineageRuleOrderInLaw'
    ]
  },
  {
    title: 'lineageRulesInLawTitle',
    rules: [
      'lineageRuleInLawWho',
      'lineageRuleInLawFounders',
      'lineageRuleInLawTag'
    ]
  }
] as const

function LineageRules() {
  const { t } = useI18n()
  return (
    <Collapsible className='mt-1 max-w-2xl'>
      <CollapsibleTrigger className='text-sm'>
        {t('lineageDetails')}
      </CollapsibleTrigger>
      <CollapsiblePanel hiddenUntilFound>
        <div className='space-y-3 pb-2 text-sm text-ink-muted'>
          {RULES.map((group) => (
            <section key={group.title}>
              <h2 className='font-semibold text-ink'>{t(group.title)}</h2>
              <ul className='mt-1 list-disc space-y-1 pl-5'>
                {group.rules.map((rule) => (
                  <li key={rule}>{t(rule)}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </CollapsiblePanel>
    </Collapsible>
  )
}

function LineageTools() {
  const { t } = useI18n()
  const { data, error } = useData(familyTree)

  if (!data) {
    // The route's error screen; its "try again" starts a fresh load.
    if (error !== undefined) throw error
    return <LoadingComponent />
  }

  return (
    <main className='flex w-full flex-1 flex-col overflow-auto pt-8'>
      <div className='mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='font-display text-title font-semibold text-ink'>
            {t('lineagePageTitle')}
          </h1>
          <p className='mt-2 max-w-2xl text-sm text-ink-muted'>
            {t('lineagePageDescription')}
          </p>
          <LineageRules />
          <p className='mt-3 text-sm print:hidden'>
            <VuiLink
              render={<Link href='/dashboard/lineage/book' />}
              className='font-medium'>
              {t('lineageBookOpen')} →
            </VuiLink>
          </p>
        </div>

        {/* Manager */}
        <Card role='none' className='*:block *:p-5 sm:*:p-8'>
          <LineageManager
            persons={data.persons}
            relationships={data.relationships}
          />
        </Card>
      </div>
    </main>
  )
}
