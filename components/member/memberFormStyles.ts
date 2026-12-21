import { Variants } from 'framer-motion'

export const inputClasses =
  'bg-raised text-ink placeholder-ink-muted block w-full rounded-lg border border-line-strong  focus:border-primary focus:ring-2 focus:ring-focus focus:bg-raised text-sm px-4 py-3 transition outline-none!'

export const formSectionVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 300, damping: 24 }
  }
}
