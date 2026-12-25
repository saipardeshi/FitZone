import clsx from 'clsx'
import { LoaderCircle } from 'lucide-react'
import { motion } from 'motion/react'

const VARIANTS = {
  primary:
    'bg-lime text-bg font-semibold shadow-[0_10px_28px_-10px_rgb(255_255_255/0.35)] hover:bg-[#e5e5e5] active:bg-lime-deep',
  orange: 'bg-orange text-bg font-semibold shadow-[0_10px_28px_-10px_rgb(255_255_255/0.25)] hover:bg-[#ffffff]',
  secondary: 'glass text-ink-1 hover:border-line-strong hover:bg-white/[0.06]',
  ghost: 'text-ink-2 hover:text-ink-1 hover:bg-white/[0.06]',
  danger: 'border border-critical/40 bg-critical/15 text-ink-1 hover:bg-critical/25',
}

// Small sizes grow on phones (below 640px) so fingers can hit them.
const SIZES = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-sm sm:h-8',
  md: 'h-11 gap-2 rounded-xl px-4 text-sm sm:h-10',
  lg: 'h-12 gap-2 rounded-2xl px-5 text-base',
  icon: 'size-11 rounded-xl sm:size-10',
  'icon-sm': 'size-10 rounded-lg sm:size-8',
}

/** Button with press feedback. `icon` is a lucide component shown before the label. */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  type = 'button',
  className,
  children,
  disabled,
  ...props
}) {
  return (
    <motion.button
      type={type}
      whileTap={{ scale: 0.96 }}
      disabled={disabled || loading}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition-colors select-none disabled:pointer-events-none disabled:opacity-45',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="size-4 shrink-0 animate-spin" aria-hidden />
      ) : (
        Icon && <Icon className={size === 'lg' ? 'size-5 shrink-0' : 'size-4 shrink-0'} aria-hidden />
      )}
      {children}
    </motion.button>
  )
}

/** Square icon-only button; `label` is read by screen readers and shown as a tooltip. */
export function IconButton({ label, icon, variant = 'ghost', size = 'icon', ...props }) {
  return <Button variant={variant} size={size} icon={icon} aria-label={label} title={label} {...props} />
}
