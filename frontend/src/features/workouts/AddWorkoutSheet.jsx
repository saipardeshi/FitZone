import { useQuery } from '@tanstack/react-query'
import { Copy, Dumbbell, History, Plus, Trash2, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useId, useState } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { ChipGroup } from '../../components/ui/Chips'
import { Field, Input, NumberInput } from '../../components/ui/Field'
import { Sheet, SheetFooter } from '../../components/ui/Sheet'
import { EmptyState } from '../../components/ui/States'
import { api } from '../../lib/api'
import { BODY_PARTS } from '../../lib/constants'
import { formatDate, relativeDay } from '../../lib/dates'
import { formatSets, toNumber } from '../../lib/format'
import { useDebouncedValue } from '../../lib/hooks'
import { useExerciseNames, useSaveMutation } from '../../lib/queries'

let seq = 0
const key = () => `k${seq++}`

const editableSet = (s = {}) => ({
  key: key(),
  reps: s.reps == null ? '' : String(s.reps),
  weightKg: s.weightKg == null ? '' : String(s.weightKg),
})

const editableExercise = (ex = {}) => ({
  key: key(),
  name: ex.name ?? '',
  notes: ex.notes ?? '',
  sets: (ex.sets?.length ? ex.sets : [{}]).map(editableSet),
})

/**
 * Log or edit a workout.
 * @param workout   existing WorkoutLog to edit (optional)
 * @param template  { bodyParts, durationMinutes, exercises } to start from, e.g. the AI plan (optional)
 */
export function AddWorkoutSheet({ open, onClose, date, workout, template }) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={workout ? 'Edit workout' : 'Log workout'}
      subtitle={relativeDay(workout?.date ?? date)}
      size="lg"
    >
      <WorkoutForm date={workout?.date ?? date} workout={workout} template={template} onDone={onClose} />
    </Sheet>
  )
}

function WorkoutForm({ date, workout, template, onDone }) {
  const start = workout ?? template ?? {}
  const [bodyParts, setBodyParts] = useState(start.bodyParts ?? [])
  const [exercises, setExercises] = useState(() => (start.exercises ?? []).map(editableExercise))
  const [duration, setDuration] = useState(start.durationMinutes == null ? '' : String(start.durationMinutes))
  const [notes, setNotes] = useState(workout?.notes ?? '')
  const [showErrors, setShowErrors] = useState(false)
  const { data: knownNames = [] } = useExerciseNames()
  const datalistId = useId()

  const save = useSaveMutation({
    kind: 'workout',
    mutationFn: (body) => (workout ? api.updateWorkout(workout.id, body) : api.createWorkout(body)),
    success: workout ? 'Workout updated' : 'Workout logged. Nice work!',
    onSuccess: onDone,
  })

  // REST is exclusive: picking it clears the muscle groups, picking a muscle clears REST.
  const onBodyParts = (next) => {
    const added = next.find((p) => !bodyParts.includes(p))
    if (added === 'REST') setBodyParts(['REST'])
    else setBodyParts(next.filter((p) => p !== 'REST'))
  }

  const updateExercise = (k, fn) => setExercises((list) => list.map((ex) => (ex.key === k ? fn(ex) : ex)))

  // Validation
  const cleanSets = (sets) => sets.filter((s) => s.reps !== '' || s.weightKg !== '')
  const exerciseErrors = exercises.map((ex) => {
    if (!ex.name.trim()) return 'Name the exercise'
    const bad = cleanSets(ex.sets).find((s) => {
      const reps = Number(s.reps)
      return s.reps === '' || !Number.isInteger(reps) || reps < 0 || reps > 500 || toNumber(s.weightKg) > 1000
    })
    return bad ? 'Each set needs whole-number reps (0–500)' : null
  })
  const durationError = duration !== '' && (toNumber(duration) < 0 || toNumber(duration) > 600) ? '0–600 minutes' : null
  const formError = !bodyParts.length ? 'Pick at least one body part' : null

  const submit = (e) => {
    e.preventDefault()
    setShowErrors(true)
    if (formError || durationError || exerciseErrors.some(Boolean)) return
    save.mutate({
      date,
      bodyParts,
      durationMinutes: duration === '' ? null : Math.round(toNumber(duration)),
      notes: notes.trim() || null,
      exercises: exercises.map((ex) => ({
        name: ex.name.trim(),
        notes: ex.notes.trim() || null,
        sets: cleanSets(ex.sets).map((s) => ({
          reps: Number(s.reps),
          weightKg: s.weightKg === '' ? null : toNumber(s.weightKg),
        })),
      })),
    })
  }

  return (
    <form onSubmit={submit} className="space-y-6 pt-1">
      <section>
        <h3 className="mb-2 text-sm font-medium text-ink-2">Body parts</h3>
        <ChipGroup options={BODY_PARTS} value={bodyParts} onChange={onBodyParts} multiple label="Body parts trained" />
        {showErrors && formError && (
          <p className="mt-2 text-xs text-[#ff9a9a]" role="alert">
            {formError}
          </p>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-medium text-ink-2">Exercises {exercises.length > 0 && `(${exercises.length})`}</h3>
          <Button variant="ghost" size="sm" icon={Plus} onClick={() => setExercises((l) => [...l, editableExercise()])}>
            Add exercise
          </Button>
        </div>

        <datalist id={datalistId}>
          {knownNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>

        {exercises.length ? (
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {exercises.map((ex, i) => (
                <motion.li
                  key={ex.key}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
                  className="rounded-2xl border border-line bg-white/[0.03] p-3"
                >
                  <ExerciseEditor
                    exercise={ex}
                    index={i}
                    date={date}
                    datalistId={datalistId}
                    error={showErrors ? exerciseErrors[i] : null}
                    onChange={(fn) => updateExercise(ex.key, fn)}
                    onRemove={() => setExercises((l) => l.filter((e2) => e2.key !== ex.key))}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <EmptyState
            icon={Dumbbell}
            title="No exercises yet"
            text="Add exercises with sets, reps and weight. Cardio or rest days can skip this."
            action={
              <Button variant="secondary" size="sm" icon={Plus} onClick={() => setExercises([editableExercise()])}>
                Add exercise
              </Button>
            }
            className="rounded-2xl border border-dashed border-line py-6"
          />
        )}
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <Field label="Duration (min)" hint="Optional" error={showErrors ? durationError : null}>
          <NumberInput value={duration} onChange={(e) => setDuration(e.target.value)} min="0" max="600" />
        </Field>
        <Field label="Notes" hint="Optional">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="How did it feel?" />
        </Field>
      </div>

      <SheetFooter>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {workout ? 'Save changes' : 'Save workout'}
        </Button>
      </SheetFooter>
    </form>
  )
}

function ExerciseEditor({ exercise, index, date, datalistId, error, onChange, onRemove }) {
  const setField = (field) => (e) => onChange((ex) => ({ ...ex, [field]: e.target.value }))
  const updateSet = (k, field, value) =>
    onChange((ex) => ({ ...ex, sets: ex.sets.map((s) => (s.key === k ? { ...s, [field]: value } : s)) }))
  const addSet = () =>
    onChange((ex) => {
      const last = ex.sets.at(-1)
      return { ...ex, sets: [...ex.sets, editableSet(last ? { reps: last.reps, weightKg: last.weightKg } : {})] }
    })
  const removeSet = (k) => onChange((ex) => ({ ...ex, sets: ex.sets.filter((s) => s.key !== k) }))

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="grid grid-cols-1 size-7 shrink-0 place-items-center rounded-lg bg-lime/10 text-xs font-semibold text-lime">{index + 1}</span>
        <Input
          value={exercise.name}
          onChange={setField('name')}
          list={datalistId}
          maxLength={80}
          placeholder="Exercise, e.g. Bench Press"
          aria-label="Exercise name"
          className="flex-1 py-2"
          invalid={!!error && !exercise.name.trim()}
        />
        <IconButton label="Remove exercise" icon={Trash2} size="icon-sm" onClick={onRemove} />
      </div>

      <PreviousHint
        name={exercise.name}
        before={date}
        onCopy={(sets) => onChange((ex) => ({ ...ex, sets: sets.map(editableSet) }))}
      />

      <ol className="mt-3 space-y-2">
        {exercise.sets.map((set, i) => (
          <li key={set.key} className="flex items-center gap-2">
            <span className="w-10 shrink-0 text-xs text-ink-3">Set {i + 1}</span>
            <NumberInput
              value={set.reps}
              onChange={(e) => updateSet(set.key, 'reps', e.target.value)}
              inputMode="numeric"
              min="0"
              placeholder="Reps"
              aria-label={`Set ${i + 1} reps`}
              className="w-20 px-2.5 py-1.5 text-sm"
            />
            <span className="text-xs text-ink-3">×</span>
            <NumberInput
              value={set.weightKg}
              onChange={(e) => updateSet(set.key, 'weightKg', e.target.value)}
              min="0"
              placeholder="kg"
              aria-label={`Set ${i + 1} weight in kg`}
              className="w-24 px-2.5 py-1.5 text-sm"
            />
            <span className="text-xs text-ink-3">kg</span>
            {exercise.sets.length > 1 && (
              <IconButton label={`Remove set ${i + 1}`} icon={X} size="icon-sm" className="ml-auto" onClick={() => removeSet(set.key)} />
            )}
          </li>
        ))}
      </ol>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" icon={Plus} onClick={addSet} className="-ml-2">
          Add set
        </Button>
        <Input
          value={exercise.notes}
          onChange={setField('notes')}
          maxLength={300}
          placeholder="Note (optional)"
          aria-label="Exercise note"
          className="min-w-0 flex-1 py-1.5 text-sm"
        />
      </div>
      {error && (
        <p className="mt-2 text-xs text-[#ff9a9a]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** "Last time (Thu, 12 Dec): 3 × 8 @ 60 kg" for the same exercise, with a button to copy the sets. */
function PreviousHint({ name, before, onCopy }) {
  const exercise = useDebouncedValue(name.trim(), 400)
  const { data } = useQuery({
    queryKey: ['previous', exercise.toLowerCase(), before],
    queryFn: ({ signal }) => api.previousExercise(exercise, before, signal),
    enabled: exercise.length >= 3,
    staleTime: 60_000,
  })
  if (!data || exercise.length < 3) return null
  const sets = data.exercise?.sets ?? []
  return (
    <div className="mt-2 flex items-center gap-2 rounded-xl border border-lime/20 bg-lime/[0.05] px-3 py-2 text-xs">
      <History className="size-3.5 shrink-0 text-lime" aria-hidden />
      <span className="min-w-0 flex-1 text-ink-2">
        Last time ({formatDate(data.date)}): <span className="text-ink-1">{formatSets(sets)}</span>
      </span>
      {sets.length > 0 && (
        <Button variant="ghost" size="sm" icon={Copy} onClick={() => onCopy(sets)} className="-my-1 h-7">
          Use
        </Button>
      )}
    </div>
  )
}
