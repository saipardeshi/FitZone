import { Pencil } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { IconButton } from '../../components/ui/Button'
import { ConfirmButton } from '../../components/ui/ConfirmButton'
import { api } from '../../lib/api'
import { EXPENSE_CATEGORIES, byId } from '../../lib/constants'
import { relativeDay } from '../../lib/dates'
import { rupees, rupeesExact, toNumber } from '../../lib/format'
import { useSaveMutation } from '../../lib/queries'

/** Expenses grouped by day, newest first. The selected day is highlighted. */
export function ExpenseList({ expenses, selectedDate, onEdit }) {
  const remove = useSaveMutation({ kind: 'expense', mutationFn: api.deleteExpense, success: 'Expense deleted' })

  const days = [...new Set(expenses.map((e) => e.date))].sort().reverse()

  return (
    <div className="space-y-5">
      {days.map((day) => {
        const items = expenses.filter((e) => e.date === day)
        const total = items.reduce((s, e) => s + toNumber(e.amount), 0)
        return (
          <section key={day}>
            <h3 className="mb-2 flex items-baseline justify-between text-sm">
              <span className={day === selectedDate ? 'font-medium text-lime' : 'text-ink-2'}>{relativeDay(day)}</span>
              <span className="text-ink-2">{rupees(total)}</span>
            </h3>
            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {items.map((e) => {
                  const cat = byId(EXPENSE_CATEGORIES, e.category) ?? EXPENSE_CATEGORIES.at(-1)
                  const Icon = cat.icon
                  return (
                    <motion.li
                      key={e.id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="flex items-center gap-1 rounded-2xl border border-line bg-white/[0.03] pr-1.5 transition-colors active:bg-white/[0.06]"
                    >
                      {/* The whole row opens the editor, so phones don't need a separate edit button */}
                      <button
                        type="button"
                        onClick={() => onEdit(e)}
                        title="Edit expense"
                        className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl py-2.5 pl-3 text-left"
                      >
                        <span
                          className="grid size-9 shrink-0 place-items-center rounded-xl"
                          style={{ background: `${cat.color}22`, boxShadow: `inset 0 0 0 1px ${cat.color}55` }}
                        >
                          <Icon className="size-[18px]" style={{ color: cat.color }} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink-1">{cat.label}</span>
                          {e.note && <span className="block truncate text-xs text-ink-2">{e.note}</span>}
                        </span>
                        <span className="shrink-0 text-sm font-semibold">{rupeesExact(e.amount)}</span>
                      </button>
                      <span className="hidden sm:contents">
                        <IconButton label="Edit expense" icon={Pencil} size="icon-sm" onClick={() => onEdit(e)} />
                      </span>
                      <ConfirmButton
                        label="Delete expense"
                        loading={remove.isPending && remove.variables === e.id}
                        onConfirm={() => remove.mutate(e.id)}
                      />
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          </section>
        )
      })}
    </div>
  )
}
