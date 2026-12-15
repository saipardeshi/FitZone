import { Camera, Pencil, Plus, Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ConfirmButton } from '../../components/ui/ConfirmButton'
import { api } from '../../lib/api'
import { MEAL_TYPES } from '../../lib/constants'
import { num } from '../../lib/format'
import { useSaveMutation } from '../../lib/queries'

/** The day's meals in four cards: Breakfast, Lunch, Snack, Dinner. */
export function MealList({ meals, onAdd, onEdit }) {
  const remove = useSaveMutation({ kind: 'meal', mutationFn: api.deleteMeal, success: 'Meal deleted' })

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {MEAL_TYPES.map((type, index) => {
        const logs = meals.filter((m) => m.mealType === type.id)
        const kcal = logs.reduce((sum, m) => sum + (m.totals?.calories ?? 0), 0)
        const protein = logs.reduce((sum, m) => sum + (m.totals?.protein ?? 0), 0)
        const Icon = type.icon
        return (
          <Card
            key={type.id}
            as="div"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <div className="mb-3 flex items-center gap-3">
              <span className="grid grid-cols-1 size-9 place-items-center rounded-xl border border-line bg-white/[0.04]">
                <Icon className="size-[18px] text-lime" aria-hidden />
              </span>
              <div className="flex-1">
                <h3 className="font-display-tight text-xl">{type.label}</h3>
                <p className="text-xs text-ink-2">
                  {logs.length ? `${num(kcal)} kcal · ${num(protein, 1)} g protein` : 'Nothing logged'}
                </p>
              </div>
              <Button variant="secondary" size="sm" icon={Plus} onClick={() => onAdd(type.id)}>
                Add
              </Button>
            </div>

            <ul className="space-y-2">
              <AnimatePresence initial={false}>
                {logs.map((log) => (
                  <motion.li
                    key={log.id}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden rounded-2xl border border-line bg-black/20"
                  >
                    <div className="p-3">
                      <ul className="space-y-1">
                        {log.items.map((item, i) => (
                          <li key={i} className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="min-w-0 truncate text-ink-1">
                              {item.name}
                              <span className="ml-1.5 text-xs text-ink-3">
                                {num(item.quantity, 1)} {item.unit}
                              </span>
                            </span>
                            <span className="shrink-0 text-ink-2">{num(item.calories)} kcal</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2 flex items-center gap-2 border-t border-line pt-2">
                        <span className="flex-1 text-xs text-ink-2">
                          P {num(log.totals?.protein, 1)} g · C {num(log.totals?.carbs, 1)} g · F {num(log.totals?.fats, 1)} g
                        </span>
                        {log.source !== 'MANUAL' && (
                          <span className="inline-flex items-center gap-1 text-xs text-ink-2" title="Logged with AI">
                            {log.source === 'AI_PHOTO' ? (
                              <Camera className="size-3.5 text-lime" aria-hidden />
                            ) : (
                              <Sparkles className="size-3.5 text-lime" aria-hidden />
                            )}
                            AI
                          </span>
                        )}
                        <IconButton label="Edit meal" icon={Pencil} size="icon-sm" onClick={() => onEdit(log)} />
                        <ConfirmButton
                          label="Delete meal"
                          loading={remove.isPending && remove.variables === log.id}
                          onConfirm={() => remove.mutate(log.id)}
                        />
                      </div>
                      {log.note && <p className="mt-1 text-xs text-ink-3">{log.note}</p>}
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </Card>
        )
      })}
    </div>
  )
}
