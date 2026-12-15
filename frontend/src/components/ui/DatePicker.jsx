import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useRef } from 'react'
import { addDays, relativeDay, todayISO } from '../../lib/dates'
import { IconButton } from './Button'

/**
 * Day switcher: previous / next arrows and a button that opens the native date picker.
 * Future days are blocked by default (you can't log tomorrow's meals yet).
 */
export function DatePicker({ value, onChange, max = todayISO() }) {
  const inputRef = useRef(null)

  const openPicker = () => {
    const input = inputRef.current
    if (!input) return
    try {
      input.showPicker()
    } catch {
      input.focus()
      input.click()
    }
  }

  return (
    <div className="glass inline-flex items-center gap-0.5 rounded-full p-1">
      <IconButton label="Previous day" icon={ChevronLeft} size="icon-sm" onClick={() => onChange(addDays(value, -1))} />
      <button
        type="button"
        onClick={openPicker}
        className="relative inline-flex h-10 min-w-[8.5rem] sm:h-8 items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium text-ink-1 hover:bg-white/[0.06]"
      >
        <CalendarDays className="size-4 text-lime" aria-hidden />
        {relativeDay(value)}
        <input
          ref={inputRef}
          type="date"
          value={value}
          max={max}
          onChange={(e) => e.target.value && onChange(e.target.value)}
          className="pointer-events-none absolute inset-0 opacity-0"
          tabIndex={-1}
          aria-label="Pick a date"
        />
      </button>
      <IconButton
        label="Next day"
        icon={ChevronRight}
        size="icon-sm"
        disabled={max && value >= max}
        onClick={() => onChange(addDays(value, 1))}
      />
    </div>
  )
}
