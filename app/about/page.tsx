import config from '@/app/config'
import AboutContent from '@/components/home/AboutContent'
import { IS_APP_BUILD } from '@/lib/buildTarget'

export default function AboutPage() {
  return <AboutContent siteName={config.siteName} twoWays={!IS_APP_BUILD} />
}
