import clsx from 'clsx'
import { Award, Beef, Crown, Dumbbell, Flame, Lock, Scale, Shield, Sparkles, Target, Trophy, Utensils, Zap } from 'lucide-react'
import { motion } from 'motion/react'
import { Card, CardHeader } from '../../components/ui/Card'
import { ProgressBar } from '../../components/ui/Progress'
import { num } from '../../lib/format'

/** The backend names badge icons; map them to lucide components. */
const ICONS = {
  utensils: Utensils,
  flame: Flame,
  shield: Shield,
  dumbbell: Dumbbell,
  trophy: Trophy,
  crown: Crown,
  beef: Beef,
  zap: Zap,
  target: Target,
  sparkles: Sparkles,
  scale: Scale,
}

export function AchievementsGrid({ achievements = [] }) {
  const unlocked = achievements.filter((a) => a.unlocked).length
  return (
    <Card>
      <CardHeader title="Achievements" subtitle={`${unlocked} of ${achievements.length} unlocked`} icon={Award} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {achievements.map((a, i) => {
          const Icon = ICONS[a.icon] ?? Award
          return (
            <motion.li
              key={a.id}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.04 }}
              className={clsx(
                'relative rounded-2xl border p-3',
                a.unlocked ? 'border-lime/40 bg-lime/[0.07] shadow-[0_0_24px_-10px_rgb(255_255_255/0.35)]' : 'border-line bg-white/[0.02]',
              )}
            >
              {/* Phones: icon above the title, so a title like "Calorie Commander" gets the full card width
                  (beside the icon only ~65 px is left and long words were cut off). */}
              <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-2.5">
                <span
                  className={clsx(
                    'grid size-10 shrink-0 place-items-center rounded-xl',
                    a.unlocked ? 'bg-lime text-bg' : 'bg-white/[0.05] text-ink-3',
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="w-full min-w-0 sm:w-auto">
                  <p className={clsx('line-clamp-2 text-sm leading-tight font-semibold wrap-break-word sm:pr-3', a.unlocked ? 'text-ink-1' : 'text-ink-2')}>{a.title}</p>
                  <p className="text-xs text-ink-3">{a.unlocked ? 'Unlocked' : `${num(a.progress)} / ${num(a.target)}`}</p>
                </div>
                {!a.unlocked && <Lock className="absolute top-2.5 right-2.5 size-3.5 text-ink-3" aria-label="Locked" />}
              </div>
              <p className="mt-2 text-xs text-ink-2">{a.description}</p>
              {!a.unlocked && <ProgressBar value={a.progress} max={a.target} height={4} className="mt-2" label={`${a.title} progress`} />}
            </motion.li>
          )
        })}
      </ul>
    </Card>
  )
}
