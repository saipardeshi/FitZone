import { Database, Sparkles, Trash2, TriangleAlert } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { IconButton } from '../../components/ui/Button'
import { StatusBadge } from '../../components/ui/States'
import { MACROS, STATUS } from '../../lib/constants'
import { MACRO_FIELDS, rowError, setMacro, setQuantity } from '../../lib/foodRows'
import { num } from '../../lib/format'

const FIELD_LABELS = {
  calories: { label: 'kcal', color: '#c6ff3d' },
  protein: { label: 'Protein g', color: MACROS.protein.color },
  carbs: { label: 'Carbs g', color: MACROS.carbs.color },
  fats: { label: 'Fats g', color: MACROS.fats.color },
}

function MiniField({ label, color, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 flex items-center gap-1 text-[11px] text-ink-2">
        {color && <span className="size-1.5 rounded-full" style={{ background: color }} aria-hidden />}
        {label}
      </span>
      {children}
    </label>
  )
}

const miniInput = 'field px-2.5 py-1.5 text-sm'

/**
 * Editable list of food items. Changing a quantity rescales its nutrition;
 * every number can be overridden by hand.
 */
export function FoodRowsEditor({ rows, onChange, showErrors = false }) {
  const update = (key, fn) => onChange(rows.map((row) => (row.key === key ? fn(row) : row)))
  const remove = (key) => onChange(rows.filter((row) => row.key !== key))

  return (
    <ul className="space-y-2">
      <AnimatePresence initial={false}>
        {rows.map((row) => {
          const error = showErrors ? rowError(row) : null
          return (
            <motion.li
              key={row.key}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
              className="rounded-2xl border border-line bg-white/[0.03] p-3"
            >
              <div className="flex items-center gap-2">
                <input
                  value={row.name}
                  onChange={(e) => update(row.key, (r) => ({ ...r, name: e.target.value }))}
                  placeholder="Food name"
                  aria-label="Food name"
                  maxLength={80}
                  className={`${miniInput} flex-1 font-medium`}
                  aria-invalid={(error && !row.name.trim()) || undefined}
                />
                <IconButton label={`Remove ${row.name || 'item'}`} icon={Trash2} size="icon-sm" onClick={() => remove(row.key)} />
              </div>

              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                <MiniField label="Qty">
                  <input
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    value={row.quantity}
                    onChange={(e) => update(row.key, (r) => setQuantity(r, e.target.value))}
                    className={miniInput}
                  />
                </MiniField>
                <MiniField label="Unit">
                  <input
                    value={row.unit}
                    onChange={(e) => update(row.key, (r) => ({ ...r, unit: e.target.value }))}
                    maxLength={20}
                    className={miniInput}
                  />
                </MiniField>
                {MACRO_FIELDS.map((field) => (
                  <MiniField key={field} label={FIELD_LABELS[field].label} color={FIELD_LABELS[field].color}>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      value={row[field]}
                      onChange={(e) => update(row.key, (r) => setMacro(r, field, e.target.value))}
                      className={miniInput}
                    />
                  </MiniField>
                ))}
              </div>

              <RowNotes row={row} error={error} />
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}

function RowNotes({ row, error }) {
  const grams = row.gramsPerUnit ? row.gramsPerUnit * (parseFloat(row.quantity) || 0) : null
  const hasBadges = row.source || row.confidence === 'LOW' || row.hint || grams
  if (!hasBadges && !row.warning && !error) return null
  return (
    <div className="mt-2 space-y-1.5">
      {hasBadges && (
        <div className="flex flex-wrap items-center gap-1.5">
          {row.source === 'DATABASE' && (
            <StatusBadge icon={Database} color="#c6ff3d">
              Food database
            </StatusBadge>
          )}
          {row.source === 'AI_ESTIMATE' && (
            <StatusBadge icon={Sparkles} color="#c6ff3d">
              AI estimate
            </StatusBadge>
          )}
          {row.confidence === 'LOW' && (
            <StatusBadge icon={TriangleAlert} color={STATUS.warning}>
              Low confidence: check it
            </StatusBadge>
          )}
          {row.hint && <span className="text-xs text-ink-3">{row.hint}</span>}
          {grams > 0 && row.unit !== 'g' && <span className="text-xs text-ink-3">≈ {num(grams)} g</span>}
        </div>
      )}
      {row.warning && <p className="text-xs text-ink-2">{row.warning}</p>}
      {error && (
        <p className="text-xs text-[#ff9a9a]" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/** Totals strip under the rows. */
export function RowsTotal({ total }) {
  const items = [
    { label: 'kcal', value: total.calories, color: '#c6ff3d', digits: 0 },
    { label: 'Protein', value: total.protein, color: MACROS.protein.color, digits: 1, unit: 'g' },
    { label: 'Carbs', value: total.carbs, color: MACROS.carbs.color, digits: 1, unit: 'g' },
    { label: 'Fats', value: total.fats, color: MACROS.fats.color, digits: 1, unit: 'g' },
  ]
  return (
    <dl className="grid grid-cols-4 gap-2 rounded-2xl border border-line bg-black/20 p-3">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="flex items-center gap-1 text-[11px] text-ink-2">
            <span className="size-1.5 rounded-full" style={{ background: item.color }} aria-hidden />
            {item.label}
          </dt>
          <dd className="mt-0.5 truncate text-base font-semibold">
            {num(item.value, item.digits)}
            {item.unit && <span className="ml-0.5 text-xs font-normal text-ink-2">{item.unit}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
