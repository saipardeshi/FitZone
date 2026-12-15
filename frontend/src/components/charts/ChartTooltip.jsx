/**
 * Hover tooltip for Recharts. Text stays in the ink colours; the coloured dot carries series identity.
 * @param format  (value, entry) => string
 * @param title   (label, payload) => string
 */
export function ChartTooltip({ active, payload, label, format = (v) => v, title }) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-strong min-w-36 rounded-xl px-3 py-2 text-xs shadow-xl">
      <p className="mb-1.5 font-medium text-ink-1">{title ? title(label, payload) : label}</p>
      <ul className="space-y-1">
        {payload.map((entry) => (
          <li key={entry.dataKey ?? entry.name} className="flex items-center gap-2 text-ink-2">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ background: entry.payload?.color ?? entry.color ?? entry.fill }}
              aria-hidden
            />
            <span>{entry.name}</span>
            <span className="ml-auto pl-4 font-medium text-ink-1 tabular-nums">{format(entry.value, entry)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
