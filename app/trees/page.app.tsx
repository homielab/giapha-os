import config from '@/app/config'
import StartScreen from '@/components/sources/StartScreen'

// The app's start screen: choose where the family tree lives, and "My family trees".
export default function TreesPage() {
  return <StartScreen siteName={config.siteName} />
}
