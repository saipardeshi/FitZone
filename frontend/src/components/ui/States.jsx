import clsx from 'clsx'
import { RefreshCw, TriangleAlert } from 'lucide-react'
import { Button } from './Button'

/** Loading placeholder block. */
export function Skeleton({ className }) {
  return <div className={clsx('skeleton', className)} aria-hidden />
}

/** Friendly "nothing here yet" message with an optional action. */
export function EmptyState({ icon: Icon, title, text, action, className }) {
  return (
    <div className={clsx('flex flex-col items-center justify-center px-4 py-8 text-center', className)}>
      {Icon && (
        <span className="mb-3 grid grid-cols-1 size-12 place-items-center rounded-2xl border border-line bg-white/[0.04]">
          <Icon className="size-6 text-ink-2" aria-hidden />
        </span>
      )}
      <p className="font-medium text-ink-1">{title}</p>
      {text && <p className="mt-1 max-w-xs text-sm text-ink-2">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/** Error message with a retry button. */
export function ErrorState({ error, onRetry, className, compact = false }) {
  return (
    <div
      role="alert"
      className={clsx(
        'flex items-start gap-3 rounded-2xl border border-critical/30 bg-critical/[0.08] text-sm',
        compact ? 'p-3' : 'p-4',
        className,
      )}
    >
      <TriangleAlert className="mt-0.5 size-[18px] shrink-0 text-critical" aria-label="Error" />
      <div className="flex-1">
        <p className="text-ink-1">{error?.message ?? 'Something went wrong.'}</p>
        {onRetry && (
          <Button variant="ghost" size="sm" icon={RefreshCw} onClick={onRetry} className="-ml-3 mt-1">
            Try again
          </Button>
        )}
      </div>
    </div>
  )
}

/** Status line: coloured icon + text label (status is never shown by colour alone). */
export function StatusBadge({ icon: Icon, color, children, className }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-ink-1',
        className,
      )}
    >
      {Icon && <Icon className="size-3.5" style={{ color }} aria-hidden />}
      {children}
    </span>
  )
}
