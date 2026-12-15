/**
 * Thin fetch wrapper for the FitZone backend.
 * - Adds the JWT from local storage to every request.
 * - Turns error responses (RFC 9457 problem details) into ApiError with a readable message.
 * - On 401 it clears the session and notifies the auth layer so the app returns to the login page.
 */

const AUTH_KEY = 'fitzone.auth'

export class ApiError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

// ---- session storage -------------------------------------------------------------------------

export function getAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY)
    if (!raw) return null
    const auth = JSON.parse(raw)
    if (!auth?.token || (auth.expiresAt && new Date(auth.expiresAt) <= new Date())) {
      localStorage.removeItem(AUTH_KEY)
      return null
    }
    return auth
  } catch {
    return null
  }
}

export function saveAuth(auth) {
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth))
}

export function clearAuth() {
  localStorage.removeItem(AUTH_KEY)
}

let unauthorizedListener = null

/** The auth provider registers here to hear about expired sessions. Returns an unsubscribe function. */
export function onUnauthorized(listener) {
  unauthorizedListener = listener
  return () => {
    if (unauthorizedListener === listener) unauthorizedListener = null
  }
}

// ---- request ---------------------------------------------------------------------------------

const UNREACHABLE = "Can't reach the FitZone server. Is the backend running on port 8080?"

function fallbackMessage(status) {
  if (status === 403) return "You don't have permission to do that."
  if (status === 404) return 'Not found.'
  if (status === 413) return 'That file is too large.'
  if (status === 429) return 'Too many requests. Wait a moment and try again.'
  if (status >= 500) return UNREACHABLE
  return 'Something went wrong. Please try again.'
}

async function toApiError(res) {
  let data = null
  const type = res.headers.get('content-type') ?? ''
  if (type.includes('json')) {
    try {
      data = await res.json()
    } catch {
      data = null
    }
  }
  // A 5xx without a JSON body comes from the dev proxy, not from Spring: the backend is down.
  const message = data?.detail || data?.title || fallbackMessage(res.status)
  return new ApiError(message, res.status, data?.fieldErrors ?? null)
}

/**
 * Calls /api{path}.
 * @param {string} path  e.g. '/summary'
 * @param {{method?: string, body?: any, params?: object, signal?: AbortSignal, raw?: boolean}} options
 *        body: a plain object (sent as JSON) or FormData; params: query string values (empty ones are skipped);
 *        raw: return the Response instead of parsed JSON.
 */
export async function request(path, { method = 'GET', body, params, signal, raw = false } = {}) {
  const url = new URL(`/api${path}`, window.location.origin)
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value)
  }

  const headers = { Accept: 'application/json' }
  const auth = getAuth()
  if (auth) headers.Authorization = `Bearer ${auth.token}`

  let payload = body
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(url, { method, headers, body: payload, signal })
  } catch (err) {
    if (err?.name === 'AbortError') throw err
    throw new ApiError(UNREACHABLE, 0)
  }

  if (res.status === 401 && path !== '/auth/login') {
    clearAuth()
    unauthorizedListener?.()
    throw new ApiError('Your session has ended. Please log in again.', 401)
  }
  if (!res.ok) throw await toApiError(res)
  if (raw) return res
  if (res.status === 204) return null
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

// ---- endpoints -------------------------------------------------------------------------------

const json = (method, body) => ({ method, body })

export const api = {
  // auth
  login: (username, password) => request('/auth/login', json('POST', { username, password })),
  me: () => request('/auth/me'),

  // dashboard + profile
  summary: (date) => request('/summary', { params: { date } }),
  profile: () => request('/profile'),
  saveProfile: (profile) => request('/profile', json('PUT', profile)),
  calculate: (profile, signal) => request('/profile/calculate', { method: 'POST', body: profile, signal }),

  // food database
  foods: (params, signal) => request('/foods', { params, signal }),
  createFood: (food) => request('/foods', json('POST', food)),
  deleteFood: (id) => request(`/foods/${id}`, { method: 'DELETE' }),

  // meals
  meals: (date) => request('/meals', { params: { date } }),
  createMeal: (meal) => request('/meals', json('POST', meal)),
  updateMeal: (id, meal) => request(`/meals/${id}`, json('PUT', meal)),
  deleteMeal: (id) => request(`/meals/${id}`, { method: 'DELETE' }),

  // workouts
  workouts: (date) => request('/workouts', { params: { date } }),
  createWorkout: (w) => request('/workouts', json('POST', w)),
  updateWorkout: (id, w) => request(`/workouts/${id}`, json('PUT', w)),
  deleteWorkout: (id) => request(`/workouts/${id}`, { method: 'DELETE' }),
  previousExercise: (exercise, before, signal) => request('/workouts/previous', { params: { exercise, before }, signal }),
  exerciseNames: () => request('/workouts/exercise-names'),

  // expenses
  expenses: (params) => request('/expenses', { params }),
  expenseTotals: (date) => request('/expenses/totals', { params: { date } }),
  createExpense: (e) => request('/expenses', json('POST', e)),
  updateExpense: (id, e) => request(`/expenses/${id}`, json('PUT', e)),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),

  // body weight
  weights: (from, to) => request('/weights', { params: { from, to } }),
  saveWeight: (date, weightKg) => request(`/weights/${date}`, json('PUT', { weightKg })),

  // reports
  report: (range, date) => request('/reports', { params: { range, date } }),
  calendar: (month) => request('/reports/calendar', { params: { month } }),

  // AI (all calls go to our backend; the API key never reaches the browser)
  aiStatus: () => request('/ai/status'),
  mealParseText: (text) => request('/ai/meal-parse', json('POST', { text })),
  mealParsePhoto: (image, note) => {
    const form = new FormData()
    form.append('image', image, image.name || 'meal.jpg')
    if (note) form.append('note', note)
    return request('/ai/meal-parse', { method: 'POST', body: form })
  },
  coach: (body) => request('/ai/coach', json('POST', body)),
  weeklyInsight: (date, refresh = false) => request('/ai/weekly-insight', { params: { date, refresh } }),
  workoutSuggestion: (date, refresh = false) => request('/ai/workout-suggestion', { params: { date, refresh } }),
}

/** Downloads a CSV export (needs the auth header, so a plain link won't do). */
export async function downloadCsv(type, from, to) {
  const res = await request(`/export/${type}.csv`, { params: { from, to }, raw: true })
  const blob = await res.blob()
  const disposition = res.headers.get('content-disposition') ?? ''
  const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? `fitzone-${type}.csv`
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
