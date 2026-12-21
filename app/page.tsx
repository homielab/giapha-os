import Footer from '@/components/Footer'
import JsonLd from '@/components/JsonLd'
import LandingHero from '@/components/LandingHero'
import LanguageSwitcher from '@/components/LanguageSwitcher'
import { Lotus } from '@/components/ui/lotus'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { getServerTranslations } from '@/lib/i18n/server'
import { websiteJsonLd } from '@/lib/jsonLd'
import { publicPageMetadata } from '@/lib/metadata'

import config from './config'

export async function generateMetadata() {
  const { t, locale } = await getServerTranslations()
  return publicPageMetadata({
    description: t('landingDescription'),
    path: '/',
    locale
  })
}

export default async function HomePage() {
  const { t, locale } = await getServerTranslations()
  return (
    <div className='relative flex min-h-screen flex-col overflow-hidden bg-canvas'>
      <JsonLd
        data={websiteJsonLd({ description: t('landingDescription'), locale })}
      />
      {/* The one bold element: a lotus bleeding off the top right corner,
          beside the hero text, never under it. */}
      <Lotus
        animate
        className='pointer-events-none absolute top-0 right-0 w-[520px] max-w-none translate-x-[45%] -translate-y-[40%] lg:w-[820px] lg:translate-x-[35%] lg:-translate-y-[10%]'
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
