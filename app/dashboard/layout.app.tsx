import config from '@/app/config'
import AppDashboard from '@/lib/app/AppDashboard'

// The app's dashboard layout: no sign-in, the data source is opened in the browser.
export default function DashboardLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <AppDashboard siteName={config.siteName} shortName={config.shortName}>
      {children}
    </AppDashboard>
  )
}
