import DashboardHeader from '@/components/DashboardHeader'
import Footer from '@/components/Footer'

/** Header, page and footer of every dashboard screen; the providers sit above it. */
export default function DashboardFrame({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <div className='flex min-h-screen flex-col bg-canvas font-sans text-ink print:bg-transparent'>
      <DashboardHeader />
      {children}
      <Footer
        className='mt-auto border-t border-line bg-raised'
        showDisclaimer={true}
      />
    </div>
  )
}
