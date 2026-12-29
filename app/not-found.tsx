import { Card } from '@homielab/vui-react/card'
import { FileQuestionIcon } from '@homielab/vui-react/icons'
import { buttonProps } from '@homielab/vui-react/vui'
import Link from 'next/link'

import T from '@/components/layout/T'

export default function NotFound() {
  return (
    <main className='flex min-h-screen flex-col items-center justify-center bg-canvas p-4'>
      <Card role='none' className='w-full max-w-md text-center *:block *:p-8'>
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
          <Link href='/dashboard' {...buttonProps()}>
            <T k='dashboard' />
          </Link>
          <Link href='/' {...buttonProps({ variant: 'secondary' })}>
            <T k='home' />
          </Link>
        </div>
      </Card>
    </main>
  )
}
