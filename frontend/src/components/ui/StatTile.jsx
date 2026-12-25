import { num } from '../../lib/format'
import { AnimatedNumber } from './AnimatedNumber'
import { Card } from './Card'
import { ProgressBar } from './Progress'

/**
 * Key number card: label with an identity dot, big animated value, and an optional meter vs target.
 * Values use the UI sans (Inter) with proportional figures.
 */
export function StatTile({ label, value, unit, target, color = '#ffffff', icon: Icon, format, footer, className }) {
  return (
    <Card as="div" interactive className={className}>
      <div className="flex items-center justify-between gap-2 text-sm text-ink-2">
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: color, boxShadow: `0 0 10px ${color}` }} aria-hidden />
          {label}
        </span>
        {Icon && <Icon className="size-4 text-ink-3" aria-hidden />}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <AnimatedNumber value={value} format={format} className="text-3xl font-semibold tracking-tight text-ink-1" />
        {unit && <span className="text-sm text-ink-2">{unit}</span>}
      </div>
      {target != null && (
        <>
          <ProgressBar value={value} max={target} color={color} className="mt-3" label={`${label} vs target`} />
          <p className="mt-1.5 text-xs text-ink-2">
            of {num(target)} {unit}
          </p>
        </>
      )}
      {footer}
    </Card>
  )
}
