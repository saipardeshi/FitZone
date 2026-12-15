import { motion } from 'motion/react'
import { useId } from 'react'

/**
 * Loading screen: a glowing dumbbell that lifts and turns.
 * (2D version; step 3 swaps in a real 3D model and keeps this as the low-end fallback.)
 */
export function DumbbellLoader({ label = 'Loading', fullScreen = false }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const plateId = `loader-plate-${uid}`
  const barId = `loader-bar-${uid}`
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        fullScreen
          ? 'fixed inset-0 z-40 grid place-items-center bg-bg'
          : 'grid min-h-[50vh] place-items-center'
      }
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative">
          <div className="absolute inset-0 -z-10 rounded-full bg-lime/20 blur-3xl" aria-hidden />
          <motion.svg
            width="132"
            height="72"
            viewBox="0 0 132 72"
            aria-hidden
            animate={{ y: [6, -10, 6], rotate: [-8, 8, -8] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <defs>
              <linearGradient id={plateId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#3a3a46" />
                <stop offset="1" stopColor="#15151c" />
              </linearGradient>
              <linearGradient id={barId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e4ff8f" />
                <stop offset="1" stopColor="#9fd41a" />
              </linearGradient>
            </defs>
            <rect x="30" y="32" width="72" height="8" rx="4" fill={`url(#${barId})`} />
            {[
              [8, 10, 52],
              [22, 18, 36],
              [102, 18, 36],
              [112, 10, 52],
            ].map(([x, y, h]) => (
              <rect key={x} x={x} y={y} width="12" height={h} rx="4" fill={`url(#${plateId})`} stroke="#ffffff22" />
            ))}
          </motion.svg>
          <motion.div
            className="mx-auto mt-3 h-2 w-20 rounded-full bg-black/60 blur-sm"
            animate={{ scaleX: [1, 0.7, 1], opacity: [0.7, 0.4, 0.7] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden
          />
        </div>
        <p className="font-display-tight text-sm tracking-[0.3em] text-ink-2">{label}…</p>
      </div>
    </div>
  )
}
