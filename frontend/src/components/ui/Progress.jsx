import clsx from 'clsx'
import { motion } from 'motion/react'
import { useId } from 'react'
import { clamp01, toNumber } from '../../lib/format'

const EASE = [0.16, 1, 0.3, 1]

/**
 * Circular meter with a soft glow, e.g. calories eaten vs target.
 * Fills to 100% at most; the centre content (children) says what the number is.
 */
export function ProgressRing({ value, max, size = 168, stroke = 12, color = '#ffffff', label, children, className }) {
  const gradientId = `ring-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const fraction = toNumber(max) > 0 ? clamp01(toNumber(value) / toNumber(max)) : 0
  const radius = (size - stroke) / 2
  const centre = size / 2

  return (
    <div
      className={clsx('relative shrink-0', className)}
      style={{ width: size, height: size }}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(toNumber(max))}
      aria-valuenow={Math.round(toNumber(value))}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.75" />
            <stop offset="100%" stopColor={color} />
          </linearGradient>
        </defs>
        {/* Track with an inset look */}
        <circle cx={centre} cy={centre} r={radius} fill="none" stroke="rgb(255 255 255 / 0.06)" strokeWidth={stroke} />
        <circle
          cx={centre}
          cy={centre}
          r={radius - stroke / 2}
          fill="none"
          stroke="rgb(0 0 0 / 0.35)"
          strokeWidth="1"
        />
        <motion.circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: fraction, opacity: fraction > 0 ? 1 : 0 }}
          transition={{ duration: 1.3, ease: EASE }}
          style={{ filter: `drop-shadow(0 0 ${stroke * 0.6}px ${color}66)` }}
        />
      </svg>
      <div className="absolute inset-0 grid grid-cols-1 place-items-center text-center">{children}</div>
    </div>
  )
}

/** Thin horizontal meter. */
export function ProgressBar({ value, max, color = '#ffffff', height = 6, label, className }) {
  const fraction = toNumber(max) > 0 ? clamp01(toNumber(value) / toNumber(max)) : 0
  return (
    <div
      className={clsx('w-full overflow-hidden rounded-full bg-white/[0.07]', className)}
      style={{ height }}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(toNumber(max))}
      aria-valuenow={Math.round(toNumber(value))}
    >
      <motion.div
        className="h-full rounded-full"
        style={{ background: color, boxShadow: `0 0 12px ${color}55` }}
        initial={{ width: 0 }}
        animate={{ width: `${fraction * 100}%` }}
        transition={{ duration: 1, ease: EASE }}
      />
    </div>
  )
}
