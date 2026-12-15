import { Bed, HeartPulse } from 'lucide-react'
import { motion } from 'motion/react'
import { useId } from 'react'
import { BODY_PARTS, byId } from '../../lib/constants'

/**
 * 2D front/back body map. Muscle groups trained on the day glow lime.
 * Step 3 adds a rotating 3D model; this stays as the fallback for low-end phones.
 *
 * Each shape: [bodyPart | null, element, attributes]. null = neutral silhouette (head, hands...).
 */
const NEUTRAL = [
  [null, 'ellipse', { cx: 60, cy: 20, rx: 12, ry: 14 }],
  [null, 'rect', { x: 54, y: 32, width: 12, height: 10, rx: 4 }],
  [null, 'ellipse', { cx: 20, cy: 137, rx: 5, ry: 7 }],
  [null, 'ellipse', { cx: 100, cy: 137, rx: 5, ry: 7 }],
  [null, 'rect', { x: 42, y: 106, width: 36, height: 18, rx: 7 }],
  [null, 'ellipse', { cx: 50, cy: 246, rx: 8, ry: 4 }],
  [null, 'ellipse', { cx: 70, cy: 246, rx: 8, ry: 4 }],
]

const ARMS = [
  ['ARMS', 'rect', { x: 20, y: 64, width: 12, height: 31, rx: 6 }],
  ['ARMS', 'rect', { x: 88, y: 64, width: 12, height: 31, rx: 6 }],
  ['ARMS', 'rect', { x: 15, y: 98, width: 11, height: 32, rx: 5.5 }],
  ['ARMS', 'rect', { x: 94, y: 98, width: 11, height: 32, rx: 5.5 }],
]

const SHOULDERS = [
  ['SHOULDERS', 'ellipse', { cx: 34, cy: 54, rx: 10, ry: 11 }],
  ['SHOULDERS', 'ellipse', { cx: 86, cy: 54, rx: 10, ry: 11 }],
]

const FRONT = [
  ...NEUTRAL,
  ...SHOULDERS,
  ...ARMS,
  ['CHEST', 'rect', { x: 40, y: 45, width: 19, height: 21, rx: 6 }],
  ['CHEST', 'rect', { x: 61, y: 45, width: 19, height: 21, rx: 6 }],
  ['CORE', 'rect', { x: 47, y: 69, width: 12, height: 10, rx: 3 }],
  ['CORE', 'rect', { x: 61, y: 69, width: 12, height: 10, rx: 3 }],
  ['CORE', 'rect', { x: 47, y: 81, width: 12, height: 10, rx: 3 }],
  ['CORE', 'rect', { x: 61, y: 81, width: 12, height: 10, rx: 3 }],
  ['CORE', 'rect', { x: 47, y: 93, width: 12, height: 10, rx: 3 }],
  ['CORE', 'rect', { x: 61, y: 93, width: 12, height: 10, rx: 3 }],
  ['CORE', 'rect', { x: 40, y: 69, width: 5, height: 34, rx: 2.5 }],
  ['CORE', 'rect', { x: 75, y: 69, width: 5, height: 34, rx: 2.5 }],
  ['LEGS', 'rect', { x: 41, y: 127, width: 18, height: 58, rx: 9 }],
  ['LEGS', 'rect', { x: 61, y: 127, width: 18, height: 58, rx: 9 }],
  ['LEGS', 'rect', { x: 43, y: 189, width: 14, height: 51, rx: 7 }],
  ['LEGS', 'rect', { x: 63, y: 189, width: 14, height: 51, rx: 7 }],
]

const BACK = [
  ...NEUTRAL,
  ...SHOULDERS,
  ...ARMS,
  ['BACK', 'rect', { x: 46, y: 37, width: 28, height: 13, rx: 6 }],
  ['BACK', 'rect', { x: 40, y: 51, width: 19, height: 31, rx: 7 }],
  ['BACK', 'rect', { x: 61, y: 51, width: 19, height: 31, rx: 7 }],
  ['BACK', 'rect', { x: 47, y: 84, width: 26, height: 19, rx: 5 }],
  ['LEGS', 'rect', { x: 42, y: 106, width: 17, height: 20, rx: 8 }],
  ['LEGS', 'rect', { x: 61, y: 106, width: 17, height: 20, rx: 8 }],
  ['LEGS', 'rect', { x: 41, y: 128, width: 18, height: 57, rx: 9 }],
  ['LEGS', 'rect', { x: 61, y: 128, width: 18, height: 57, rx: 9 }],
  ['LEGS', 'rect', { x: 43, y: 189, width: 14, height: 51, rx: 7 }],
  ['LEGS', 'rect', { x: 63, y: 189, width: 14, height: 51, rx: 7 }],
]

function Figure({ shapes, trained, offsetX, label, ids }) {
  return (
    <g transform={`translate(${offsetX} 0)`}>
      {shapes.map(([part, Element, attrs], i) => {
        const active = part && trained.has(part)
        const fill = active ? `url(#${ids.active})` : part ? 'rgb(255 255 255 / 0.075)' : 'rgb(255 255 255 / 0.04)'
        const stroke = active ? 'rgb(228 255 143 / 0.9)' : 'rgb(255 255 255 / 0.12)'
        return (
          <Element
            key={i}
            {...attrs}
            fill={fill}
            stroke={stroke}
            strokeWidth={active ? 1 : 0.75}
            filter={active ? `url(#${ids.glow})` : undefined}
          />
        )
      })}
      <text x="60" y="264" textAnchor="middle" fill="#74747f" fontSize="9" letterSpacing="2.5">
        {label}
      </text>
    </g>
  )
}

export function BodyMap({ trained = [], className }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const ids = { active: `bm-active-${uid}`, glow: `bm-glow-${uid}` }
  const set = new Set(trained)
  const muscleParts = trained.filter((p) => p !== 'CARDIO' && p !== 'REST')
  const names = trained.map((p) => byId(BODY_PARTS, p)?.label ?? p)
  const description = trained.length ? `Trained: ${names.join(', ')}` : 'No workout logged'

  return (
    <div className={className}>
      <div className="relative">
        <svg viewBox="0 0 260 270" className="h-auto w-full" role="img" aria-label={description}>
          <defs>
            <linearGradient id={ids.active} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e4ff8f" />
              <stop offset="1" stopColor="#9fd41a" />
            </linearGradient>
            <filter id={ids.glow} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <Figure shapes={FRONT} trained={set} offsetX={6} label="FRONT" ids={ids} />
          <Figure shapes={BACK} trained={set} offsetX={134} label="BACK" ids={ids} />
        </svg>

        {/* Soft pulsing light behind the figures when something was trained. */}
        {muscleParts.length > 0 && (
          <motion.div
            className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-lime/15 blur-3xl"
            animate={{ opacity: [0.35, 0.8, 0.35] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden
          />
        )}

        {set.has('CARDIO') && (
          <span className="absolute top-1 right-1 inline-flex items-center gap-1 rounded-full border border-line bg-black/40 px-2 py-1 text-xs text-ink-1">
            <HeartPulse className="size-3.5 text-lime" aria-hidden /> Cardio
          </span>
        )}
        {set.has('REST') && (
          <span className="absolute top-1 left-1 inline-flex items-center gap-1 rounded-full border border-line bg-black/40 px-2 py-1 text-xs text-ink-1">
            <Bed className="size-3.5 text-lime" aria-hidden /> Rest day
          </span>
        )}
      </div>
    </div>
  )
}
