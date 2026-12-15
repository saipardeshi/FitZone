import clsx from 'clsx'
import { motion } from 'motion/react'

/** Glass panel. `interactive` adds a gentle lift on hover. */
export function Card({ className, children, interactive = false, as = 'section', ...props }) {
  const Tag = as === 'div' ? motion.div : motion.section
  return (
    <Tag
      whileHover={interactive ? { y: -3 } : undefined}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className={clsx('glass relative rounded-3xl p-4 sm:p-5', className)}
      {...props}
    >
      {children}
    </Tag>
  )
}

/** Card title row: condensed display heading, optional icon, subtitle and a right-side action. */
export function CardHeader({ title, subtitle, icon: Icon, action, className }) {
  return (
    <div className={clsx('mb-4 flex items-start justify-between gap-3', className)}>
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span className="grid grid-cols-1 size-9 shrink-0 place-items-center rounded-xl border border-line bg-white/[0.04]">
            <Icon className="size-[18px] text-lime" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-display-tight truncate text-xl tracking-wide">{title}</h2>
          {subtitle && <p className="mt-0.5 truncate text-sm text-ink-2">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
    </div>
  )
}
