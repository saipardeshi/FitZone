import { useMutation } from '@tanstack/react-query'
import { Camera, WandSparkles, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Textarea } from '../../components/ui/Field'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { api } from '../../lib/api'
import { rowFromItem } from '../../lib/foodRows'
import { shrinkImage } from '../../lib/image'
import { useAiStatus } from '../../lib/queries'

/**
 * AI meal logger input: describe the meal in words or attach a photo, then "Analyze".
 * The backend asks Claude, matches items against the food database, and returns editable items.
 *
 * onParsed({ rows, mealType, source, notes, warnings })
 */
export function AiMealInput({ onParsed, autoFocus = false, rows = 3 }) {
  const { data: status } = useAiStatus()
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState(null) // { file, url }
  const fileRef = useRef(null)

  // Free the preview image memory when the photo changes or the form closes.
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo])

  const parse = useMutation({
    mutationFn: async () => {
      if (photo) return api.mealParsePhoto(await shrinkImage(photo.file), text.trim())
      return api.mealParseText(text.trim())
    },
    onSuccess: (result) => {
      onParsed({
        rows: result.items.map((item) =>
          rowFromItem(item, { source: item.source, confidence: item.confidence, warning: item.warning }),
        ),
        mealType: result.suggestedMealType,
        source: result.source,
        notes: result.notes,
        warnings: result.warnings ?? [],
      })
      setText('')
      setPhoto(null)
    },
  })

  const aiOff = status && !status.configured
  const canSubmit = !aiOff && !parse.isPending && (text.trim().length > 0 || photo)

  const onFile = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) setPhoto({ file, url: URL.createObjectURL(file) })
  }

  return (
    <div>
      <Textarea
        rows={rows}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canSubmit) parse.mutate()
        }}
        maxLength={1000}
        autoFocus={autoFocus}
        placeholder={photo ? 'Optional note, e.g. “I ate half the rice”' : 'e.g. 2 roti, dal, 1 bowl rice, 2 eggs'}
        aria-label="Describe your meal"
      />

      {photo && (
        <div className="relative mt-2 inline-block">
          <img src={photo.url} alt="Meal to analyze" className="h-28 w-auto rounded-xl border border-line object-cover" />
          <button
            type="button"
            onClick={() => setPhoto(null)}
            className="absolute -top-2 -right-2 grid grid-cols-1 size-7 place-items-center rounded-full border border-line-strong bg-surface-2 text-ink-1"
            aria-label="Remove photo"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
        <Button variant="secondary" icon={Camera} onClick={() => fileRef.current?.click()} disabled={aiOff || parse.isPending}>
          {photo ? 'Change photo' : 'Photo'}
        </Button>
        <Button icon={WandSparkles} loading={parse.isPending} disabled={!canSubmit} onClick={() => parse.mutate()}>
          {parse.isPending ? 'Analyzing…' : 'Analyze'}
        </Button>
        <span className="hidden text-xs text-ink-3 sm:inline">Ctrl + Enter</span>
      </div>

      {aiOff && (
        <p className="mt-3 text-xs text-ink-2">
          AI is turned off on the server. Set ANTHROPIC_API_KEY for the backend and restart it.
        </p>
      )}

      {parse.isPending && (
        <div className="mt-4 space-y-2" aria-label="Reading your meal">
          <Skeleton className="h-16" />
          <Skeleton className="h-16 opacity-70" />
          <Skeleton className="h-16 opacity-40" />
        </div>
      )}
      {parse.error && <ErrorState compact error={parse.error} onRetry={() => parse.mutate()} className="mt-3" />}
    </div>
  )
}
