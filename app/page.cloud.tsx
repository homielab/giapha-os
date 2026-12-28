import { headers } from 'next/headers'

import FamilyFront from '@/components/home/FamilyFront'
import LandingHero from '@/components/home/LandingHero'
import Footer from '@/components/layout/Footer'
import JsonLd from '@/components/layout/JsonLd'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { Lotus } from '@/components/ui/lotus'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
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
    <div className='relative flex min-h-screen flex-col overflow-hidden bg-canvas'>
      <JsonLd
        data={websiteJsonLd({ description: t('landingDescription'), locale })}
      />
      {/* The one bold element: a lotus bleeding off an edge, never under the
          hero text or the top controls. Phones: 120vw, cut to a band between
          the top bar and the heading. Wider screens: off the right edge. */}
      <div
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-20 h-48 overflow-hidden md:hidden'>
        <Lotus
          animate
          className='absolute top-1/2 left-1/2 w-[120vw] max-w-none -translate-x-1/2 -translate-y-1/2'
        />
      </div>
      <Lotus
        animate
        className='pointer-events-none absolute top-0 right-0 hidden w-[520px] max-w-none translate-x-[45%] -translate-y-[40%] md:block lg:w-[820px] lg:translate-x-[35%] lg:-translate-y-[10%]'
      />
      <div className='absolute top-6 right-6 z-20 flex items-center gap-2'>
        <LanguageSwitcher />
        <ThemeToggle
          data-size={undefined}
          toDarkLabel={t('themeToDark')}
          toLightLabel={t('themeToLight')}
        />
      </div>

      <main className='relative flex w-full flex-1 flex-col items-center justify-center px-4 pt-72 pb-20 md:py-32'>
        <LandingHero siteName={config.siteName} />
      </main>

      <Footer className='relative z-10' />
    </div>
  )
}
