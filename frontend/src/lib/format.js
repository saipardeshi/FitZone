/** Number formatting in Indian style (1,25,000) with rupees. */

const rupeeFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
const rupeeExactFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })

export const toNumber = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(v)
  return Number.isFinite(n) ? n : 0
}

/** ₹1,250 (whole rupees) */
export const rupees = (v) => rupeeFormat.format(toNumber(v))

/** ₹1,250.50 when there are paise, ₹1,250 when the amount is whole (saves space on phones) */
export const rupeesExact = (v) => {
  const n = toNumber(v)
  return Number.isInteger(n) ? rupeeFormat.format(n) : rupeeExactFormat.format(n)
}

/** 1,950 or 12.5 */
export const num = (v, digits = 0) => toNumber(v).toLocaleString('en-IN', { maximumFractionDigits: digits })

export const kcal = (v) => `${num(v)} kcal`
export const grams = (v) => `${num(v)} g`

/** "1 entry", "3 entries", "1 day", "5 days" */
export const count = (n, one, many = `${one}s`) => `${num(n)} ${toNumber(n) === 1 ? one : many}`

/** Clamp 0..1 */
export const clamp01 = (v) => Math.min(1, Math.max(0, toNumber(v)))

/** Percent of target, as a whole number (can exceed 100). */
export const percent = (value, target) => (toNumber(target) > 0 ? Math.round((toNumber(value) / toNumber(target)) * 100) : 0)

/** "PROTEIN_POWDER" -> "Protein powder" */
export function humanize(enumValue) {
  if (!enumValue) return ''
  const s = enumValue.toLowerCase().replace(/_/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Summarises sets: "3 × 8 @ 60 kg" when all sets match, otherwise "8×60 · 8×60 · 6×62.5". */
export function formatSets(sets = []) {
  if (!sets.length) return 'No sets'
  const label = (s) => (s.weightKg ? `${s.reps} × ${num(s.weightKg, 1)} kg` : `${s.reps} reps`)
  const same = sets.every((s) => s.reps === sets[0].reps && (s.weightKg ?? 0) === (sets[0].weightKg ?? 0))
  if (same) {
    const s = sets[0]
    return s.weightKg ? `${sets.length} × ${s.reps} @ ${num(s.weightKg, 1)} kg` : `${sets.length} × ${s.reps} reps`
  }
  return sets.map(label).join(' · ')
}

/** Total lifted volume (reps × kg) for a list of exercises. */
export const volume = (exercises = []) =>
  exercises.reduce((sum, ex) => sum + (ex.sets ?? []).reduce((s, set) => s + toNumber(set.reps) * toNumber(set.weightKg), 0), 0)
