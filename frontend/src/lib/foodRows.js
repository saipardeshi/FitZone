import { toNumber } from './format'

/**
 * Editable food rows used by the manual meal form and the AI meal review.
 *
 * A row keeps its inputs as strings (so typing "1." works) plus `per`: nutrition per one unit of
 * quantity. Changing the quantity rescales the nutrition; editing a nutrition value updates `per`.
 */

export const MACRO_FIELDS = ['calories', 'protein', 'carbs', 'fats']

let seq = 0
const newKey = () => `row-${Date.now().toString(36)}-${(seq++).toString(36)}`
const round1 = (n) => Math.round(n * 10) / 10
const text = (n) => String(round1(n))

function build({ key = newKey(), foodItemId = null, name, quantity, unit, gramsPerUnit = null, hint = null, per, extra = {} }) {
  const row = { key, foodItemId, name, quantity: String(quantity), unit, gramsPerUnit, hint, per, ...extra }
  for (const f of MACRO_FIELDS) row[f] = text(per[f] * quantity)
  return row
}

/** Serving words that read better than "piece" ("1 plate (2 idli + …)" -> "plate"). */
const SERVING_UNITS = /^1 (plate|bowl|katori|cup|glass|scoop)\b/i

/** From a food-database entry: 1 piece, or one serving (or 100 g) for per-100 g foods. */
export function rowFromFood(food) {
  const perPiece = food.basis === 'PER_PIECE'
  const quantity = perPiece ? 1 : (food.servingGrams ?? 100)
  const divisor = perPiece ? 1 : 100
  const per = Object.fromEntries(MACRO_FIELDS.map((f) => [f, toNumber(food[f]) / divisor]))
  const pieceUnit = food.servingLabel?.match(SERVING_UNITS)?.[1].toLowerCase() ?? 'piece'
  return build({
    foodItemId: food.id,
    name: food.name,
    quantity,
    unit: perPiece ? pieceUnit : 'g',
    gramsPerUnit: perPiece ? (food.servingGrams ?? null) : 1,
    hint: food.servingLabel,
    per,
  })
}

/** From a saved meal item or an AI-parsed item (nutrition is for the whole quantity). */
export function rowFromItem(item, extra = {}) {
  const quantity = toNumber(item.quantity) || 1
  const per = Object.fromEntries(MACRO_FIELDS.map((f) => [f, toNumber(item[f]) / quantity]))
  return build({
    foodItemId: item.foodItemId ?? null,
    name: item.name,
    quantity,
    unit: item.unit || 'serving',
    gramsPerUnit: item.grams ? item.grams / quantity : null,
    per,
    extra,
  })
}

/** An empty row for something that isn't in the database. */
export function blankRow() {
  return {
    key: newKey(),
    foodItemId: null,
    name: '',
    quantity: '1',
    unit: 'serving',
    gramsPerUnit: null,
    hint: null,
    per: { calories: 0, protein: 0, carbs: 0, fats: 0 },
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
  }
}

export function setQuantity(row, value) {
  const q = toNumber(value)
  const next = { ...row, quantity: value }
  if (q > 0) for (const f of MACRO_FIELDS) next[f] = text(row.per[f] * q)
  return next
}

export function setMacro(row, field, value) {
  const q = toNumber(row.quantity)
  return { ...row, [field]: value, per: { ...row.per, [field]: q > 0 ? toNumber(value) / q : row.per[field] } }
}

export function rowError(row) {
  if (!row.name.trim()) return 'Add a name'
  const q = toNumber(row.quantity)
  if (q <= 0) return 'Quantity must be more than 0'
  if (q > 5000) return 'Quantity is too large'
  return null
}

/** The API's MealItem shape. */
export function toMealItem(row) {
  const q = toNumber(row.quantity)
  return {
    foodItemId: row.foodItemId,
    name: row.name.trim(),
    quantity: q,
    unit: row.unit?.trim() || null,
    grams: row.gramsPerUnit ? Math.min(5000, round1(row.gramsPerUnit * q)) : null,
    calories: round1(toNumber(row.calories)),
    protein: round1(toNumber(row.protein)),
    carbs: round1(toNumber(row.carbs)),
    fats: round1(toNumber(row.fats)),
  }
}

export function rowsTotal(rows) {
  const total = { calories: 0, protein: 0, carbs: 0, fats: 0 }
  for (const row of rows) for (const f of MACRO_FIELDS) total[f] += toNumber(row[f])
  return total
}
