/**
 * Date helpers. The API uses plain calendar dates ("2026-12-15"), so we work with local dates
 * and never convert through UTC (which would shift the day for users in India).
 */

const pad = (n) => String(n).padStart(2, '0')

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const todayISO = () => toISO(new Date())

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d || 1)
}

export function addDays(iso, days) {
  const d = parseISO(iso)
  d.setDate(d.getDate() + days)
  return toISO(d)
}

/** "2026-12-15" -> "2026-12" */
export const monthOf = (iso) => iso.slice(0, 7)

export function addMonths(month, n) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export const firstOfMonth = (month) => `${month}-01`

export function lastOfMonth(month) {
  const [y, m] = month.split('-').map(Number)
  return toISO(new Date(y, m, 0))
}

export function formatDate(iso, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return parseISO(iso).toLocaleDateString('en-IN', options)
}

export const formatMonth = (month) => parseISO(`${month}-01`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

/** "Today", "Yesterday", "Tomorrow" or "Mon, 14 Dec". */
export function relativeDay(iso) {
  const today = todayISO()
  if (iso === today) return 'Today'
  if (iso === addDays(today, -1)) return 'Yesterday'
  if (iso === addDays(today, 1)) return 'Tomorrow'
  return formatDate(iso)
}

export function greeting(date = new Date()) {
  const h = date.getHours()
  if (h < 5) return 'Late night'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

/** The meal type that fits the current time, used as a default when logging. */
export function mealTypeForNow(date = new Date()) {
  const h = date.getHours()
  if (h < 11) return 'BREAKFAST'
  if (h < 16) return 'LUNCH'
  if (h < 19) return 'SNACK'
  return 'DINNER'
}

export function formatTime(instant) {
  if (!instant) return ''
  return new Date(instant).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}
