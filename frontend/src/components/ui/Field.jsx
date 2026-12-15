import clsx from 'clsx'

/** Label + control + hint/error. Wrapping in <label> ties the text to the control without ids. */
export function Field({ label, hint, error, className, children }) {
  return (
    <label className={clsx('block', className)}>
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-2">{label}</span>}
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-[#ff9a9a]" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="mt-1 block text-xs text-ink-3">{hint}</span>
      )}
    </label>
  )
}

export function Input({ className, invalid, ...props }) {
  return <input className={clsx('field', className)} aria-invalid={invalid || undefined} {...props} />
}

/** Number input that shows the numeric keypad on phones. */
export function NumberInput({ className, invalid, ...props }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      step="any"
      className={clsx('field', className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  )
}

export function Textarea({ className, invalid, ...props }) {
  return <textarea className={clsx('field resize-none', className)} aria-invalid={invalid || undefined} {...props} />
}

/** <select> from [{id, label}] options. */
export function Select({ options, className, invalid, ...props }) {
  return (
    <select className={clsx('field', className)} aria-invalid={invalid || undefined} {...props}>
      {options.map((o) => (
        <option key={o.id} value={o.id}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
