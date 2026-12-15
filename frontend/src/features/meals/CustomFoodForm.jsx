import { Save } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Segmented } from '../../components/ui/Chips'
import { Field, Input, NumberInput } from '../../components/ui/Field'
import { api } from '../../lib/api'
import { toNumber } from '../../lib/format'
import { useSaveMutation } from '../../lib/queries'

const BASIS = [
  { id: 'PER_100G', label: 'Per 100 g' },
  { id: 'PER_PIECE', label: 'Per piece' },
]

/**
 * Saves a food that isn't in the built-in database (home recipes, brands...).
 * Not a <form> because it can sit inside the meal form. onSaved(food) receives the new food.
 */
export function CustomFoodForm({ initialName = '', onSaved, onCancel }) {
  const [food, setFood] = useState({
    name: initialName,
    basis: 'PER_100G',
    servingGrams: '',
    servingLabel: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
  })
  const [showErrors, setShowErrors] = useState(false)
  const set = (key) => (e) => setFood((f) => ({ ...f, [key]: e.target?.value ?? e }))

  const save = useSaveMutation({
    kind: 'food',
    mutationFn: api.createFood,
    success: (saved) => `${saved.name} added to your foods`,
    onSuccess: onSaved,
  })

  const missing = !food.name.trim() || food.calories === '' || food.protein === '' || food.carbs === '' || food.fats === ''
  const perPiece = food.basis === 'PER_PIECE'

  const submit = () => {
    setShowErrors(true)
    if (missing) return
    save.mutate({
      name: food.name.trim(),
      basis: food.basis,
      servingGrams: food.servingGrams === '' ? null : toNumber(food.servingGrams),
      servingLabel: food.servingLabel.trim() || null,
      calories: toNumber(food.calories),
      protein: toNumber(food.protein),
      carbs: toNumber(food.carbs),
      fats: toNumber(food.fats),
      category: 'custom',
    })
  }

  const err = (v) => (showErrors && v === '' ? 'Required' : null)

  // Enter saves this food instead of submitting the meal form around it.
  const onKeyDown = (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="space-y-4" onKeyDown={onKeyDown}>
      <Field label="Name" error={showErrors && !food.name.trim() ? 'Required' : null}>
        <Input value={food.name} onChange={set('name')} maxLength={80} placeholder="e.g. Mom's rajma" />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-ink-2">Nutrition is</span>
        <Segmented options={BASIS} value={food.basis} onChange={set('basis')} label="Nutrition basis" layoutId="food-basis" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={perPiece ? 'Grams per piece' : 'Usual serving (g)'} hint="Optional">
          <NumberInput value={food.servingGrams} onChange={set('servingGrams')} min="0" />
        </Field>
        <Field label="Serving name" hint="Optional, e.g. 1 bowl">
          <Input value={food.servingLabel} onChange={set('servingLabel')} maxLength={60} />
        </Field>
      </div>
      <p className="text-xs text-ink-2">{perPiece ? 'Nutrition for one piece:' : 'Nutrition per 100 g:'}</p>
      <div className="grid grid-cols-4 gap-2">
        {[
          ['calories', 'kcal'],
          ['protein', 'Protein g'],
          ['carbs', 'Carbs g'],
          ['fats', 'Fats g'],
        ].map(([key, label]) => (
          <Field key={key} label={label} error={err(food[key])}>
            <NumberInput value={food[key]} onChange={set(key)} min="0" invalid={!!err(food[key])} className="px-2.5" />
          </Field>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button icon={Save} loading={save.isPending} onClick={submit}>
          Save food
        </Button>
      </div>
    </div>
  )
}
