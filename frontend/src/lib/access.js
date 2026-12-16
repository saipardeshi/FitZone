/**
 * The optional app password. A hosted FitZone (FITZONE_PASSWORD set on the server) asks for it once per
 * device; the server answers with a 30-day token that api.js sends as "Authorization: Bearer ...".
 * On your own computer there is no password and none of this is used.
 */

const KEY = 'fitzone.access-token'

/** Fired when the server says the password is needed (first visit, token expired, password changed). */
export const LOCKED_EVENT = 'fitzone:locked'

export function getToken() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null // storage blocked (private mode on some browsers)
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(KEY, token)
    else localStorage.removeItem(KEY)
  } catch {
    // storage blocked: the device simply asks again next time
  }
}

export function signalLocked() {
  setToken(null)
  window.dispatchEvent(new Event(LOCKED_EVENT))
}
