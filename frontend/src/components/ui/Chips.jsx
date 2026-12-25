import clsx from 'clsx'
import { motion } from 'motion/react'

/**
 * Toggle chips for picking one or several options ({id, label, icon?, color?}).
 * Single mode: value is an id. Multiple mode: value is an array of ids.
 */
export function ChipGroup({ options, value, onChange, multiple = false, label, className, size = 'md' }) {
  const selected = multiple ? value : [value]

  const toggle = (id) => {
    if (!multiple) return onChange(id)
    onChange(selected.includes(id) ? selected.filter((v) => v !== id) : [...selected, id])
  }

  return (
    <div role="group" aria-label={label} className={clsx('flex flex-wrap gap-2', className)}>
      {options.map((option) => {
        const active = selected.includes(option.id)
        const Icon = option.icon
        return (
          <motion.button
            key={option.id}
            type="button"
            aria-pressed={active}
            whileTap={{ scale: 0.94 }}
            onClick={() => toggle(option.id)}
            className={clsx(
              'inline-flex items-center gap-1.5 rounded-full border transition-colors',
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm',
              active
                ? 'border-lime/60 bg-lime/[0.14] text-ink-1 shadow-[0_0_18px_-6px_rgb(255_255_255/0.35)]'
                : 'border-line bg-white/[0.03] text-ink-2 hover:border-line-strong hover:text-ink-1',
            )}
          >
            {option.color && <span className="size-2 rounded-full" style={{ background: option.color }} aria-hidden />}
            {Icon && <Icon className={clsx('size-4', active ? 'text-lime' : '')} aria-hidden />}
            {option.label}
          </motion.button>
        )
      })}
    </div>
  )
}

/** Segmented control (e.g. Week | Month) with a sliding highlight. */
export function Segmented({ options, value, onChange, label, layoutId = 'segmented' }) {
  return (
    <div role="tablist" aria-label={label} className="glass inline-flex rounded-full p-1">
      {options.map((option) => {
        const active = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.id)}
            className={clsx(
              'relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
              active ? 'text-bg' : 'text-ink-2 hover:text-ink-1',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full bg-lime"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
