import clsx from 'clsx'
import { Dumbbell, Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { DatePicker } from '../components/ui/DatePicker'
import { Fab } from '../components/ui/Fab'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States'
import { BodyMap } from '../features/body/BodyMap'
import { AddWorkoutSheet } from '../features/workouts/AddWorkoutSheet'
import { RestTimer } from '../features/workouts/RestTimer'
import { WorkoutCard } from '../features/workouts/WorkoutCard'
import { WorkoutSuggestionCard } from '../features/workouts/WorkoutSuggestionCard'
import { relativeDay } from '../lib/dates'
import { useSummary } from '../lib/queries'
import { useSelectedDate } from '../lib/selected-date'

export default function WorkoutPage() {
  const { date, setDate } = useSelectedDate()
  const { data: summary, isPending, error, refetch, isPlaceholderData } = useSummary(date)
  // { workout?, template?, date? } while the workout sheet is open (date overrides the picker's day)
  const [sheet, setSheet] = useState(null)
  const [lastSheet, setLastSheet] = useState(null)
  const open = (props) => {
    setSheet(props)
    setLastSheet(props)
  }
  const sheetProps = sheet ?? lastSheet ?? {}

  return (
    <>
      <PageHeader
        eyebrow="Training"
        title="Workout"
        subtitle="Log sets, beat last week, rest right"
        actions={
          <>
            <DatePicker value={date} onChange={setDate} />
            {/* On phones this action is the floating button instead */}
            <span className="hidden lg:contents">
              <Button variant="orange" icon={Plus} onClick={() => open({})}>
                Log workout
              </Button>
            </span>
          </>
        }
      />
      <Fab icon={Plus} label="Log workout" variant="orange" onClick={() => open({})} />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={clsx('space-y-5 transition-opacity', isPlaceholderData && 'opacity-60')}>
          {error && !summary ? (
            <ErrorState error={error} onRetry={refetch} />
          ) : isPending ? (
            <Skeleton className="h-72 rounded-3xl" />
          ) : (
            <>
              <Card>
                <CardHeader title={`${relativeDay(date)}'s session`} subtitle="Muscles trained light up" icon={Dumbbell} />
                <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-[14rem_minmax(0,1fr)]">
                  <BodyMap trained={summary.trainedBodyParts ?? []} className="mx-auto w-full max-w-[14rem]" />
                  {summary.workouts.length ? (
                    <p className="text-sm text-ink-2">
                      {summary.workouts.length === 1 ? 'One session' : `${summary.workouts.length} sessions`} logged. Tap edit on a
                      session below to change sets, or log another.
                    </p>
                  ) : (
                    <EmptyState
                      icon={Dumbbell}
                      title="No workout logged"
                      text="Pick the body parts you trained and add your sets. FitZone shows last session's numbers so you can beat them."
                      action={
                        <Button variant="orange" icon={Plus} onClick={() => open({})}>
                          Log workout
                        </Button>
                      }
                    />
                  )}
                </div>
              </Card>
              {summary.workouts.map((w) => (
                <WorkoutCard key={w.id} workout={w} onEdit={(workout) => open({ workout })} />
              ))}
            </>
          )}
        </div>

        <div className="space-y-5">
          <RestTimer />
          <WorkoutSuggestionCard onUse={(template, planDate) => open({ template, date: planDate })} />
        </div>
      </div>

      <AddWorkoutSheet
        open={!!sheet}
        onClose={() => setSheet(null)}
        date={sheetProps.date ?? date}
        workout={sheetProps.workout}
        template={sheetProps.template}
      />
    </>
  )
}
