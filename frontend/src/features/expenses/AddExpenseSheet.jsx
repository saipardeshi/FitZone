import { IndianRupee } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ChipGroup } from '../../components/ui/Chips'
import { Field, Input, NumberInput } from '../../components/ui/Field'
import { Sheet, SheetFooter } from '../../components/ui/Sheet'
import { api } from '../../lib/api'
import { EXPENSE_CATEGORIES } from '../../lib/constants'
import { todayISO } from '../../lib/dates'
import { toNumber } from '../../lib/format'
import { useSaveMutation } from '../../lib/queries'

/** Add or edit a gym-related expense (₹). */
export function AddExpenseSheet({ open, onClose, date, expense }) {
  return (
    <Sheet open={open} onClose={onClose} title={expense ? 'Edit expense' : 'Add expense'} size="sm">
      <ExpenseForm date={expense?.date ?? date} expense={expense} onDone={onClose} />
    </Sheet>
  )
}

function ExpenseForm({ date, expense, onDone }) {
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '')
  const [category, setCategory] = useState(expense?.category ?? 'GYM_FEES')
  const [note, setNote] = useState(expense?.note ?? '')
  const [day, setDay] = useState(date)
  const [showErrors, setShowErrors] = useState(false)

  const save = useSaveMutation({
    kind: 'expense',
    mutationFn: (body) => (expense ? api.updateExpense(expense.id, body) : api.createExpense(body)),
    success: expense ? 'Expense updated' : 'Expense added',
    onSuccess: onDone,
  })

  const value = toNumber(amount)
  const amountError = amount === '' ? 'Enter an amount' : value < 0.01 ? 'Must be more than ₹0' : value > 10_000_000 ? 'Maximum is ₹1,00,00,000' : null

  const submit = (e) => {
    e.preventDefault()
    setShowErrors(true)
    if (amountError || !day) return
    save.mutate({ date: day, amount: Math.round(value * 100) / 100, category, note: note.trim() || null })
  }

  return (
    <form onSubmit={submit} className="space-y-5 pt-1">
      <Field label="Amount" error={showErrors ? amountError : null}>
        <div className="relative">
          <IndianRupee className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-2" aria-hidden />
          <NumberInput
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            min="0"
            placeholder="0"
            autoFocus
            invalid={showErrors && !!amountError}
            className="py-3 pl-10 text-2xl font-semibold"
          />
        </div>
      </Field>

      <div>
        <p className="mb-2 text-sm font-medium text-ink-2">Category</p>
        <ChipGroup options={EXPENSE_CATEGORIES} value={category} onChange={setCategory} label="Category" />
      </div>

      <Field label="Note" hint="Optional, e.g. “Monthly membership” or “MuscleBlaze 1 kg”">
        <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
      </Field>

      <Field label="Date">
        <Input type="date" value={day} max={todayISO()} onChange={(e) => setDay(e.target.value)} />
      </Field>

      <SheetFooter>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {expense ? 'Save changes' : 'Add expense'}
        </Button>
      </SheetFooter>
    </form>
  )
}
