import clsx from 'clsx'
import { Check, Dumbbell, IndianRupee } from 'lucide-react'
import { motion } from 'motion/react'
import { BODY_PARTS, byId } from '../../lib/constants'
import { formatDate, parseISO, todayISO } from '../../lib/dates'
import { num } from '../../lib/format'

/**
 * Month calendar. Cell shade = calories eaten vs target (one hue, darker -> brighter lime);
 * icons mark a workout and a hit protein goal so nothing relies on colour alone.
 */

const LEVELS = [
  { min: 0, className: 'bg-white/[0.03] text-ink-3', label: 'Nothing logged' },
  { min: 0.01, className: 'bg-lime/[0.12] text-ink-1', label: 'Under 50%' },
  { min: 0.5, className: 'bg-lime/[0.3] text-ink-1', label: '50–89%' },
  { min: 0.9, className: 'bg-lime text-bg font-semibold', label: '90% or more' },
]

function level(day, target) {
  if (!day?.hasMeals || !target) return 0
  const ratio = day.calories / target
  return ratio >= 0.9 ? 3 : ratio >= 0.5 ? 2 : 1
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function CalendarHeatmap({ month, days = [], target, selected, onSelect }) {
  const byDate = new Map(days.map((d) => [d.date, d]))
  const first = parseISO(`${month}-01`)
  const leading = (first.getDay() + 6) % 7 // Monday-first grid
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const today = todayISO()

  const cells = [
    ...Array.from({ length: leading }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  ]

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-ink-3">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((iso, i) => {
          if (!iso) return <span key={`pad-${i}`} aria-hidden />
          const day = byDate.get(iso)
          const lvl = level(day, target)
          const future = iso > today
          const parts = (day?.bodyParts ?? []).map((p) => byId(BODY_PARTS, p)?.label ?? p)
          const description = [
            formatDate(iso, { weekday: 'long', day: 'numeric', month: 'long' }),
            day?.hasMeals ? `${num(day.calories)} kcal` : 'no meals logged',
            day?.hasWorkout ? `workout${parts.length ? `: ${parts.join(', ')}` : ''}` : null,
            day?.proteinHit ? 'protein goal hit' : null,
            day?.hasExpense ? 'expenses logged' : null,
          ]
            .filter(Boolean)
            .join(', ')

          return (
            <motion.button
              key={iso}
              type="button"
              disabled={future}
              onClick={() => onSelect?.(iso)}
              whileHover={future ? undefined : { scale: 1.06 }}
              whileTap={future ? undefined : { scale: 0.95 }}
              title={description}
              aria-label={description}
              aria-pressed={selected === iso}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(i * 0.008, 0.3) }}
              className={clsx(
                'relative flex aspect-square flex-col items-center justify-center rounded-xl text-xs transition-shadow',
                LEVELS[lvl].className,
                iso === today && 'ring-1 ring-lime/70 ring-offset-2 ring-offset-bg',
                selected === iso && 'ring-2 ring-ink-1',
                future && 'opacity-30',
              )}
            >
              <span>{Number(iso.slice(8))}</span>
              <span className="mt-0.5 flex h-3 items-center gap-0.5" aria-hidden>
                {day?.hasWorkout && <Dumbbell className="size-2.5" />}
                {day?.proteinHit && <Check className="size-2.5" />}
                {day?.hasExpense && <IndianRupee className="size-2.5" />}
              </span>
            </motion.button>
          )
        })}
      </div>

      {/* Legend: shade scale + icon key */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-2">
        <span className="flex items-center gap-1.5">
          Calories vs goal:
          {LEVELS.map((l) => (
            <span key={l.label} className={clsx('size-3.5 rounded', l.className)} title={l.label} aria-label={l.label} />
          ))}
          <span className="text-ink-3">low → on target</span>
        </span>
        <span className="flex items-center gap-1">
          <Dumbbell className="size-3.5" aria-hidden /> Workout
        </span>
        <span className="flex items-center gap-1">
          <Check className="size-3.5" aria-hidden /> Protein goal
        </span>
        <span className="flex items-center gap-1">
          <IndianRupee className="size-3.5" aria-hidden /> Expense
        </span>
      </div>
    </div>
  )
}
