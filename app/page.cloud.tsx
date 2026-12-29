import { ThemeToggle } from '@homielab/vui-react/theme-toggle'
import { headers } from 'next/headers'

import FamilyFront from '@/components/home/FamilyFront'
import LandingHero from '@/components/home/LandingHero'
import Footer from '@/components/layout/Footer'
import JsonLd from '@/components/layout/JsonLd'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { getUser } from '@/connectors/cloud/serverSession'
import { getServerTranslations } from '@/lib/i18n/server'
import { websiteJsonLd } from '@/lib/jsonLd'
import { publicPageMetadata } from '@/lib/metadata'

import config from './config'

/**
 * The demo site presents the software; every other site is a family's own and shows
 * only the family (`components/home/FamilyFront.tsx`).
 */
async function isDemoSite() {
  const requestHeaders = await headers()
  const host =
    requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host')
  return host?.split(':')[0] === config.demoDomain
}

export async function generateMetadata() {
  const { t, locale } = await getServerTranslations()
  return publicPageMetadata({
    description: t(
      (await isDemoSite()) ? 'landingDescription' : 'familySiteDescription'
    ),
    path: '/',
    locale
  })
}

export default async function HomePage() {
  const { t, locale } = await getServerTranslations()
  if (!(await isDemoSite())) {
    // Who is signed in, and nothing else: family data stays behind the login.
    const user = await getUser()
    return (
      <>
        <JsonLd
          data={websiteJsonLd({
            description: t('familySiteDescription'),
            locale
          })}
        />
        <FamilyFront
          siteName={config.siteName}
          sentence={t('familySiteDescription')}
          action={
            user
              ? { href: '/dashboard', label: t('enterFamilyTree') }
              : { href: '/login', label: t('login') }
          }
          aboutLabel={t('aboutSoftware')}
          themeLabels={{
            toDark: t('themeToDark'),
            toLight: t('themeToLight')
          }}
        />
      </>
    )
  }
  return (
    // `isolate`: the lotus sits at -z-10, behind every text and card of the page
    <div className='relative isolate flex min-h-dvh flex-col overflow-x-clip bg-canvas'>
      <JsonLd
        data={websiteJsonLd({ description: t('landingDescription'), locale })}
      />
      <div className='mx-auto flex w-full max-w-6xl items-center justify-end gap-2 px-4 pt-4 sm:px-6 sm:pt-6'>
        <LanguageSwitcher />
        <ThemeToggle
          data-size={undefined}
          toDarkLabel={t('themeToDark')}
          toLightLabel={t('themeToLight')}
        />
      </div>

      <main className='flex w-full flex-1 flex-col items-center px-4 pt-6 pb-16 sm:px-6 lg:pt-16'>
        <LandingHero siteName={config.siteName} />
      </main>

      <Footer />
    </div>
  )
}
