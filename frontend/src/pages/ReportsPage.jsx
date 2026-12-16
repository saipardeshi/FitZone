import clsx from 'clsx'
import {
  Beef,
  CalendarDays,
  ChartColumn,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  IndianRupee,
  Save,
  Scale,
  Table,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useState } from 'react'
import { CalendarHeatmap } from '../components/charts/CalendarHeatmap'
import { CaloriesChart, CategoryBars, TrendChart } from '../components/charts/Charts'
import { AnimatedNumber } from '../components/ui/AnimatedNumber'
import { Button, IconButton } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { Segmented } from '../components/ui/Chips'
import { NumberInput } from '../components/ui/Field'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States'
import { AchievementsGrid } from '../features/reports/Achievements'
import { DaySheet } from '../features/reports/DaySheet'
import { ExportCard } from '../features/reports/ExportCard'
import { WeeklyInsightCard } from '../features/reports/WeeklyInsightCard'
import { api } from '../lib/api'
import { CHART, EXPENSE_CATEGORIES, MACROS } from '../lib/constants'
import { addMonths, formatDate, formatMonth, monthOf, todayISO } from '../lib/dates'
import { count, num, rupees, toNumber } from '../lib/format'
import { useCalendar, useReport, useSaveMutation } from '../lib/queries'

const RANGES = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
]

export default function ReportsPage() {
  const [range, setRange] = useState('week')
  const today = todayISO()
  const { data: report, isPending, error, refetch, isPlaceholderData } = useReport(range, today)

  return (
    <>
      <PageHeader
        eyebrow="Progress"
        title="Reports"
        subtitle="Trends, streaks and badges"
        actions={<Segmented options={RANGES} value={range} onChange={setRange} label="Report range" layoutId="report-range" />}
      />

      {error && !report ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : isPending ? (
        <ReportSkeleton />
      ) : (
        <div className={clsx('space-y-5 transition-opacity', isPlaceholderData && 'opacity-60')}>
          <Highlights report={report} />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <ChartCard
              title="Calories vs goal"
              subtitle={`Average ${num(report.averages.calories)} kcal on logged days`}
              icon={Flame}
              table={{
                columns: [
                  { key: 'date', label: 'Day', format: (d) => formatDate(d) },
                  { key: 'calories', label: 'kcal', format: (v) => num(v), align: 'right' },
                ],
                rows: report.days,
              }}
            >
              <CaloriesChart days={report.days} target={report.targets.calories} />
            </ChartCard>

            <ChartCard
              title="Protein trend"
              subtitle={`Goal ${num(report.targets.protein)} g · hit on ${count(report.proteinGoalHitDays, 'day')}`}
              icon={Beef}
              table={{
                columns: [
                  { key: 'date', label: 'Day', format: (d) => formatDate(d) },
                  { key: 'protein', label: 'Protein g', format: (v) => num(v, 1), align: 'right' },
                ],
                rows: report.days,
              }}
            >
              <TrendChart data={report.days} dataKey="protein" name="Protein" color={MACROS.protein.color} goal={report.targets.protein} unit=" g" area />
            </ChartCard>

            <WeightCard report={report} />

            <ChartCard
              title="Spending by category"
              subtitle={`${rupees(report.expenseTotal)} in this ${range}`}
              icon={IndianRupee}
              table={{
                columns: [
                  { key: 'label', label: 'Category' },
                  { key: 'amount', label: 'Amount', format: rupees, align: 'right' },
                ],
                rows: categoryRows(report),
              }}
            >
              {toNumber(report.expenseTotal) > 0 ? (
                <CategoryBars data={categoryRows(report)} />
              ) : (
                <EmptyState icon={IndianRupee} title="No spending logged" text={`Nothing spent in this ${range}.`} />
              )}
            </ChartCard>
          </div>
        </div>
      )}

      <div className="mt-5 space-y-5">
        <CalendarCard />
        <WeeklyInsightCard />
        {report && <AchievementsGrid achievements={report.achievements} />}
        <ExportCard from={report?.from} to={report?.to} />
      </div>
    </>
  )
}

const categoryRows = (report) =>
  EXPENSE_CATEGORIES.map((c) => {
    const found = report.expenseByCategory.find((e) => e.category === c.id)
    return { ...c, amount: toNumber(found?.amount) }
  }).filter((c) => c.amount > 0)

function Highlights({ report }) {
  const tiles = [
    {
      label: 'Current streak',
      Icon: Flame,
      value: report.streak.current,
      unit: report.streak.current === 1 ? 'day' : 'days',
      note: `Best: ${count(report.streak.best, 'day')}`,
      glow: report.streak.current > 0,
    },
    { label: 'Avg calories', Icon: Target, value: report.averages.calories, unit: 'kcal', note: `Goal ${num(report.targets.calories)} · hit ${report.calorieGoalHitDays}×` },
    { label: 'Avg protein', Icon: Beef, value: report.averages.protein, unit: 'g', note: `Goal ${num(report.targets.protein)} g · hit ${report.proteinGoalHitDays}×` },
    { label: 'Workouts', Icon: Dumbbell, value: report.workoutCount, unit: report.workoutCount === 1 ? 'session' : 'sessions', note: `${count(report.daysLogged, 'day')} with food logged` },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {tiles.map((t) => (
        <Card as="div" key={t.label} interactive className={clsx(t.glow && 'glow-lime')}>
          <p className="flex items-center justify-between text-sm text-ink-2">
            {t.label}
            <t.Icon className={clsx('size-4', t.glow ? 'text-lime' : 'text-ink-3')} aria-hidden />
          </p>
          <p className="mt-2 flex items-baseline gap-1.5">
            <AnimatedNumber value={t.value} className="text-3xl font-semibold tracking-tight" />
            <span className="text-sm text-ink-2">{t.unit}</span>
          </p>
          <p className="mt-1 text-xs text-ink-2">{t.note}</p>
        </Card>
      ))}
    </div>
  )
}

/** Card with a chart, and a table view of the same numbers (for screen readers and exact values). */
function ChartCard({ title, subtitle, icon, table, children, className }) {
  const [asTable, setAsTable] = useState(false)
  return (
    <Card className={className}>
      <CardHeader
        title={title}
        subtitle={subtitle}
        icon={icon}
        action={
          table && (
            <IconButton
              label={asTable ? 'Show chart' : 'Show table'}
              icon={asTable ? ChartColumn : Table}
              size="icon-sm"
              onClick={() => setAsTable((v) => !v)}
            />
          )
        }
      />
      {asTable ? <DataTable {...table} /> : children}
    </Card>
  )
}

function DataTable({ columns, rows }) {
  if (!rows.length) return <p className="text-sm text-ink-3">No data.</p>
  return (
    <div className="max-h-64 overflow-y-auto rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-surface-2 text-xs text-ink-2">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={clsx('px-3 py-2 font-medium', c.align === 'right' ? 'text-right' : 'text-left')}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, i) => (
            <tr key={row.date ?? row.id ?? i}>
              {columns.map((c) => (
                <td key={c.key} className={clsx('px-3 py-1.5', c.align === 'right' ? 'text-right tabular-nums' : 'text-ink-2')}>
                  {c.format ? c.format(row[c.key]) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Weight trend plus a quick "log today's weight" form. */
function WeightCard({ report }) {
  const today = todayISO()
  const [weight, setWeight] = useState('')
  const save = useSaveMutation({
    kind: 'weight',
    mutationFn: (kg) => api.saveWeight(today, kg),
    success: (w) => `Weight saved: ${num(w.weightKg, 1)} kg`,
    onSuccess: () => setWeight(''),
  })
  const points = report.days.filter((d) => d.weightKg != null)
  const change = report.weight?.change
  const kg = toNumber(weight)
  const valid = kg >= 30 && kg <= 250 // same range as the profile weight

  return (
    <ChartCard
      title="Weight trend"
      subtitle={
        change != null ? (
          <span className="inline-flex items-center gap-1">
            {change > 0 ? <TrendingUp className="size-4" aria-hidden /> : <TrendingDown className="size-4" aria-hidden />}
            {change > 0 ? '+' : ''}
            {num(change, 1)} kg this period ({num(report.weight.start, 1)} → {num(report.weight.end, 1)})
          </span>
        ) : (
          'Log your weight to see the trend'
        )
      }
      icon={Scale}
      table={{
        columns: [
          { key: 'date', label: 'Day', format: (d) => formatDate(d) },
          { key: 'weightKg', label: 'kg', format: (v) => num(v, 1), align: 'right' },
        ],
        rows: points,
      }}
    >
      {points.length ? (
        <TrendChart data={report.days} dataKey="weightKg" name="Weight" color={CHART.lime} unit=" kg" zeroBased={false} />
      ) : (
        <EmptyState icon={Scale} title="No weigh-ins yet" text="Weigh yourself in the morning for the most consistent trend." />
      )}
      <form
        className="mt-4 flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) save.mutate(kg)
        }}
      >
        <NumberInput
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          placeholder="Today's weight (kg)"
          aria-label="Today's weight in kg"
          min="30"
          max="250"
          className="flex-1"
        />
        <Button type="submit" icon={Save} loading={save.isPending} disabled={!valid}>
          Save
        </Button>
      </form>
    </ChartCard>
  )
}

function CalendarCard() {
  const [month, setMonth] = useState(() => monthOf(todayISO()))
  const [selected, setSelected] = useState(null)
  const [open, setOpen] = useState(false)
  const { data: days, error, refetch, isPlaceholderData } = useCalendar(month)
  const { data: report } = useReport('week', todayISO())
  const thisMonth = monthOf(todayISO())

  return (
    <Card>
      <CardHeader
        title="History"
        subtitle={formatMonth(month)}
        icon={CalendarDays}
        action={
          <>
            <IconButton label="Previous month" icon={ChevronLeft} size="icon-sm" onClick={() => setMonth((m) => addMonths(m, -1))} />
            <IconButton
              label="Next month"
              icon={ChevronRight}
              size="icon-sm"
              disabled={month >= thisMonth}
              onClick={() => setMonth((m) => addMonths(m, 1))}
            />
          </>
        }
      />
      {error && !days ? (
        <ErrorState error={error} onRetry={refetch} compact />
      ) : !days ? (
        <Skeleton className="h-72" />
      ) : (
        <div className={clsx('mx-auto max-w-xl transition-opacity', isPlaceholderData && 'opacity-60')}>
          <CalendarHeatmap
            month={month}
            days={days}
            target={report?.targets?.calories}
            selected={open ? selected : null}
            onSelect={(d) => {
              setSelected(d)
              setOpen(true)
            }}
          />
        </div>
      )}
      <DaySheet date={selected} open={open} onClose={() => setOpen(false)} />
    </Card>
  )
}

function ReportSkeleton() {
  return (
    <div className="space-y-5" aria-label="Loading reports">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-3xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-72 rounded-3xl" />
        ))}
      </div>
    </div>
  )
}
