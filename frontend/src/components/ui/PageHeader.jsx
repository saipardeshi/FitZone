import { motion } from 'motion/react'

/** Page title block: small eyebrow, big condensed title, subtitle, and actions on the right. */
export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
        {eyebrow && <p className="mb-1 text-xs font-medium tracking-[0.22em] text-lime uppercase">{eyebrow}</p>}
        <h1 className="font-display-tight text-[2.6rem] sm:text-6xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-ink-2 sm:text-base">{subtitle}</p>}
      </motion.div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
