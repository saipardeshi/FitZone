import { ChevronDown, Plus, Sparkles, UtensilsCrossed } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { ChipGroup } from '../../components/ui/Chips'
import { Field, Input } from '../../components/ui/Field'
import { Sheet, SheetFooter } from '../../components/ui/Sheet'
import { EmptyState } from '../../components/ui/States'
import { api } from '../../lib/api'
import { MEAL_TYPES } from '../../lib/constants'
import { mealTypeForNow, relativeDay } from '../../lib/dates'
import { blankRow, rowError, rowFromFood, rowFromItem, rowsTotal, toMealItem } from '../../lib/foodRows'
import { useSaveMutation } from '../../lib/queries'
import { AiMealInput } from './AiMealInput'
import { CustomFoodForm } from './CustomFoodForm'
import { FoodRowsEditor, RowsTotal } from './FoodRowsEditor'
import { FoodSearch } from './FoodSearch'

/**
 * Add or edit a meal.
 * @param meal     existing MealLog to edit (optional)
 * @param initial  { rows, mealType, source, notes, warnings } prefilled from the AI logger (optional)
 */
export function AddMealSheet({ open, onClose, date, mealType, meal, initial }) {
  return (
    <Sheet open={open} onClose={onClose} title={meal ? 'Edit meal' : 'Log a meal'} subtitle={relativeDay(meal?.date ?? date)} size="lg">
      <MealForm date={meal?.date ?? date} defaultType={mealType} meal={meal} initial={initial} onDone={onClose} />
    </Sheet>
  )
}

function MealForm({ date, defaultType, meal, initial, onDone }) {
  const [mealType, setMealType] = useState(meal?.mealType ?? initial?.mealType ?? defaultType ?? mealTypeForNow())
  // True once the meal type was set on purpose (editing, opened from a meal card, or tapped a chip);
  // until then the AI's suggested meal type may replace the time-of-day guess.
  const [typeChosen, setTypeChosen] = useState(Boolean(meal || initial?.mealType || defaultType))
  const chooseType = (type) => {
    setMealType(type)
    setTypeChosen(true)
  }
  const [rows, setRows] = useState(() => meal?.items.map((item) => rowFromItem(item)) ?? initial?.rows ?? [])
  const [source, setSource] = useState(meal?.source ?? initial?.source ?? 'MANUAL')
  const [note, setNote] = useState(meal?.note ?? '')
  const [aiInfo, setAiInfo] = useState(initial ? { notes: initial.notes, warnings: initial.warnings } : null)
  const [aiOpen, setAiOpen] = useState(!meal && !initial)
  const [customName, setCustomName] = useState(null) // string while the custom-food form is open
  const [showErrors, setShowErrors] = useState(false)

  const save = useSaveMutation({
    kind: 'meal',
    mutationFn: (body) => (meal ? api.updateMeal(meal.id, body) : api.createMeal(body)),
    success: meal ? 'Meal updated' : 'Meal saved',
    onSuccess: onDone,
  })

  const onAiParsed = (result) => {
    setRows((current) => [...current, ...result.rows])
    if (!typeChosen && result.mealType) chooseType(result.mealType)
    if (source === 'MANUAL') setSource(result.source)
    setAiInfo({ notes: result.notes, warnings: result.warnings })
    setAiOpen(false)
  }

  const submit = (e) => {
    e.preventDefault()
    setShowErrors(true)
    if (!rows.length || rows.some(rowError)) return
    save.mutate({
      date,
      mealType,
      items: rows.map(toMealItem),
      note: note.trim().slice(0, 300) || null,
      source,
    })
  }

  const total = rowsTotal(rows)

  return (
    <form onSubmit={submit} className="space-y-6 pt-1">
      <ChipGroup options={MEAL_TYPES} value={mealType} onChange={chooseType} label="Meal type" />

      {/* AI quick fill */}
      <section className="rounded-2xl border border-lime/20 bg-lime/[0.04] p-3">
        <button
          type="button"
          onClick={() => setAiOpen((o) => !o)}
          className="flex w-full items-center gap-2 text-left text-sm font-medium"
          aria-expanded={aiOpen}
        >
          <Sparkles className="size-4 text-lime" aria-hidden />
          Describe it or snap a photo
          <span className="ml-1 hidden text-xs font-normal text-ink-2 sm:inline">AI fills in the items</span>
          <ChevronDown className={`ml-auto size-4 text-ink-2 transition-transform ${aiOpen ? 'rotate-180' : ''}`} aria-hidden />
        </button>
        <AnimatePresence initial={false}>
          {aiOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="pt-3">
                <AiMealInput onParsed={onAiParsed} rows={2} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {aiInfo && (aiInfo.notes || aiInfo.warnings?.length > 0) && (
        <div className="rounded-2xl border border-line bg-white/[0.03] p-3 text-sm text-ink-2">
          {aiInfo.notes && <p>{aiInfo.notes}</p>}
          {aiInfo.warnings?.map((w) => (
            <p key={w} className="mt-1">
              • {w}
            </p>
          ))}
          <p className="mt-2 text-xs text-ink-3">Check the numbers below and edit anything that looks off before saving.</p>
        </div>
      )}

      {/* Database search */}
      <section>
        <h3 className="mb-2 text-sm font-medium text-ink-2">Add from food database</h3>
        {customName === null ? (
          <FoodSearch onPick={(food) => setRows((r) => [...r, rowFromFood(food)])} onCreateCustom={setCustomName} />
        ) : (
          <div className="rounded-2xl border border-line bg-white/[0.03] p-4">
            <h4 className="mb-3 font-medium">New custom food</h4>
            <CustomFoodForm
              initialName={customName}
              onCancel={() => setCustomName(null)}
              onSaved={(food) => {
                setRows((r) => [...r, rowFromFood(food)])
                setCustomName(null)
              }}
            />
          </div>
        )}
      </section>

      {/* Items */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-medium text-ink-2">Items {rows.length > 0 && `(${rows.length})`}</h3>
          <Button variant="ghost" size="sm" icon={Plus} onClick={() => setRows((r) => [...r, blankRow()])}>
            Add by hand
          </Button>
        </div>
        {rows.length ? (
          <>
            <FoodRowsEditor rows={rows} onChange={setRows} showErrors={showErrors} />
            <div className="mt-3">
              <RowsTotal total={total} />
            </div>
          </>
        ) : (
          <EmptyState
            icon={UtensilsCrossed}
            title="No items yet"
            text="Search the food database, describe the meal for the AI, or add an item by hand."
            className="rounded-2xl border border-dashed border-line py-6"
          />
        )}
        {showErrors && !rows.length && (
          <p className="mt-2 text-xs text-[#ff9a9a]" role="alert">
            Add at least one item.
          </p>
        )}
      </section>

      <Field label="Note" hint="Optional">
        <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. post-workout" />
      </Field>

      <SheetFooter>
        <Button variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={save.isPending}>
          {meal ? 'Save changes' : 'Save meal'}
        </Button>
      </SheetFooter>
    </form>
  )
}
