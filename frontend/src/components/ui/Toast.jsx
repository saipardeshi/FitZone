import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

/** Small notifications at the top of the screen. useToast().success('Saved') / .error(msg) / .info(msg) */

const ToastContext = createContext(null)

const KINDS = {
  success: { icon: CircleCheck, color: 'text-good', label: 'Done' },
  error: { icon: CircleAlert, color: 'text-critical', label: 'Error' },
  info: { icon: Info, color: 'text-lime', label: 'Note' },
}

let nextId = 0

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), [])

  const push = useCallback(
    (kind, message) => {
      const id = ++nextId
      setToasts((list) => [...list.slice(-2), { id, kind, message }])
      setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 3200)
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
    }),
    [push],
  )

  return (
    <ToastContext value={api}>
      {children}
      {createPortal(
        <div
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-[max(0.75rem,env(safe-area-inset-top))] z-[90] flex flex-col items-center gap-2 px-4"
        >
          <AnimatePresence initial={false}>
            {toasts.map((t) => {
              const { icon: Icon, color, label } = KINDS[t.kind]
              return (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: -18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.96 }}
                  className="glass-strong pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl px-4 py-3 text-sm"
                  role={t.kind === 'error' ? 'alert' : 'status'}
                >
                  <Icon className={`mt-0.5 size-[18px] shrink-0 ${color}`} aria-label={label} />
                  <p className="flex-1 text-ink-1">{t.message}</p>
                  <button
                    type="button"
                    onClick={() => dismiss(t.id)}
                    className="-mr-1 rounded-md p-0.5 text-ink-3 hover:text-ink-1"
                    aria-label="Dismiss"
                  >
                    <X className="size-4" />
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>,
        document.body,
      )}
    </ToastContext>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
