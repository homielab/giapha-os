'use client'

import { Button } from '@homielab/vui-react/button'
import { Trash2Icon } from '@homielab/vui-react/icons'
import Image from 'next/image'

import DefaultAvatar from '@/components/member/DefaultAvatar'
import { EnrichedRelationship } from '@/components/relationship/relationshipTypes'
import { useAvatarUrl } from '@/context/AvatarUrlContext'
import { useI18n } from '@/lib/i18n/useI18n'
import { divorceLabel } from '@/utils/divorceLabel'
import { sortRelationshipGroup } from '@/utils/relationshipOrder'
import { getAvatarBg } from '@/utils/styleHelpers'

interface RelationshipListProps {
  relationships: EnrichedRelationship[]
  isAdmin: boolean
  canEdit: boolean
  onPersonClick: (id: string) => void
  onDelete: (relId: string) => void
  /** Records the divorce of a marriage, or changes what is recorded. */
  onEditDivorce: (marriage: EnrichedRelationship) => void
}

const GROUP_ORDER = ['parent', 'spouse', 'child', 'child_in_law'] as const

export default function RelationshipList({
  relationships,
  isAdmin,
  canEdit,
  onPersonClick,
  onDelete,
  onEditDivorce
}: RelationshipListProps) {
  const avatarUrl = useAvatarUrl()
  const { t } = useI18n()

  const groupByType = (type: (typeof GROUP_ORDER)[number]) =>
    sortRelationshipGroup(
      type,
      relationships.filter((r) => r.direction === type)
    )

  return (
    <>
      {/* List Sections */}
      {GROUP_ORDER.map((group) => {
        const items = groupByType(group)
        let title = ''
        if (group === 'parent') title = t('relationParent')
        if (group === 'spouse') title = t('relationSpouse')
        if (group === 'child') title = t('relationChildren')
        if (group === 'child_in_law') title = t('relationInLawChildren')

        if (items.length === 0 && !isAdmin) return null

        return (
          <div key={group} className='border-b border-line pb-4 last:border-0'>
            <h3 className='mb-3 flex items-center justify-between text-base font-semibold text-ink'>
              {title}
            </h3>
            {items.length > 0 ? (
              <ul className='space-y-3'>
                {items.map((rel) => (
                  <li
                    key={rel.id}
                    className='group flex items-center justify-between'>
                    <button
                      type='button'
                      onClick={() => onPersonClick(rel.targetPerson.id)}
                      className='-mx-2.5 flex flex-1 items-center gap-3 rounded-lg p-2.5 text-left transition-colors duration-200 hover:bg-fill'>
                      <div
                        className={`flex size-8 items-center justify-center overflow-hidden rounded-full text-sm text-canvas ${getAvatarBg(rel.targetPerson.gender)}`}>
                        {avatarUrl(rel.targetPerson.avatar_url) ? (
                          <Image
                            unoptimized
                            src={avatarUrl(rel.targetPerson.avatar_url)!}
                            alt=''
                            className='h-full w-full object-cover'
                            width={32}
                            height={32}
                          />
                        ) : (
                          <DefaultAvatar
                            gender={rel.targetPerson.gender}
                            size={32}
                          />
                        )}
                      </div>
                      <div className='flex flex-col'>
                        <span className='text-sm font-medium text-ink'>
                          {rel.targetPerson.full_name}
                        </span>
                        {rel.note && (
                          <span className='mt-0.5 text-sm text-ink-muted'>
                            ({rel.note})
                          </span>
                        )}
                        {rel.type === 'adopted_child' && (
                          <span className='mt-0.5 text-sm text-ink-muted'>
                            ({t('adoptedChild')})
                          </span>
                        )}
                        {rel.divorced && (
                          <span className='mt-0.5 text-sm text-ink-muted'>
                            {divorceLabel(rel.divorceYear, t)}
                          </span>
                        )}
                      </div>
                    </button>
                    {canEdit && rel.direction === 'spouse' && (
                      <Button
                        variant='quiet'
                        size='sm'
                        className='ml-2 shrink-0 print:hidden'
                        aria-label={t('divorceFrom', {
                          name: rel.targetPerson.full_name
                        })}
                        onClick={() => onEditDivorce(rel)}>
                        {t('divorce')}
                      </Button>
                    )}
                    {canEdit && rel.direction !== 'child_in_law' && (
                      <button
                        type='button'
                        onClick={() => onDelete(rel.id)}
                        className='ml-2 flex items-center justify-center rounded-md p-2 text-ink-muted transition-colors hover:bg-danger-soft hover:text-danger sm:p-2.5 print:hidden'
                        title={t('deleteRelationship')}
                        aria-label={t('deleteRelationship')}>
                        <Trash2Icon className='size-4' aria-hidden='true' />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className='text-sm text-ink-muted italic'>
                {t('noFamilyInfo')}
              </p>
            )}
          </div>
        )
      })}
    </>
  )
}
