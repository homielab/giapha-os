'use client'

import { Card } from '@homielab/vui-react/card'
import {
  ArrowRightIcon,
  NetworkIcon,
  ShieldCheckIcon,
  UsersIcon
} from '@homielab/vui-react/icons'
import { Lotus } from '@homielab/vui-react/lotus'
import { buttonProps, cx } from '@homielab/vui-react/vui'
import Image from 'next/image'
import Link from 'next/link'

import { PLATFORM_NAMES, STORE_LABELS } from '@/components/sources/AppDownloads'
import { appDownloads } from '@/lib/appLinks'
import { useI18n } from '@/lib/i18n/useI18n'

const REPO_DOCS = 'https://github.com/homielab/giapha-os/blob/main/docs'
const INSTALL_GUIDE = {
  vi: `${REPO_DOCS}/vi/cai-dat.md`,
  en: `${REPO_DOCS}/en/install.md`
}

/** The picture of the sample family's tree, as saved in `public/landing/`. */
const TREE = { width: 1312, height: 800 }
const TREE_SIZES = '(min-width: 1024px) 640px, 100vw'

const order = (n: number) => ({ '--enter-order': n }) as React.CSSProperties

const ctaLink = buttonProps({ size: 'lg' })
const installLink = buttonProps({ variant: 'secondary', size: 'lg' })

interface LandingHeroProps {
  siteName: string
}

/**
 * The page that presents the software, shown on the demo site only: what it is, the way
 * into the demo, the install guide, three benefits and the app beside the web. Every
 * section spans the same width.
 */
export default function LandingHero({ siteName }: LandingHeroProps) {
  const { t, locale } = useI18n()
  const features = [
    {
      icon: UsersIcon,
      title: t('featureMembers'),
      text: t('featureMembersDescription')
    },
    {
      icon: NetworkIcon,
      title: t('featureTree'),
      text: t('featureTreeDescription')
    },
    {
      icon: ShieldCheckIcon,
      title: t('featureSecurity'),
      text: t('featureSecurityDescription')
    }
  ]
  // Only where the app can be had today: no "coming soon" rows here.
  const downloads = appDownloads().filter(({ links }) => links.length > 0)

  return (
    <div className='w-full max-w-6xl space-y-12 lg:space-y-20'>
      <section className='grid items-center gap-8 lg:grid-cols-[4fr_5fr] lg:gap-12'>
        <div className='flex flex-col items-start gap-5'>
          <h1 className='enter font-display text-display font-semibold text-ink sm:text-display-xl'>
            {siteName}
          </h1>
          <p
            className='enter max-w-xl text-body-lg text-ink-muted'
            style={order(1)}>
            {t('landingLead')}
          </p>
          <div
            className='enter flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap'
            style={order(2)}>
            <Link
              href='/login'
              {...ctaLink}
              className={cx(ctaLink.className, 'whitespace-nowrap')}>
              {t('landingCta')}
              <ArrowRightIcon className='size-5' aria-hidden='true' />
            </Link>
            <a
              href={INSTALL_GUIDE[locale]}
              target='_blank'
              rel='noreferrer'
              {...installLink}
              className={cx(installLink.className, 'whitespace-nowrap')}>
              {t('landingInstall')}
            </a>
          </div>
        </div>

        <div className='enter relative' style={order(3)}>
          {/* The one ornament: behind the picture and off the page's edge, small enough
              to stay clear of the controls above and the cards below */}
          <Lotus
            animate
            className='pointer-events-none absolute top-1/2 right-0 -z-10 w-[70%] max-w-none translate-x-[45%] -translate-y-1/2 lg:w-[78%]'
          />
          <Card role='none' className='overflow-hidden *:block *:p-0'>
            <Image
              src='/landing/tree-light.webp'
              alt={t('landingTreeAlt')}
              {...TREE}
              sizes={TREE_SIZES}
              priority
              className='h-auto w-full dark:hidden'
            />
            <Image
              src='/landing/tree-dark.webp'
              alt={t('landingTreeAlt')}
              {...TREE}
              sizes={TREE_SIZES}
              className='hidden h-auto w-full dark:block'
            />
          </Card>
        </div>
      </section>

      <ul className='grid grid-cols-1 gap-4 md:grid-cols-3'>
        {features.map(({ icon: Icon, title, text }) => (
          <li key={title}>
            <Card role='none' className='h-full *:items-start *:gap-3 *:p-6'>
              <Icon className='size-6 text-ink-muted' aria-hidden='true' />
              <h2 className='font-display text-heading font-semibold text-ink'>
                {title}
              </h2>
              <p className='text-sm leading-relaxed text-ink-muted'>{text}</p>
            </Card>
          </li>
        ))}
      </ul>

      <section className='space-y-4'>
        <h2 className='font-display text-heading font-semibold text-ink'>
          {t('twoWaysTitle')}
        </h2>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
          <Card role='none' className='*:p-6'>
            <h3 className='font-medium text-ink'>{t('compareWeb')}</h3>
            <p className='text-sm leading-relaxed text-ink-muted'>
              {t('landingWebText')}
            </p>
          </Card>
          <Card role='none' className='*:p-6'>
            <h3 className='font-medium text-ink'>{t('compareApp')}</h3>
            <p className='text-sm leading-relaxed text-ink-muted'>
              {t('landingAppText', { devices: t('appDevices') })}
            </p>
            {downloads.length > 0 && (
              <ul className='space-y-1 pt-1 text-sm'>
                {downloads.map(({ platform, links }) => (
                  <li
                    key={platform}
                    className='flex flex-wrap items-center gap-x-4 gap-y-1'>
                    <span className='font-medium text-ink'>
                      {PLATFORM_NAMES[platform]}
                    </span>
                    {links.map(({ store, href }) => (
                      <a
                        key={store}
                        href={href}
                        target='_blank'
                        rel='noreferrer'
                        className='font-medium text-primary hover:underline'>
                        {t(STORE_LABELS[store])}
                      </a>
                    ))}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <Link
          href='/about'
          className='inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline'>
          {t('landingCompareLink')}
          <ArrowRightIcon className='size-4' aria-hidden='true' />
        </Link>
      </section>
    </div>
  )
}
