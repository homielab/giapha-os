import BottomBar from '@/components/layout/BottomBar'
import DashboardHeader from '@/components/layout/DashboardHeader'
import Footer from '@/components/layout/Footer'

/**
 * Header, page, footer and (on phones) the fixed bottom bar of every dashboard screen;
 * the providers sit above it. The frame leaves `--bottom-bar` of space at the bottom for
 * the bar, and a page whose `<main>` carries `data-fill-window` (the tree views) gets
 * exactly the window's height and no footer, so the drawing scrolls inside it.
 */
export default function DashboardFrame({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <div className='group/frame flex min-h-screen flex-col bg-canvas pb-(--bottom-bar) font-sans text-ink has-[main[data-fill-window]]:h-dvh has-[main[data-fill-window]]:min-h-0 print:h-auto! print:bg-transparent print:pb-0 [&:has(main[data-fill-window])>*]:min-h-0'>
      <DashboardHeader />
      {children}
      <Footer className='mt-auto border-t border-line bg-raised group-has-[main[data-fill-window]]/frame:hidden' />
      <BottomBar />
    </div>
  )
}
