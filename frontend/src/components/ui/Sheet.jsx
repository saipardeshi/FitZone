import { X } from 'lucide-react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useMediaQuery } from '../../lib/hooks'
import { IconButton } from './Button'

/**
 * Modal panel: a bottom sheet on phones, a centred dialog on larger screens.
 * Closes on Escape, backdrop click, and (on phones) swiping the handle/title area down.
 * Locks page scroll while open.
 * Content mounts only while open, so forms inside start fresh each time.
 * Forms end with <SheetFooter> (sticky action bar); other content should add its own bottom padding.
 */
export function Sheet({ open, onClose, title, subtitle, children, size = 'md' }) {
  const wide = useMediaQuery('(min-width: 640px)')
  const titleId = useId()
  const panelRef = useRef(null)
  // Keep the latest onClose without re-running the open/close effect (which would steal focus).
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current()
    window.addEventListener('keydown', onKey)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const previousFocus = document.activeElement
    panelRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus?.()
    }
  }, [open])

  const motionProps = wide
    ? { initial: { opacity: 0, scale: 0.96, y: 12 }, animate: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.97, y: 8 } }
    : { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } }

  // Phones: drag the sheet down by its top bar to close it. Only the top bar starts a drag,
  // so scrolling the form inside still works normally.
  const dragControls = useDragControls()
  const dragProps = wide
    ? {}
    : {
        drag: 'y',
        dragControls,
        dragListener: false,
        dragConstraints: { top: 0, bottom: 0 },
        dragElastic: { top: 0, bottom: 0.8 },
        onDragEnd: (_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 600) onCloseRef.current()
        },
      }

  const widths = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl' }

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            {...motionProps}
            {...dragProps}
            transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            className={`glass-strong relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl outline-none sm:rounded-3xl ${widths[size]}`}
          >
            <div onPointerDown={wide ? undefined : (e) => dragControls.start(e)} className={wide ? undefined : 'touch-none'}>
              {!wide && <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/25" aria-hidden />}
              <header className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 sm:px-6 sm:pt-5">
                <div>
                  <h2 id={titleId} className="font-display-tight text-2xl">
                    {title}
                  </h2>
                  {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
                </div>
                <IconButton label="Close" icon={X} size="icon-sm" onClick={onClose} />
              </header>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 sm:px-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

/** Sticky action bar at the bottom of a sheet's content. */
export function SheetFooter({ children }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 mt-6 flex items-center justify-end gap-2 border-t border-line bg-[rgb(20_20_28/0.96)] px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 sm:pb-4">
      {children}
    </div>
  )
}
