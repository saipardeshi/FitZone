import clsx from 'clsx'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

const TONES = {
  primary: 'bg-lime text-bg shadow-[0_14px_34px_-10px_rgb(255_255_255/0.35)] active:bg-lime-deep',
  orange: 'bg-orange text-bg shadow-[0_14px_34px_-10px_rgb(255_255_255/0.25)]',
}

/** True while the user scrolls down (past the top), false when scrolling up or near the top. */
function useScrollingDown() {
  const [down, setDown] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      if (Math.abs(y - last) < 8) return // ignore jitter
      setDown(y > last && y > 80)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return down
}

/**
 * Floating action button for phones: the page's main action sits just above the bottom nav,
 * where the thumb already is. It shrinks to a round "+" while scrolling down so it covers less,
 * and shows its label again when scrolling up. Hidden from lg up, where the page header shows
 * the same button.
 *
 * Rendered into <body> because page transitions animate a transformed parent, and a fixed
 * element inside a transformed parent would scroll with the page.
 */
export function Fab({ icon: Icon, label, onClick, variant = 'primary' }) {
  const compact = useScrollingDown()
  return createPortal(
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={label}
      layout
      initial={{ opacity: 0, scale: 0.85, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      whileTap={{ scale: 0.94 }}
      className={clsx(
        'fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 inline-flex h-14 items-center justify-center rounded-2xl',
        'text-base font-semibold whitespace-nowrap select-none lg:hidden',
        compact ? 'w-14' : 'gap-2 pr-5 pl-4',
        TONES[variant],
      )}
    >
      <motion.span layout="position" className="inline-flex">
        <Icon className="size-6 shrink-0" aria-hidden />
      </motion.span>
      <AnimatePresence initial={false}>
        {!compact && (
          <motion.span
            key="label"
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: 'auto' }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
            aria-hidden
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>,
    document.body,
  )
}
