import { Dumbbell, IndianRupee, Utensils } from 'lucide-react'
import { Sheet } from '../../components/ui/Sheet'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { BODY_PARTS, EXPENSE_CATEGORIES, MACROS, MEAL_TYPES, byId } from '../../lib/constants'
import { formatDate } from '../../lib/dates'
import { formatSets, num, rupees, rupeesExact } from '../../lib/format'
import { useSummary } from '../../lib/queries'

/** Everything logged on one day (opened from the calendar). Keeps the last date while closing. */
export function DaySheet({ date, open, onClose }) {
  return (
    <Sheet
      open={open && !!date}
      onClose={onClose}
      title={date ? formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}
      size="md"
    >
      {date && <DayDetails date={date} />}
    </Sheet>
  )
}

function Section({ icon: Icon, title, children }) {
  return (
    <section>
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-lime" aria-hidden /> {title}
      </h3>
      {children}
    </section>
  )
}

function DayDetails({ date }) {
  const { data: day, isPending, error, refetch } = useSummary(date)

  if (isPending || (day && day.date !== date)) {
    return (
      <div className="space-y-3 pb-6">
        <Skeleton className="h-16" />
        <Skeleton className="h-28" />
        <Skeleton className="h-20" />
      </div>
    )
  }
  if (error) return <ErrorState error={error} onRetry={refetch} className="mb-6" />

  const t = day.totals
  return (
    <div className="space-y-6 pb-6">
      <dl className="grid grid-cols-4 gap-2 rounded-2xl border border-line bg-black/20 p-3">
        {[
          ['kcal', t.calories, '#c6ff3d', 0],
          ['Protein', t.protein, MACROS.protein.color, 1],
          ['Carbs', t.carbs, MACROS.carbs.color, 1],
          ['Fats', t.fats, MACROS.fats.color, 1],
        ].map(([label, value, color, digits]) => (
          <div key={label}>
            <dt className="flex items-center gap-1 text-[11px] text-ink-2">
              <span className="size-1.5 rounded-full" style={{ background: color }} aria-hidden />
              {label}
            </dt>
            <dd className="text-base font-semibold">{num(value, digits)}</dd>
          </div>
        ))}
      </dl>

      <Section icon={Utensils} title="Meals">
        {day.meals.length ? (
          <ul className="space-y-2">
            {MEAL_TYPES.filter((type) => day.meals.some((m) => m.mealType === type.id)).map((type) => (
              <li key={type.id} className="rounded-xl border border-line bg-white/[0.03] px-3 py-2">
                <p className="flex justify-between text-sm font-medium">
                  {type.label}
                  <span className="text-ink-2">{num(day.totalsByMealType?.[type.id]?.calories)} kcal</span>
                </p>
                <p className="mt-0.5 text-xs text-ink-2">
                  {day.meals
                    .filter((m) => m.mealType === type.id)
                    .flatMap((m) => m.items.map((i) => i.name))
                    .join(', ')}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">No meals logged.</p>
        )}
      </Section>

      <Section icon={Dumbbell} title="Workout">
        {day.workouts.length ? (
          <ul className="space-y-2">
            {day.workouts.map((w) => (
              <li key={w.id} className="rounded-xl border border-line bg-white/[0.03] px-3 py-2">
                <p className="text-sm font-medium">{w.bodyParts.map((p) => byId(BODY_PARTS, p)?.label ?? p).join(' + ')}</p>
                <ul className="mt-1 space-y-0.5">
                  {w.exercises?.map((ex, i) => (
                    <li key={i} className="text-xs text-ink-2">
                      {ex.name}: {formatSets(ex.sets)}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">No workout logged.</p>
        )}
      </Section>

      <Section icon={IndianRupee} title={`Expenses${day.expenses.length ? ` · ${rupees(day.expenseTotal)}` : ''}`}>
        {day.expenses.length ? (
          <ul className="space-y-1.5">
            {day.expenses.map((e) => {
              const cat = byId(EXPENSE_CATEGORIES, e.category)
              return (
                <li key={e.id} className="flex items-center gap-2 text-sm">
                  <span className="size-2 rounded-full" style={{ background: cat?.color }} aria-hidden />
                  <span className="flex-1 text-ink-2">
                    {cat?.label}
                    {e.note ? ` · ${e.note}` : ''}
                  </span>
                  <span>{rupeesExact(e.amount)}</span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">No expenses.</p>
        )}
      </Section>
    </div>
  )
}
