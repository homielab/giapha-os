'use client'

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@homielab/vui-react/tabs'
import type { ReactNode } from 'react'

export interface HallTab {
  id: string
  label: string
  content: ReactNode
}

/** The sections of the hall page as tabs; arrow keys move between them. */
export default function HallTabs({
  label,
  tabs
}: {
  label: string
  tabs: HallTab[]
}) {
  return (
    <Tabs defaultValue={tabs[0]?.id} className='mt-6'>
      <TabsList aria-label={label}>
        {tabs.map((tab) => (
          <TabsTrigger key={tab.id} value={tab.id}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {/* Every section stays in the page, so what was typed or opened in one is kept */}
      {tabs.map((tab) => (
        <TabsContent key={tab.id} value={tab.id} keepMounted className='pt-5'>
          {tab.content}
        </TabsContent>
      ))}
    </Tabs>
  )
}
