// Placeholders with the size and place of the real member view, so nothing
// moves when the data arrives.

import { Card } from '@homielab/vui-react/card'
import { Skeleton } from '@homielab/vui-react/skeleton'

/** The whole member view while the member loads (dialog). */
export function MemberDetailSkeleton({ label }: { label: string }) {
  return (
    <div role='status' className='flex-1 overflow-hidden bg-canvas'>
      <span className='sr-only'>{label}</span>
      {/* Cover and avatar, as MemberDetailCover */}
      <div className='relative h-16 bg-ink/5 sm:h-36' aria-hidden='true'>
        <Skeleton
          shape='circle'
          className='absolute -bottom-12 left-6 size-24 border-4 border-raised sm:-bottom-16 sm:left-8 sm:size-32 sm:border-[6px]'
        />
      </div>
      <div className='px-6 pt-16 pb-8 sm:px-8 sm:pt-20' aria-hidden='true'>
        {/* Name, as MemberNameHeader */}
        <Skeleton className='h-8 w-64 max-w-full sm:h-9' />
        {/* Birth, death and age cards, as MemberInfoCards */}
        <div className='mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3'>
          {[0, 1, 2].map((i) => (
            <CardSkeleton key={i} />
          ))}
          <DescendantsSkeleton />
        </div>
        <div className='mt-8 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-3'>
          <div className='space-y-4 lg:col-span-2'>
            <Skeleton className='h-6 w-32' />
            <Card className='*:block *:p-4 sm:*:p-6'>
              <FamilySkeleton />
            </Card>
          </div>
          <Card className='h-40' />
        </div>
      </div>
    </div>
  )
}

function CardSkeleton() {
  return (
    <Card className='*:block *:p-4'>
      <Skeleton className='h-4 w-20' />
      <Skeleton className='mt-3 h-4 w-28' />
      <Skeleton className='mt-3 h-6 w-36' />
    </Card>
  )
}

/** The descendants card while the family counts load. */
export function DescendantsSkeleton() {
  return (
    <Card
      className='*:block *:p-4 sm:col-span-2 md:col-span-3'
      aria-hidden='true'>
      <Skeleton className='mb-3 h-5 w-24' />
      <div className='grid grid-cols-1 gap-3 sm:grid-cols-3'>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className='h-20' />
        ))}
      </div>
    </Card>
  )
}

/** A few relative rows while the family list loads. */
export function FamilySkeleton() {
  return (
    <div className='space-y-4' aria-hidden='true'>
      {[0, 1, 2].map((i) => (
        <div key={i} className='flex items-center gap-3'>
          <Skeleton shape='circle' className='size-10' />
          <div className='flex-1 space-y-2'>
            <Skeleton className='h-4 w-40 max-w-full' />
            <Skeleton className='h-3.5 w-24' />
          </div>
        </div>
      ))}
    </div>
  )
}
