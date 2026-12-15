import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, ClipboardList, Moon, RefreshCw, Sparkles, Zap } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { api } from '../../lib/api'
import { BODY_PARTS, byId } from '../../lib/constants'
import { addDays, formatTime, todayISO } from '../../lib/dates'
import { humanize } from '../../lib/format'
import { useAiStatus, useWorkouts } from '../../lib/queries'

/** AI plan -> workout form template (sets prefilled; "8-10" reps -> 8, "Try 62.5 kg" -> 62.5). */
function toTemplate(plan) {
  return {
    bodyParts: plan.bodyParts,
    durationMinutes: plan.estimatedMinutes || null,
    exercises: plan.exercises.map((e) => {
      const reps = parseInt(e.reps, 10)
      const kg = /(\d+(?:\.\d+)?)\s*kg/i.exec(e.tip ?? '')?.[1]
      return {
        name: e.name,
        notes: e.tip || '',
        sets: Array.from({ length: e.sets }, () => ({ reps: Number.isFinite(reps) ? reps : null, weightKg: kg ? Number(kg) : null })),
      }
    }),
  }
}

/**
 * The AI coach's next session, based on recent logs and recovery. Generated on request.
 * Plans today until a workout is logged today, then tomorrow. Only today's plan can be logged
 * ("Use as workout"), and it is always saved on today, whatever day the page's date picker shows.
 *
 * @param onUse (template, date) => void
 */
export function WorkoutSuggestionCard({ onUse }) {
  const today = todayISO()
  const { data: todaysWorkouts } = useWorkouts(today)
  const forToday = !todaysWorkouts?.length
  const day = forToday ? today : addDays(today, 1)
  const label = forToday ? 'today' : 'tomorrow'
  const queryKey = ['workoutSuggestion', day]
  const queryClient = useQueryClient()
  const { data: status } = useAiStatus()
  // Days the user asked a plan for. Kept per day, so logging today's workout doesn't start an AI call
  // for tomorrow by itself.
  const [requestedDays, setRequestedDays] = useState([])
  const requested = requestedDays.includes(day) || queryClient.getQueryData(queryKey) !== undefined

  const suggestion = useQuery({
    queryKey,
    queryFn: () => api.workoutSuggestion(day),
    enabled: requested,
    staleTime: Infinity,
    retry: false,
  })
  const regenerate = useMutation({
    mutationFn: () => api.workoutSuggestion(day, true),
    onSuccess: (data) => queryClient.setQueryData(queryKey, data),
  })

  const aiOff = status && !status.configured
  const loading = suggestion.isFetching || regenerate.isPending
  const plan = suggestion.data?.insight
  const error = regenerate.error ?? suggestion.error

  return (
    <Card className="overflow-hidden">
      <div className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-lime/10 blur-3xl" aria-hidden />
      <CardHeader
        title={forToday ? "Today's plan" : "Tomorrow's plan"}
        subtitle="AI split from your recent training and recovery"
        icon={Sparkles}
        action={
          plan && <IconButton label="Make a new plan" icon={RefreshCw} size="icon-sm" disabled={loading} onClick={() => regenerate.mutate()} />
        }
      />

      {!requested && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-ink-2">Get a session for {label} that balances what you trained this week.</p>
          <Button
            icon={Sparkles}
            disabled={aiOff || todaysWorkouts === undefined}
            onClick={() => setRequestedDays((days) => [...days, day])}
          >
            Suggest my workout
          </Button>
          {aiOff && <p className="text-xs text-ink-2">AI is turned off on the server (ANTHROPIC_API_KEY not set).</p>}
        </div>
      )}

      {requested && loading && (
        <div className="space-y-3" aria-label="Planning your workout">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <div className="space-y-2 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        </div>
      )}

      {error && !loading && (
        <ErrorState error={error} onRetry={() => (plan ? regenerate.mutate() : suggestion.refetch())} compact />
      )}

      {plan && !loading && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display-tight mr-1 text-3xl text-lime">{plan.title}</h3>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-xs">
              <Zap className="size-3.5 text-orange" aria-hidden /> {humanize(plan.intensity)}
            </span>
            {plan.bodyParts.map((p) => (
              <span key={p} className="rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-xs">
                {byId(BODY_PARTS, p)?.label ?? p}
              </span>
            ))}
            {plan.estimatedMinutes > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white/[0.04] px-2.5 py-1 text-xs">
                <Clock className="size-3.5" aria-hidden /> ~{plan.estimatedMinutes} min
              </span>
            )}
          </div>
          <p className="mt-3 text-sm text-ink-2">{plan.reason}</p>

          {plan.exercises.length > 0 && (
            <ol className="mt-4 space-y-2">
              {plan.exercises.map((e, i) => (
                <motion.li
                  key={e.name + i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * i }}
                  className="flex items-start gap-3 rounded-xl border border-line bg-black/20 px-3 py-2.5"
                >
                  <span className="mt-0.5 grid grid-cols-1 size-6 shrink-0 place-items-center rounded-md bg-lime/10 text-xs font-semibold text-lime">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-medium">
                      {e.name}
                      <span className="text-xs font-normal text-ink-2">
                        {e.sets} × {e.reps}
                      </span>
                    </p>
                    {e.tip && <p className="mt-0.5 text-xs text-ink-2">{e.tip}</p>}
                  </div>
                </motion.li>
              ))}
            </ol>
          )}

          {plan.recoveryNote && (
            <p className="mt-3 flex items-start gap-2 text-sm text-ink-2">
              <Moon className="mt-0.5 size-4 shrink-0 text-ink-3" aria-hidden /> {plan.recoveryNote}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-3">
              Made {formatTime(suggestion.data.generatedAt)}
              {suggestion.data.cached ? ' · saved plan' : ''}
            </p>
            {plan.exercises.length > 0 && forToday && (
              <Button variant="secondary" size="sm" icon={ClipboardList} onClick={() => onUse(toTemplate(plan), day)}>
                Use as workout
              </Button>
            )}
            {plan.exercises.length > 0 && !forToday && (
              <p className="text-xs text-ink-2">You can log this plan from here tomorrow.</p>
            )}
          </div>
        </motion.div>
      )}
    </Card>
  )
}
