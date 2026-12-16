import clsx from 'clsx'
import { BookOpen, Plus, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { AnimatedNumber } from '../components/ui/AnimatedNumber'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { ConfirmButton } from '../components/ui/ConfirmButton'
import { DatePicker } from '../components/ui/DatePicker'
import { Fab } from '../components/ui/Fab'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar, ProgressRing } from '../components/ui/Progress'
import { Sheet } from '../components/ui/Sheet'
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States'
import { AddMealSheet } from '../features/meals/AddMealSheet'
import { AiMealInput } from '../features/meals/AiMealInput'
import { CustomFoodForm } from '../features/meals/CustomFoodForm'
import { describeFood } from '../features/meals/FoodSearch'
import { MealList } from '../features/meals/MealList'
import { api } from '../lib/api'
import { MACROS } from '../lib/constants'
import { count, num } from '../lib/format'
import { useCustomFoods, useSaveMutation, useSummary } from '../lib/queries'
import { useSelectedDate } from '../lib/selected-date'

export default function FoodPage() {
  const { date, setDate } = useSelectedDate()
  const { data: summary, isPending, error, refetch, isPlaceholderData } = useSummary(date)
  // { mealType?, meal?, initial? } while the meal sheet is open
  const [mealSheet, setMealSheet] = useState(null)
  const [lastSheet, setLastSheet] = useState(null)

  const openMeal = (props) => {
    setMealSheet(props)
    setLastSheet(props)
  }

  return (
    <>
      <PageHeader
        eyebrow="Nutrition"
        title="Food log"
        subtitle="Meals, macros and the Indian food database"
        actions={
          <>
            <DatePicker value={date} onChange={setDate} />
            {/* On phones this action is the floating button instead */}
            <span className="hidden lg:contents">
              <Button icon={Plus} onClick={() => openMeal({})}>
                Log meal
              </Button>
            </span>
          </>
        }
      />
      <Fab icon={Plus} label="Log meal" onClick={() => openMeal({})} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="AI meal logger" subtitle="Type what you ate or upload a photo" icon={Sparkles} />
          <AiMealInput onParsed={(initial) => openMeal({ initial })} />
        </Card>

        {error && !summary ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : isPending ? (
          <Skeleton className="h-64 rounded-3xl" />
        ) : (
          <DailyTotals summary={summary} dimmed={isPlaceholderData} />
        )}
      </div>

      <div className={clsx('mt-5 transition-opacity', isPlaceholderData && 'opacity-60')}>
        {summary && (
          <MealList
            meals={summary.meals}
            onAdd={(mealType) => openMeal({ mealType })}
            onEdit={(meal) => openMeal({ meal })}
          />
        )}
      </div>

      <MyFoods />

      <AddMealSheet
        open={!!mealSheet}
        onClose={() => setMealSheet(null)}
        date={date}
        mealType={(mealSheet ?? lastSheet)?.mealType}
        meal={(mealSheet ?? lastSheet)?.meal}
        initial={(mealSheet ?? lastSheet)?.initial}
      />
    </>
  )
}

function DailyTotals({ summary, dimmed }) {
  const { totals, targets } = summary
  const macros = ['protein', 'carbs', 'fats']
  return (
    <Card className={clsx('transition-opacity', dimmed && 'opacity-60')}>
      <CardHeader title="Daily totals" subtitle={`${count(summary.meals.length, 'meal')} logged`} />
      <div className="flex items-center gap-5">
        <ProgressRing value={totals.calories} max={targets.calories} size={128} stroke={10} label="Calories vs target">
          <div>
            <AnimatedNumber value={totals.calories} className="block text-2xl font-semibold" />
            <p className="text-[11px] text-ink-2">/ {num(targets.calories)} kcal</p>
          </div>
        </ProgressRing>
        <div className="flex-1 space-y-3">
          {macros.map((m) => (
            <div key={m}>
              <div className="mb-1 flex items-baseline justify-between text-sm">
                <span className="flex items-center gap-1.5 text-ink-2">
                  <span className="size-2 rounded-full" style={{ background: MACROS[m].color }} aria-hidden />
                  {MACROS[m].label}
                </span>
                <span>
                  <span className="font-semibold">{num(totals[m])}</span>
                  <span className="text-xs text-ink-2"> / {num(targets[m])} g</span>
                </span>
              </div>
              <ProgressBar value={totals[m]} max={targets[m]} color={MACROS[m].color} label={`${MACROS[m].label} vs target`} />
            </div>
          ))}
        </div>
      </div>
    </Card>
  )
}

/** Foods the user created: listed here so they can be removed. */
function MyFoods() {
  const { data: foods = [], isPending, error, refetch } = useCustomFoods()
  const [creating, setCreating] = useState(false)
  const remove = useSaveMutation({ kind: 'food', mutationFn: api.deleteFood, success: 'Food removed' })

  return (
    <Card className="mt-5">
      <CardHeader
        title="My foods"
        subtitle="Foods you added"
        icon={BookOpen}
        action={
          <Button variant="secondary" size="sm" icon={Plus} onClick={() => setCreating(true)}>
            New food
          </Button>
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={refetch} compact />
      ) : isPending ? (
        <Skeleton className="h-16" />
      ) : foods.length ? (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {foods.map((food) => (
            <li key={food.id} className="flex items-center gap-3 rounded-2xl border border-line bg-black/20 px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{food.name}</p>
                <p className="truncate text-xs text-ink-2">
                  {describeFood(food)} · P {num(food.protein, 1)} C {num(food.carbs, 1)} F {num(food.fats, 1)}
                </p>
              </div>
              <ConfirmButton
                label={`Remove ${food.name}`}
                loading={remove.isPending && remove.variables === food.id}
                onConfirm={() => remove.mutate(food.id)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={BookOpen} title="No custom foods yet" text="Add home recipes or packaged foods so they auto-fill next time." />
      )}

      <Sheet open={creating} onClose={() => setCreating(false)} title="New food" size="sm">
        <div className="pt-1 pb-6">
          <CustomFoodForm onCancel={() => setCreating(false)} onSaved={() => setCreating(false)} />
        </div>
      </Sheet>
    </Card>
  )
}
