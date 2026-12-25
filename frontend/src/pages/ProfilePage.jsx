import { keepPreviousData, useQuery } from '@tanstack/react-query'
import clsx from 'clsx'
import { Calculator, Lock, Save, Sparkles, Target, UserRound, Wallet } from 'lucide-react'
import { useState } from 'react'
import { useAccess } from '../components/AccessGate'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { ChipGroup } from '../components/ui/Chips'
import { Field, Input, NumberInput, Select } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { ErrorState, Skeleton, StatusBadge } from '../components/ui/States'
import { api } from '../lib/api'
import { ACTIVITY_LEVELS, GENDERS, GOALS, MACROS, STATUS } from '../lib/constants'
import { num, toNumber } from '../lib/format'
import { useDebouncedValue } from '../lib/hooks'
import { useAiStatus, useProfile, useSaveMutation } from '../lib/queries'

/** Allowed ranges (same as the backend). */
const LIMITS = {
  age: [13, 90],
  heightCm: [120, 230],
  weightKg: [30, 250],
  calories: [800, 6000],
  protein: [20, 400],
  carbs: [0, 900],
  fats: [10, 300],
}

const OVERRIDE_FIELDS = [
  { key: 'calories', label: 'Calories', unit: 'kcal', color: '#ffffff' },
  { key: 'protein', label: 'Protein', unit: 'g', color: MACROS.protein.color },
  { key: 'carbs', label: 'Carbs', unit: 'g', color: MACROS.carbs.color },
  { key: 'fats', label: 'Fats', unit: 'g', color: MACROS.fats.color },
]

const str = (v) => (v == null ? '' : String(v))

function rangeError(key, value, required = true) {
  if (value === '') return required ? 'Required' : null
  const n = toNumber(value)
  const [min, max] = LIMITS[key]
  return n < min || n > max ? `${min}–${max}` : null
}

export default function ProfilePage() {
  const { data, isPending, error, refetch } = useProfile()
  return (
    <>
      <PageHeader eyebrow="You" title="Profile & goals" subtitle="Your stats set your daily calorie and macro targets" />
      {error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isPending ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-3xl" />
          <Skeleton className="h-96 rounded-3xl" />
        </div>
      ) : (
        // Re-create the form when the saved profile changes (e.g. a weigh-in on Reports updated the
        // weight), so saving never writes old values back.
        <ProfileForm key={data.profile?.updatedAt ?? 'new'} view={data} />
      )}
      <AiStatusCard />
      <DeviceLockCard />
    </>
  )
}

function ProfileForm({ view }) {
  const p = view.profile
  const [form, setForm] = useState({
    name: p?.name ?? '',
    age: str(p?.age),
    heightCm: str(p?.heightCm),
    weightKg: str(p?.weightKg),
    gender: p?.gender ?? 'MALE',
    activityLevel: p?.activityLevel ?? 'MODERATE',
    goal: p?.goal ?? 'MAINTAIN',
    monthlyBudget: str(p?.monthlyBudget),
  })
  const [override, setOverride] = useState({
    calories: str(p?.override?.calories),
    protein: str(p?.override?.protein),
    carbs: str(p?.override?.carbs),
    fats: str(p?.override?.fats),
  })
  const [useOverride, setUseOverride] = useState(Object.values(p?.override ?? {}).some((v) => v != null))
  const [showErrors, setShowErrors] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target?.value ?? e }))

  const errors = {
    age: rangeError('age', form.age),
    heightCm: rangeError('heightCm', form.heightCm),
    weightKg: rangeError('weightKg', form.weightKg),
    monthlyBudget: form.monthlyBudget !== '' && toNumber(form.monthlyBudget) < 0 ? 'Must be 0 or more' : null,
    ...(useOverride ? Object.fromEntries(OVERRIDE_FIELDS.map((f) => [f.key, rangeError(f.key, override[f.key], false)])) : {}),
  }
  const hasErrors = Object.values(errors).some(Boolean)

  const body = {
    name: form.name.trim() || null,
    age: Math.round(toNumber(form.age)),
    heightCm: toNumber(form.heightCm),
    weightKg: toNumber(form.weightKg),
    gender: form.gender,
    activityLevel: form.activityLevel,
    goal: form.goal,
    monthlyBudget: form.monthlyBudget === '' ? null : toNumber(form.monthlyBudget),
    override: useOverride
      ? Object.fromEntries(OVERRIDE_FIELDS.map((f) => [f.key, override[f.key] === '' ? null : Math.round(toNumber(override[f.key]))]))
      : null,
  }

  // Live preview of BMR / TDEE / targets while typing (debounced).
  const previewKey = useDebouncedValue(hasErrors ? null : JSON.stringify(body), 350)
  const plan = useQuery({
    queryKey: ['calculate', previewKey],
    queryFn: ({ signal }) => api.calculate(JSON.parse(previewKey), signal),
    enabled: !!previewKey,
    placeholderData: keepPreviousData,
  })
  const shownPlan = plan.data ?? view.plan

  const save = useSaveMutation({ kind: 'profile', mutationFn: api.saveProfile, success: 'Profile saved: targets updated' })

  const submit = (e) => {
    e.preventDefault()
    setShowErrors(true)
    if (!hasErrors) save.mutate(body)
  }
  const err = (key) => (showErrors ? errors[key] : null)

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="space-y-5">
        <Card>
          <CardHeader title="About you" icon={UserRound} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Name" hint="Optional">
              <Input value={form.name} onChange={set('name')} maxLength={40} autoComplete="given-name" />
            </Field>
            <Field label="Age" error={err('age')}>
              <NumberInput value={form.age} onChange={set('age')} inputMode="numeric" invalid={!!err('age')} />
            </Field>
            <Field label="Height (cm)" error={err('heightCm')}>
              <NumberInput value={form.heightCm} onChange={set('heightCm')} invalid={!!err('heightCm')} />
            </Field>
            <Field label="Weight (kg)" error={err('weightKg')}>
              <NumberInput value={form.weightKg} onChange={set('weightKg')} invalid={!!err('weightKg')} />
            </Field>
          </div>
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium text-ink-2">Gender</p>
            <ChipGroup options={GENDERS} value={form.gender} onChange={set('gender')} label="Gender" />
          </div>
        </Card>

        <Card>
          <CardHeader title="Activity & goal" icon={Target} />
          <Field label="Activity level" hint={ACTIVITY_LEVELS.find((a) => a.id === form.activityLevel)?.hint}>
            <Select options={ACTIVITY_LEVELS} value={form.activityLevel} onChange={set('activityLevel')} />
          </Field>
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Goal">
            {GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="radio"
                aria-checked={form.goal === g.id}
                onClick={() => set('goal')(g.id)}
                className={clsx(
                  'rounded-2xl border p-3 text-left transition-colors',
                  form.goal === g.id ? 'border-lime/60 bg-lime/[0.1] shadow-[0_0_24px_-10px_rgb(255_255_255/0.35)]' : 'border-line bg-white/[0.02] hover:border-line-strong',
                )}
              >
                <p className="font-display-tight text-xl">{g.label}</p>
                <p className="mt-1 text-xs text-ink-2">{g.hint}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Custom targets"
            subtitle="Leave off to use the calculated numbers"
            icon={Calculator}
            action={
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-2">
                <input
                  type="checkbox"
                  checked={useOverride}
                  onChange={(e) => setUseOverride(e.target.checked)}
                  className="size-4 accent-[#ffffff]"
                />
                Set my own
              </label>
            }
          />
          {useOverride ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {OVERRIDE_FIELDS.map((f) => (
                <Field key={f.key} label={`${f.label} (${f.unit})`} error={err(f.key)}>
                  <NumberInput
                    value={override[f.key]}
                    onChange={(e) => setOverride((o) => ({ ...o, [f.key]: e.target.value }))}
                    placeholder={shownPlan ? num(shownPlan.suggested[f.key]) : ''}
                    invalid={!!err(f.key)}
                  />
                </Field>
              ))}
              <p className="col-span-full text-xs text-ink-3">Empty boxes keep the calculated value (shown greyed).</p>
            </div>
          ) : (
            <p className="text-sm text-ink-2">FitZone calculates your targets with the Mifflin-St Jeor formula and your goal.</p>
          )}
        </Card>

        <Card>
          <CardHeader title="Monthly gym budget" subtitle="Optional: tracked on the Expense page" icon={Wallet} />
          <Field error={err('monthlyBudget')}>
            <NumberInput value={form.monthlyBudget} onChange={set('monthlyBudget')} placeholder="e.g. 5000" min="0" />
          </Field>
        </Card>
      </div>

      {/* Live calculation */}
      <div className="lg:sticky lg:top-10 lg:self-start">
        <Card className="overflow-hidden">
          <div className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-lime/10 blur-3xl" aria-hidden />
          <CardHeader title="Your numbers" subtitle={plan.isFetching ? 'Calculating…' : 'Updates as you type'} icon={Sparkles} />
          {shownPlan ? (
            <div className={clsx('space-y-4 transition-opacity', plan.isFetching && 'opacity-60')}>
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-line bg-black/20 p-3">
                  <dt className="text-xs text-ink-2">BMR</dt>
                  <dd className="text-2xl font-semibold">{num(shownPlan.bmr)}</dd>
                  <dd className="text-[11px] text-ink-3">kcal at rest</dd>
                </div>
                <div className="rounded-2xl border border-line bg-black/20 p-3">
                  <dt className="text-xs text-ink-2">TDEE</dt>
                  <dd className="text-2xl font-semibold">{num(shownPlan.tdee)}</dd>
                  <dd className="text-[11px] text-ink-3">kcal to maintain</dd>
                </div>
              </dl>
              <div>
                <p className="mb-2 text-sm font-medium text-ink-2">Daily targets</p>
                <ul className="space-y-2">
                  {OVERRIDE_FIELDS.map((f) => {
                    const custom = useOverride && override[f.key] !== ''
                    return (
                      <li key={f.key} className="flex items-center gap-2 rounded-xl border border-line bg-white/[0.03] px-3 py-2">
                        <span className="size-2 rounded-full" style={{ background: f.color }} aria-hidden />
                        <span className="flex-1 text-sm text-ink-2">{f.label}</span>
                        {custom && <span className="text-[10px] tracking-wider text-ink-3 uppercase">custom</span>}
                        <span className="font-semibold">
                          {num(shownPlan.targets[f.key])}
                          <span className="ml-0.5 text-xs font-normal text-ink-2">{f.unit}</span>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          ) : (
            <p className="text-sm text-ink-2">Fill in age, height and weight to see your BMR, TDEE and targets.</p>
          )}
          {plan.error && <ErrorState error={plan.error} compact className="mt-3" />}
          <Button type="submit" size="lg" icon={Save} loading={save.isPending} className="mt-5 w-full">
            Save profile
          </Button>
          {showErrors && hasErrors && <p className="mt-2 text-center text-xs text-[#ff9a9a]">Fix the highlighted fields first.</p>}
        </Card>
      </div>
    </form>
  )
}

/** Hosted FitZone only: lock this device again (e.g. after using a friend's phone). */
function DeviceLockCard() {
  const { required, lock } = useAccess()
  if (!required) return null
  return (
    <Card className="mt-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <p className="text-sm text-ink-2">This device</p>
          <p className="font-medium">Unlocked with the FitZone password</p>
        </div>
        <Button variant="secondary" icon={Lock} onClick={lock}>
          Lock
        </Button>
      </div>
    </Card>
  )
}

/** Shows whether the backend has a Claude API key, so it's clear why AI features may be off. */
function AiStatusCard() {
  const { data: status } = useAiStatus()
  return (
    <Card className="mt-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex-1">
          <p className="text-sm text-ink-2">AI features</p>
          <p className="font-medium">Meal logger, coach, insights and workout plans</p>
        </div>
        {status &&
          (status.configured ? (
            <StatusBadge icon={Sparkles} color={STATUS.good}>
              AI on · {status.model}
            </StatusBadge>
          ) : (
            <StatusBadge icon={Sparkles} color={STATUS.warning}>
              AI off: ANTHROPIC_API_KEY not set
            </StatusBadge>
          ))}
      </div>
    </Card>
  )
}
