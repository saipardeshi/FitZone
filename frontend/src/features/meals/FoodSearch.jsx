import { LoaderCircle, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Input } from '../../components/ui/Field'
import { ErrorState } from '../../components/ui/States'
import { num } from '../../lib/format'
import { useDebouncedValue } from '../../lib/hooks'
import { useFoodSearch } from '../../lib/queries'

/** "135 kcal per 1 wada (50 g)", "228 kcal per 1 plate (2 idli + …) · 230 g" or "158 kcal per 100 g". */
export function describeFood(food) {
  if (food.basis === 'PER_PIECE') {
    const label = food.servingLabel || 'piece'
    // Most labels already say the weight ("1 dosa (80 g)"); add it only when they don't.
    const grams = food.servingGrams && !/\d\s*g\b/.test(label) ? ` · ${num(food.servingGrams)} g` : ''
    return `${num(food.calories)} kcal per ${label}${grams}`
  }
  const serving = food.servingLabel ? ` · serving ${food.servingLabel}` : ''
  return `${num(food.calories)} kcal per 100 g${serving}`
}

/**
 * Searches the food database (built-in Indian foods + custom foods).
 * Picking a result adds it with its nutrition filled in. Enter picks the first match.
 */
export function FoodSearch({ onPick, onCreateCustom }) {
  const [query, setQuery] = useState('')
  const debounced = useDebouncedValue(query.trim(), 200)
  const { data: foods = [], isFetching, error, refetch } = useFoodSearch(debounced)

  const pick = (food) => {
    onPick(food)
    setQuery('')
  }

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" aria-hidden />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              if (foods[0]) pick(foods[0])
            }
          }}
          placeholder="Search: poha, idli, dosa, eggs…"
          aria-label="Search foods"
          className="pr-9 pl-9"
        />
        {isFetching && (
          <LoaderCircle className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-ink-3" aria-hidden />
        )}
      </div>

      {error && <ErrorState compact error={error} onRetry={refetch} className="mt-2" />}

      <ul className="mt-2 max-h-60 space-y-0.5 overflow-y-auto pr-1" aria-label="Food results">
        {foods.map((food) => (
          <li key={food.id}>
            <button
              type="button"
              onClick={() => pick(food)}
              className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/[0.05]"
            >
              <span className="grid grid-cols-1 size-7 shrink-0 place-items-center rounded-lg border border-line bg-white/[0.03] text-ink-2 transition-colors group-hover:border-lime/50 group-hover:text-lime">
                <Plus className="size-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-ink-1">
                  {food.name}
                  {food.custom && <span className="ml-2 text-[10px] font-semibold tracking-wider text-lime uppercase">Custom</span>}
                </span>
                <span className="block truncate text-xs text-ink-2">{describeFood(food)}</span>
              </span>
              <span className="shrink-0 text-xs text-ink-2">{num(food.protein, 1)} g protein</span>
            </button>
          </li>
        ))}
        {!foods.length && !isFetching && !error && (
          <li className="px-3 py-4 text-sm text-ink-2">
            No match{debounced ? ` for “${debounced}”` : ''}.{' '}
            {onCreateCustom && (
              <button type="button" className="font-medium text-lime hover:underline" onClick={() => onCreateCustom(debounced)}>
                Create a custom food
              </button>
            )}
          </li>
        )}
      </ul>
    </div>
  )
}
