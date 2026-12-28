import DataView from '@/components/data/DataView'
import T from '@/components/layout/T'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/data')

// The page loads and writes its data in the browser (components/data/DataView.tsx).
export default function DataManagementPage() {
  return (
    <main className='flex w-full flex-1 flex-col overflow-auto pt-8'>
      <div className='mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8'>
        <div className='mb-6 flex flex-col items-start justify-between sm:flex-row sm:items-center'>
          <div>
            <h1 className='font-display text-title font-semibold text-ink'>
              <T k='backupTitle' />
            </h1>
            <p className='mt-2 max-w-2xl text-sm text-ink-muted'>
              <T k='backupDescription' />
            </p>
          </div>
        </div>

        <DataView />
      </div>
    </main>
  )
}
