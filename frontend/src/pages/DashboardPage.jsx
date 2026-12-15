import clsx from 'clsx'
import { ArrowRight, Beef, CircleCheck, Droplet, Dumbbell, Flame, IndianRupee, Plus, TriangleAlert, UserRound, Wallet, Wheat } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router'
import { AnimatedNumber } from '../components/ui/AnimatedNumber'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { DatePicker } from '../components/ui/DatePicker'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressRing } from '../components/ui/Progress'
import { StatTile } from '../components/ui/StatTile'
import { ErrorState, Skeleton, StatusBadge } from '../components/ui/States'
import { BodyMap } from '../features/body/BodyMap'
import { AddExpenseSheet } from '../features/expenses/AddExpenseSheet'
import { AddMealSheet } from '../features/meals/AddMealSheet'
import { AddWorkoutSheet } from '../features/workouts/AddWorkoutSheet'
import { BODY_PARTS, EXPENSE_CATEGORIES, MACROS, MEAL_TYPES, STATUS, byId } from '../lib/constants'
import { formatDate, greeting, relativeDay, todayISO } from '../lib/dates'
import { num, rupees, rupeesExact } from '../lib/format'
import { useSelectedDate } from '../lib/selected-date'
import { useSummary } from '../lib/queries'

const stagger = (i) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.06 * i, duration: 0.5, ease: [0.16, 1, 0.3, 1] } })

export default function DashboardPage() {
  const { date, setDate } = useSelectedDate()
  const { data: summary, isPending, error, refetch, isPlaceholderData } = useSummary(date)
  const [sheet, setSheet] = useState(null) // 'meal' | 'workout' | 'expense'

  return (
    <>
      <PageHeader
        eyebrow={date === todayISO() ? greeting() : 'Looking back'}
        title={relativeDay(date)}
        subtitle={formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        actions={<DatePicker value={date} onChange={setDate} />}
      />

      {error && !summary ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isPending ? (
        <DashboardSkeleton />
      ) : (
        <div className={clsx('space-y-5 transition-opacity duration-300', isPlaceholderData && 'opacity-60')}>
          {!summary.profileComplete && <ProfileBanner />}
          <Hero summary={summary} onLogWorkout={() => setSheet('workout')} />
          <QuickAdd onPick={setSheet} />
          <Tiles summary={summary} />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <MealsToday summary={summary} />
            <div className="space-y-5">
              <WorkoutToday summary={summary} />
              <SpendToday summary={summary} />
            </div>
          </div>
        </div>
      )}

      <AddMealSheet open={sheet === 'meal'} onClose={() => setSheet(null)} date={date} />
      <AddWorkoutSheet open={sheet === 'workout'} onClose={() => setSheet(null)} date={date} />
      <AddExpenseSheet open={sheet === 'expense'} onClose={() => setSheet(null)} date={date} />
    </>
  )
}

function ProfileBanner() {
  return (
    <motion.div {...stagger(0)}>
      <Link
        to="/profile"
        className="flex items-center gap-3 rounded-2xl border border-orange/30 bg-orange/[0.07] px-4 py-3 text-sm backdrop-blur-xl transition-colors hover:bg-orange/[0.11]"
      >
        <UserRound className="size-5 shrink-0 text-orange" aria-hidden />
        <span className="flex-1">
          <span className="font-medium">Set up your profile</span>
          <span className="text-ink-2"> to get calorie and macro targets made for you. Using defaults for now.</span>
        </span>
        <ArrowRight className="size-4 text-ink-2" aria-hidden />
      </Link>
    </motion.div>
  )
}

/** Big rings for calories and protein next to the body map of what was trained. */
function Hero({ summary, onLogWorkout }) {
  const { totals, targets, goalsHit } = summary
  const caloriesLeft = Math.round(targets.calories - totals.calories)
  const overBy = Math.round(totals.calories - targets.calories * 1.1)
  const proteinLeft = Math.max(0, targets.protein - totals.protein)
  const trained = summary.trainedBodyParts ?? []

  return (
    <motion.div {...stagger(1)}>
      <Card className="overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute -top-32 -left-24 size-80 rounded-full bg-lime/[0.08] blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-24 -bottom-32 size-80 rounded-full bg-orange/[0.07] blur-3xl" aria-hidden />

        <div className="relative grid grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-end sm:justify-center md:justify-start">
            {/* Calories */}
            <div className="flex flex-col items-center gap-3">
              <ProgressRing value={totals.calories} max={targets.calories} size={200} stroke={14} label="Calories eaten vs target">
                <div>
                  <Flame className="mx-auto mb-1 size-5 text-lime" aria-hidden />
                  <AnimatedNumber value={totals.calories} className="block text-4xl font-semibold tracking-tight" />
                  <p className="text-xs text-ink-2">of {num(targets.calories)} kcal</p>
                </div>
              </ProgressRing>
              {goalsHit.calories ? (
                <StatusBadge icon={CircleCheck} color={STATUS.good}>
                  Calories on target
                </StatusBadge>
              ) : overBy > 0 ? (
                <StatusBadge icon={TriangleAlert} color={STATUS.warning}>
                  {num(Math.round(totals.calories - targets.calories))} kcal over
                </StatusBadge>
              ) : (
                <p className="text-sm text-ink-2">
                  <span className="font-semibold text-ink-1">{num(Math.max(0, caloriesLeft))}</span> kcal left
                </p>
              )}
            </div>

            {/* Protein */}
            <div className="flex flex-col items-center gap-3">
              <ProgressRing value={totals.protein} max={targets.protein} size={150} stroke={11} color={MACROS.protein.color} label="Protein eaten vs target">
                <div>
                  <Beef className="mx-auto mb-1 size-4 text-protein" aria-hidden />
                  <AnimatedNumber value={totals.protein} className="block text-3xl font-semibold tracking-tight" />
                  <p className="text-xs text-ink-2">of {num(targets.protein)} g protein</p>
                </div>
              </ProgressRing>
              {goalsHit.protein ? (
                <StatusBadge icon={CircleCheck} color={STATUS.good}>
                  Protein goal hit
                </StatusBadge>
              ) : (
                <p className="text-sm text-ink-2">
                  <span className="font-semibold text-ink-1">{num(proteinLeft)} g</span> to go
                </p>
              )}
            </div>
          </div>

          {/* Body map */}
          <div className="mx-auto flex w-full max-w-[17rem] flex-col items-center">
            <BodyMap trained={trained} className="w-full" />
            {trained.length ? (
              <p className="mt-2 text-center text-sm text-ink-2">
                Trained: <span className="text-ink-1">{trained.map((p) => byId(BODY_PARTS, p)?.label ?? p).join(', ')}</span>
              </p>
            ) : (
              <Button variant="ghost" size="sm" icon={Dumbbell} onClick={onLogWorkout} className="mt-2">
                No workout yet: log one
              </Button>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  )
}

function QuickAdd({ onPick }) {
  return (
    <motion.div {...stagger(2)} className="grid grid-cols-3 gap-2 sm:gap-3">
      <Button size="lg" icon={Plus} onClick={() => onPick('meal')} className="px-2 sm:px-5">
        Meal
      </Button>
      <Button size="lg" variant="orange" icon={Plus} onClick={() => onPick('workout')} className="px-2 sm:px-5">
        Workout
      </Button>
      <Button size="lg" variant="secondary" icon={Plus} onClick={() => onPick('expense')} className="px-2 sm:px-5">
        Expense
      </Button>
    </motion.div>
  )
}

function Tiles({ summary }) {
  const { totals, targets } = summary
  return (
    <motion.div {...stagger(3)} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
      <StatTile label="Calories" value={totals.calories} unit="kcal" target={targets.calories} icon={Flame} />
      <StatTile label="Protein" value={totals.protein} unit="g" target={targets.protein} color={MACROS.protein.color} icon={Beef} />
      <StatTile label="Carbs" value={totals.carbs} unit="g" target={targets.carbs} color={MACROS.carbs.color} icon={Wheat} />
      <StatTile label="Fats" value={totals.fats} unit="g" target={targets.fats} color={MACROS.fats.color} icon={Droplet} />
      <StatTile
        label="Gym spend"
        value={summary.expenseTotal}
        format={rupees}
        color="#ff7a1a"
        icon={IndianRupee}
        className="col-span-2 lg:col-span-1"
        footer={<p className="mt-3 text-xs text-ink-2">This month: {rupees(summary.monthExpenseTotal)}</p>}
      />
    </motion.div>
  )
}

function MealsToday({ summary }) {
  return (
    <motion.div {...stagger(4)}>
      <Card className="h-full">
        <CardHeader
          title="Meals"
          subtitle={`${summary.meals.length} logged`}
          action={
            <Link to="/food" className="inline-flex items-center gap-1 text-sm text-lime hover:underline">
              Food log <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        <ul className="space-y-2">
          {MEAL_TYPES.map((type) => {
            const logs = summary.meals.filter((m) => m.mealType === type.id)
            const kcal = summary.totalsByMealType?.[type.id]?.calories ?? 0
            const Icon = type.icon
            const names = logs.flatMap((m) => m.items.map((i) => i.name))
            return (
              <li key={type.id} className="flex items-center gap-3 rounded-2xl border border-line bg-black/20 px-3 py-2.5">
                <Icon className={clsx('size-5 shrink-0', logs.length ? 'text-lime' : 'text-ink-3')} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{type.label}</p>
                  <p className="truncate text-xs text-ink-2">{names.length ? names.join(', ') : 'Nothing yet'}</p>
                </div>
                <span className={clsx('text-sm', logs.length ? 'text-ink-1' : 'text-ink-3')}>{num(kcal)} kcal</span>
              </li>
            )
          })}
        </ul>
      </Card>
    </motion.div>
  )
}

function WorkoutToday({ summary }) {
  const exercises = summary.workouts.flatMap((w) => w.exercises ?? [])
  const minutes = summary.workouts.reduce((s, w) => s + (w.durationMinutes ?? 0), 0)
  return (
    <motion.div {...stagger(5)}>
      <Card>
        <CardHeader
          title="Workout"
          subtitle={summary.workouts.length ? `${exercises.length} exercises${minutes ? ` · ${minutes} min` : ''}` : 'Not logged yet'}
          action={
            <Link to="/workout" className="inline-flex items-center gap-1 text-sm text-lime hover:underline">
              Open <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        {exercises.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {exercises.map((ex, i) => (
              <li key={i} className="rounded-full border border-line bg-white/[0.04] px-3 py-1 text-xs text-ink-1">
                {ex.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-2">Log today's session to light up the body map.</p>
        )}
      </Card>
    </motion.div>
  )
}

function SpendToday({ summary }) {
  return (
    <motion.div {...stagger(6)}>
      <Card>
        <CardHeader
          title="Spending"
          subtitle={`${rupees(summary.expenseTotal)} today`}
          icon={Wallet}
          action={
            <Link to="/expense" className="inline-flex items-center gap-1 text-sm text-lime hover:underline">
              Open <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        />
        {summary.expenses.length ? (
          <ul className="space-y-1.5">
            {summary.expenses.map((e) => {
              const cat = byId(EXPENSE_CATEGORIES, e.category)
              return (
                <li key={e.id} className="flex items-center gap-2 text-sm">
                  <span className="size-2 rounded-full" style={{ background: cat?.color }} aria-hidden />
                  <span className="flex-1 truncate text-ink-2">
                    {cat?.label}
                    {e.note ? ` · ${e.note}` : ''}
                  </span>
                  <span>{rupeesExact(e.amount)}</span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-sm text-ink-2">No gym spending on this day.</p>
        )}
      </Card>
    </motion.div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading your day">
      <Skeleton className="h-[19rem] rounded-3xl" />
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-12 rounded-2xl" />
        <Skeleton className="h-12 rounded-2xl" />
        <Skeleton className="h-12 rounded-2xl" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32 rounded-3xl" />
        ))}
      </div>
    </div>
  )
}
