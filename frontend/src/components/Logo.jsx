import clsx from 'clsx'
import { useId } from 'react'

/** FitZone mark (dumbbell + bolt) with optional wordmark. Gradient ids are unique per instance. */
export function Logo({ withText = true, size = 34, className }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const bg = `logo-bg-${uid}`
  const bolt = `logo-bolt-${uid}`
  return (
    <span className={clsx('inline-flex items-center gap-2.5', className)}>
      <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
        <defs>
          <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#1c1c26" />
            <stop offset="1" stopColor="#0a0a0f" />
          </linearGradient>
          <linearGradient id={bolt} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e4ff8f" />
            <stop offset="1" stopColor="#c6ff3d" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" rx="120" fill={`url(#${bg})`} />
        <rect x="6" y="6" width="500" height="500" rx="114" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="6" />
        <g fill="#ff7a1a">
          <rect x="92" y="196" width="40" height="120" rx="14" />
          <rect x="380" y="196" width="40" height="120" rx="14" />
          <rect x="132" y="220" width="28" height="72" rx="10" />
          <rect x="352" y="220" width="28" height="72" rx="10" />
          <rect x="160" y="244" width="192" height="24" rx="12" fillOpacity="0.55" />
        </g>
        <path d="M286 92 L178 280 H250 L222 420 L338 222 H266 Z" fill={`url(#${bolt})`} />
      </svg>
      {withText && (
        <span className="font-display-tight text-2xl tracking-wider">
          Fit<span className="text-lime">Zone</span>
        </span>
      )}
    </span>
  )
}
