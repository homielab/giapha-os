import UsersView from '@/components/admin/UsersView'
import T from '@/components/layout/T'
import { pageMetadata } from '@/lib/pageMetadata'

export const generateMetadata = pageMetadata('/dashboard/users')

// The page loads and changes the accounts in the browser (components/admin/UsersView.tsx).
export default function AdminUsersPage() {
  return (
    <main className='flex w-full flex-1 flex-col overflow-auto pt-8'>
      <div className='mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-8'>
        <div className='mb-8 flex flex-col items-start justify-between sm:flex-row sm:items-center'>
          <div>
            <h1 className='font-display text-title font-semibold text-ink'>
              <T k='manageUsers' />
            </h1>
            <p className='mt-2 text-sm text-ink-muted'>
              <T k='manageUsersDescription' />
            </p>
          </div>
        </div>
        <UsersView />
      </div>
    </main>
  )
}
