import { Clock, Pencil, Weight } from 'lucide-react'
import { IconButton } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ConfirmButton } from '../../components/ui/ConfirmButton'
import { api } from '../../lib/api'
import { BODY_PARTS, byId } from '../../lib/constants'
import { formatSets, num, volume } from '../../lib/format'
import { useSaveMutation } from '../../lib/queries'

/** One logged workout: body parts, stats and every exercise with its sets. */
export function WorkoutCard({ workout, onEdit }) {
  const remove = useSaveMutation({ kind: 'workout', mutationFn: api.deleteWorkout, success: 'Workout deleted' })
  const lifted = volume(workout.exercises)

  return (
    <Card as="div" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {workout.bodyParts.map((p) => {
            const part = byId(BODY_PARTS, p)
            const Icon = part?.icon
            return (
              <span
                key={p}
                className="inline-flex items-center gap-1.5 rounded-full border border-lime/40 bg-lime/10 px-3 py-1 text-sm font-medium"
              >
                {Icon && <Icon className="size-3.5 text-lime" aria-hidden />}
                {part?.label ?? p}
              </span>
            )
          })}
        </div>
        <div className="flex items-center gap-1">
          <IconButton label="Edit workout" icon={Pencil} size="icon-sm" onClick={() => onEdit(workout)} />
          <ConfirmButton
            label="Delete workout"
            loading={remove.isPending && remove.variables === workout.id}
            onConfirm={() => remove.mutate(workout.id)}
          />
        </div>
      </div>

      {(workout.durationMinutes != null || lifted > 0) && (
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-ink-2">
          {workout.durationMinutes != null && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden /> {workout.durationMinutes} min
            </span>
          )}
          {lifted > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Weight className="size-4" aria-hidden /> {num(lifted)} kg lifted
            </span>
          )}
        </div>
      )}

      {workout.exercises?.length > 0 && (
        <ol className="mt-4 divide-y divide-line rounded-2xl border border-line bg-black/20">
          {workout.exercises.map((ex, i) => (
            <li key={i} className="flex items-start gap-3 px-3 py-2.5">
              <span className="mt-0.5 grid grid-cols-1 size-6 shrink-0 place-items-center rounded-md bg-white/[0.06] text-xs text-ink-2">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink-1">{ex.name}</p>
                <p className="text-xs text-ink-2">{formatSets(ex.sets)}</p>
                {ex.notes && <p className="mt-0.5 text-xs text-ink-3">{ex.notes}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
      {workout.notes && <p className="mt-3 text-sm text-ink-2">{workout.notes}</p>}
    </Card>
  )
}
