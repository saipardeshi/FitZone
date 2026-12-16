import clsx from 'clsx'
import { CalendarDays, CircleCheck, CircleAlert, PiggyBank, Plus, Receipt, TriangleAlert, Wallet } from 'lucide-react'
import { useState } from 'react'
import { ExpenseDonut } from '../components/charts/Charts'
import { AnimatedNumber } from '../components/ui/AnimatedNumber'
import { Button } from '../components/ui/Button'
import { Card, CardHeader } from '../components/ui/Card'
import { DatePicker } from '../components/ui/DatePicker'
import { Fab } from '../components/ui/Fab'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar } from '../components/ui/Progress'
import { EmptyState, ErrorState, Skeleton, StatusBadge } from '../components/ui/States'
import { AddExpenseSheet } from '../features/expenses/AddExpenseSheet'
import { ExpenseList } from '../features/expenses/ExpenseList'
import { EXPENSE_CATEGORIES, STATUS } from '../lib/constants'
import { formatMonth, monthOf, relativeDay } from '../lib/dates'
import { count, rupees, toNumber } from '../lib/format'
import { useExpenseTotals, useMonthExpenses, useProfile } from '../lib/queries'
import { useSelectedDate } from '../lib/selected-date'

export default function ExpensePage() {
  const { date, setDate } = useSelectedDate()
  const month = monthOf(date)
  const totals = useExpenseTotals(date)
  const list = useMonthExpenses(month)
  const { data: profileView } = useProfile()
  const [sheet, setSheet] = useState(null) // { expense? }
  const [lastSheet, setLastSheet] = useState(null)
  const open = (props) => {
    setSheet(props)
    setLastSheet(props)
  }

  const budget = toNumber(profileView?.profile?.monthlyBudget)
  const t = totals.data
  const byCategory = EXPENSE_CATEGORIES.map((c) => ({ ...c, amount: toNumber(t?.monthByCategory?.[c.id]) }))

  return (
    <>
      <PageHeader
        eyebrow="Money"
        title="Expenses"
        subtitle="Gym fees, supplements, diet and gear"
        actions={
          <>
            <DatePicker value={date} onChange={setDate} />
            {/* On phones this action is the floating button instead */}
            <span className="hidden lg:contents">
              <Button icon={Plus} onClick={() => open({})}>
                Add expense
              </Button>
            </span>
          </>
        }
      />
      <Fab icon={Plus} label="Add expense" onClick={() => open({})} />

      {totals.error && !t ? (
        <ErrorState error={totals.error} onRetry={totals.refetch} />
      ) : !t ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Skeleton className="h-36 rounded-3xl" />
          <Skeleton className="h-36 rounded-3xl" />
        </div>
      ) : (
        <div className={clsx('grid gap-4 sm:grid-cols-2', totals.isPlaceholderData && 'opacity-60')}>
          <Card as="div" interactive>
            <p className="flex items-center gap-2 text-sm text-ink-2">
              <CalendarDays className="size-4" aria-hidden /> {relativeDay(date)}
            </p>
            <AnimatedNumber value={toNumber(t.dayTotal)} format={rupees} className="mt-2 block text-4xl font-semibold tracking-tight" />
          </Card>
          <Card as="div" interactive>
            <p className="flex items-center gap-2 text-sm text-ink-2">
              <Wallet className="size-4" aria-hidden /> {formatMonth(month)}
            </p>
            <AnimatedNumber value={toNumber(t.monthTotal)} format={rupees} className="mt-2 block text-4xl font-semibold tracking-tight" />
            <BudgetLine spent={toNumber(t.monthTotal)} budget={budget} />
          </Card>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Card>
          <CardHeader title="By category" subtitle={formatMonth(month)} icon={PiggyBank} />
          {t ? (
            <>
              <ExpenseDonut data={byCategory} total={toNumber(t.monthTotal)} centerLabel="This month" />
              <ul className="mt-5 space-y-2">
                {byCategory.map((c) => {
                  const share = toNumber(t.monthTotal) > 0 ? Math.round((c.amount / toNumber(t.monthTotal)) * 100) : 0
                  return (
                    <li key={c.id} className={clsx('flex items-center gap-2 text-sm', !c.amount && 'opacity-45')}>
                      <span className="size-2.5 rounded-sm" style={{ background: c.color }} aria-hidden />
                      <span className="flex-1 text-ink-2">{c.label}</span>
                      <span className="w-10 text-right text-xs text-ink-3 tabular-nums">{share}%</span>
                      <span className="w-20 text-right font-medium tabular-nums">{rupees(c.amount)}</span>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : (
            <Skeleton className="mx-auto size-48 rounded-full" />
          )}
        </Card>

        <Card>
          <CardHeader title="This month" subtitle={count(list.data?.length ?? 0, 'entry', 'entries')} icon={Receipt} />
          {list.error && !list.data ? (
            <ErrorState error={list.error} onRetry={list.refetch} compact />
          ) : !list.data ? (
            <div className="space-y-2">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : list.data.length ? (
            <div className={clsx(list.isPlaceholderData && 'opacity-60')}>
              <ExpenseList expenses={list.data} selectedDate={date} onEdit={(expense) => open({ expense })} />
            </div>
          ) : (
            <EmptyState
              icon={Receipt}
              title="No expenses this month"
              text="Track gym fees, protein powder and supplements to see where the money goes."
              action={
                <Button variant="secondary" icon={Plus} onClick={() => open({})}>
                  Add expense
                </Button>
              }
            />
          )}
        </Card>
      </div>

      <AddExpenseSheet open={!!sheet} onClose={() => setSheet(null)} date={date} expense={(sheet ?? lastSheet)?.expense} />
    </>
  )
}

/** Monthly budget meter with a status icon + label (only when a budget is set in the profile). */
function BudgetLine({ spent, budget }) {
  if (!budget) return <p className="mt-3 text-xs text-ink-3">Set a monthly budget in Profile to track it here.</p>
  const ratio = spent / budget
  const status =
    ratio > 1
      ? { icon: CircleAlert, color: STATUS.critical, text: `Over budget by ${rupees(spent - budget)}` }
      : ratio >= 0.8
        ? { icon: TriangleAlert, color: STATUS.warning, text: `${rupees(budget - spent)} left: close to budget` }
        : { icon: CircleCheck, color: STATUS.good, text: `${rupees(budget - spent)} left of ${rupees(budget)}` }
  return (
    <div className="mt-3 space-y-2">
      <ProgressBar value={spent} max={budget} color={ratio > 1 ? STATUS.critical : ratio >= 0.8 ? STATUS.warning : '#c6ff3d'} label="Spent vs monthly budget" />
      <StatusBadge icon={status.icon} color={status.color}>
        {status.text}
      </StatusBadge>
    </div>
  )
}
