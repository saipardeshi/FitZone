import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, CircleCheck, RefreshCw, Sparkles, TriangleAlert } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { ProgressRing } from '../../components/ui/Progress'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { api } from '../../lib/api'
import { STATUS } from '../../lib/constants'
import { formatDate, formatTime, todayISO } from '../../lib/dates'
import { useAiStatus } from '../../lib/queries'

function InsightList({ title, items, icon: Icon, color }) {
  if (!items?.length) return null
  return (
    <div>
      <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4" style={{ color }} aria-hidden />
        {title}
      </h4>
      <ul className="space-y-1.5">
        {items.map((item, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.05 * i }}
            className="rounded-xl border border-line bg-black/20 px-3 py-2 text-sm text-ink-2"
          >
            {item}
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

/** AI review of the last 7 days: verdict, score, wins, misses and next-week tips. */
export function WeeklyInsightCard() {
  const date = todayISO()
  const queryKey = ['weeklyInsight', date]
  const queryClient = useQueryClient()
  const { data: status } = useAiStatus()
  const [requested, setRequested] = useState(() => queryClient.getQueryData(queryKey) !== undefined)

  const insight = useQuery({
    queryKey,
    queryFn: () => api.weeklyInsight(date),
    enabled: requested,
    staleTime: Infinity,
    retry: false,
  })
  const regenerate = useMutation({
    mutationFn: () => api.weeklyInsight(date, true),
    onSuccess: (data) => queryClient.setQueryData(queryKey, data),
  })

  const aiOff = status && !status.configured
  const loading = insight.isFetching || regenerate.isPending
  const data = insight.data?.insight
  const error = regenerate.error ?? insight.error

  return (
    <Card className="overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -left-16 size-64 rounded-full bg-orange/10 blur-3xl" aria-hidden />
      <CardHeader
        title="AI weekly insight"
        subtitle="Your last 7 days, reviewed"
        icon={Sparkles}
        action={data && <IconButton label="Review again" icon={RefreshCw} size="icon-sm" disabled={loading} onClick={() => regenerate.mutate()} />}
      />

      {!requested && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-ink-2">Get an honest review of your week: what went well, what slipped, and what to do next week.</p>
          <Button icon={Sparkles} disabled={aiOff} onClick={() => setRequested(true)}>
            Review my week
          </Button>
          {aiOff && <p className="text-xs text-ink-2">AI is turned off on the server (ANTHROPIC_API_KEY not set).</p>}
        </div>
      )}

      {requested && loading && (
        <div className="flex gap-5" aria-label="Reviewing your week">
          <Skeleton className="size-24 shrink-0 rounded-full" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      )}

      {error && !loading && <ErrorState error={error} onRetry={() => (data ? regenerate.mutate() : insight.refetch())} compact />}

      {data && !loading && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <div className="flex items-center gap-5">
            <ProgressRing value={data.score} max={100} size={96} stroke={8} label="Consistency score">
              <div>
                <p className="text-2xl font-semibold">{data.score}</p>
                <p className="text-[10px] tracking-wider text-ink-2 uppercase">Score</p>
              </div>
            </ProgressRing>
            <div className="min-w-0">
              <h3 className="font-display-tight text-2xl sm:text-3xl">{data.headline}</h3>
              <p className="mt-2 text-sm text-ink-2">{data.summary}</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <InsightList title="Wins" items={data.wins} icon={CircleCheck} color={STATUS.good} />
            <InsightList title="Misses" items={data.mistakes} icon={TriangleAlert} color={STATUS.warning} />
            <InsightList title="Next week" items={data.nextWeekTips} icon={ArrowRight} color="#c6ff3d" />
          </div>
          <p className="text-xs text-ink-3">
            Week ending {formatDate(insight.data.date)} · made {formatTime(insight.data.generatedAt)}
          </p>
        </motion.div>
      )}
    </Card>
  )
}
