import { FileQuestionIcon } from '@homielab/vui-react/icons'
import Link from 'next/link'

import T from '@/components/layout/T'

export default function NotFound() {
  return (
    <main className='flex min-h-screen flex-col items-center justify-center bg-canvas p-4'>
      <div className='vui-card w-full max-w-md p-8 text-center'>
        <div className='mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary'>
          <FileQuestionIcon className='size-7' aria-hidden='true' />
        </div>
        <h1 className='mb-2 font-display text-title font-semibold text-ink'>
          <T k='notFoundTitle' />
        </h1>
        <p className='text-sm text-ink-muted'>
          <T k='notFoundDescription' />
        </p>
        <div className='mt-6 flex flex-wrap justify-center gap-3'>
          <Link href='/dashboard' className='vui-btn' data-variant='primary'>
            <T k='dashboard' />
          </Link>
          <Link href='/' className='vui-btn' data-variant='secondary'>
            <T k='home' />
          </Link>
        </div>
      </div>
    </main>
  )
}
