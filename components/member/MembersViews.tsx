'use client'

import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'
import { useEffect, useMemo } from 'react'

import MemberList from '@/components/member/MemberList'
import RootSelector from '@/components/tree/RootSelector'
import { useMemberListView } from '@/context/useMemberListView'
import { Person, Relationship } from '@/core/types'
import { useI18n } from '@/lib/i18n/useI18n'
import {
  pickDefaultRootId,
  resolveRootId,
  ROOT_STORAGE_KEY,
  savedRootAction
} from '@/utils/treeRoot'

const FamilyTree = dynamic(() => import('@/components/tree/FamilyTree'))
const MindmapTree = dynamic(() => import('@/components/tree/MindmapTree'))
const BubbleMapTree = dynamic(
  () =>
    import('@/components/tree/BubbleMapTree').catch((err) => {
      console.error('Failed to load BubbleMapTree:', err)
      return {
        default: function BubbleMapFallback() {
          const { t } = useI18n()

          return (
            <div className='absolute inset-0 flex items-center justify-center rounded-lg border border-line bg-canvas p-4 text-center text-ink-muted'>
              {t('unsupportedBrowserNoDetails')}
            </div>
          )
        }
      }
    }),
  { ssr: false }
)

interface MembersViewsProps {
  persons: Person[]
  relationships: Relationship[]
  canEdit?: boolean
}

export default function MembersViews({
  persons,
  relationships,
  canEdit = false
}: MembersViewsProps) {
  const { view: currentView, rootId, setRootId } = useMemberListView()
  const searchParams = useSearchParams()

  // Prepare map and roots for tree views
  const { personsMap, roots, defaultRootId } = useMemo(() => {
    const pMap = new Map<string, Person>()
    persons.forEach((p) => pMap.set(p.id, p))

    let finalRootId = rootId

    // If no rootId is provided, open on the earliest ancestor
    if (!finalRootId || !pMap.has(finalRootId)) {
      finalRootId = pickDefaultRootId(persons, relationships) ?? null
    }

    let calculatedRoots: Person[] = []
    if (finalRootId && pMap.has(finalRootId)) {
      calculatedRoots = [pMap.get(finalRootId)!]
    }

    return {
      personsMap: pMap,
      roots: calculatedRoots,
      defaultRootId: finalRootId
    }
  }, [persons, relationships, rootId])

  const activeRootId = resolveRootId(rootId, personsMap, defaultRootId)

  // Restore the root picked earlier whenever the URL names none: on the first
  // render and after a client navigation from a `?rootId=` link.
  useEffect(() => {
    try {
      const action = savedRootAction(
        searchParams.get('rootId'),
        rootId,
        localStorage.getItem(ROOT_STORAGE_KEY),
        (id) => personsMap.has(id)
      )
      if (action && 'restore' in action) setRootId(action.restore)
      else if (action) localStorage.removeItem(ROOT_STORAGE_KEY)
    } catch (e) {
      console.warn('Failed to read from localStorage:', e)
    }
  }, [rootId, personsMap, searchParams, setRootId])

  return (
    <>
      {/* The list scrolls with the page, so its generation headings can stick. */}
      <main
        data-fill-window={currentView === 'list' ? undefined : ''}
        className={`flex flex-1 flex-col bg-canvas ${currentView === 'list' ? '' : 'min-h-0 overflow-auto'}`}>
        {currentView !== 'list' && persons.length > 0 && activeRootId && (
          <div className='relative z-20 mx-auto flex w-full max-w-7xl flex-col flex-wrap items-center gap-4 px-4 pt-6 pb-2 sm:flex-row sm:justify-between sm:px-6 lg:px-8'>
            <RootSelector persons={persons} currentRootId={activeRootId} />
            <div
              id='tree-toolbar-portal'
              className='flex max-w-full flex-wrap items-center justify-center gap-2'
            />
          </div>
        )}

        {currentView === 'list' && (
          <div className='relative z-10 mx-auto w-full max-w-7xl px-4 pt-3 pb-8 sm:px-6 sm:pt-6 lg:px-8'>
            <MemberList
              initialPersons={persons}
              relationships={relationships}
              canEdit={canEdit}
            />
          </div>
        )}

        <div className='relative z-10 min-h-0 w-full flex-1'>
          {currentView === 'tree' && (
            <FamilyTree
              personsMap={personsMap}
              relationships={relationships}
              roots={roots}
              canEdit={canEdit}
            />
          )}
          {currentView === 'mindmap' && (
            <MindmapTree
              personsMap={personsMap}
              relationships={relationships}
              roots={roots}
              canEdit={canEdit}
            />
          )}
          {currentView === 'bubble' && (
            <BubbleMapTree
              personsMap={personsMap}
              relationships={relationships}
              roots={roots}
              canEdit={canEdit}
            />
          )}
        </div>
      </main>
    </>
  )
}
