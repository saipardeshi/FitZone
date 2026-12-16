import { Pause, Play, Plus, RotateCcw, Timer } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Button, IconButton } from '../../components/ui/Button'
import { Card, CardHeader } from '../../components/ui/Card'
import { ChipGroup } from '../../components/ui/Chips'
import { ProgressRing } from '../../components/ui/Progress'
import { useToast } from '../../components/ui/Toast'

const PRESETS = [
  { id: 45, label: '45 s' },
  { id: 60, label: '1 min' },
  { id: 90, label: '1:30' },
  { id: 120, label: '2 min' },
  { id: 180, label: '3 min' },
]

const clock = (ms) => {
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/** Three short beeps; ignored if the browser blocks audio. */
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[0, 0.28, 0.56].forEach((t, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = i === 2 ? 1320 : 880
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + t)
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.22)
      osc.connect(gain).connect(ctx.destination)
      osc.start(ctx.currentTime + t)
      osc.stop(ctx.currentTime + t + 0.24)
    })
    setTimeout(() => ctx.close(), 1500)
  } catch {
    // no audio available
  }
}

/** Rest timer between sets: presets, +15 s, pause/resume, and a beep + vibration at zero. */
export function RestTimer() {
  const toast = useToast()
  const [duration, setDuration] = useState(90)
  const [endAt, setEndAt] = useState(null) // timestamp while running
  const [remaining, setRemaining] = useState(90_000) // ms while paused or idle
  const [now, setNow] = useState(0)
  const [finished, setFinished] = useState(false)
  const [paused, setPaused] = useState(false) // stopped mid-countdown (shows "Paused" / "Resume")

  const running = endAt !== null
  const left = running ? Math.max(0, endAt - now) : remaining
  const max = Math.max(duration * 1000, left)

  useEffect(() => {
    if (endAt === null) return undefined
    const tick = () => {
      const t = Date.now()
      if (t >= endAt) {
        setEndAt(null)
        setRemaining(0)
        setFinished(true)
        navigator.vibrate?.([200, 100, 200, 100, 300])
        beep()
        toast.info('Rest over: time for the next set!')
      } else {
        setNow(t)
      }
    }
    const id = setInterval(tick, 200)
    return () => clearInterval(id)
  }, [endAt, toast])

  const start = () => {
    const t = Date.now()
    const ms = remaining > 0 ? remaining : duration * 1000
    setFinished(false)
    setPaused(false)
    setNow(t)
    setEndAt(t + ms)
  }
  const pause = () => {
    setRemaining(Math.max(0, endAt - Date.now()))
    setEndAt(null)
    setPaused(true)
  }
  const reset = (seconds = duration) => {
    setEndAt(null)
    setRemaining(seconds * 1000)
    setFinished(false)
    setPaused(false)
  }
  const choose = (seconds) => {
    setDuration(seconds)
    reset(seconds)
  }
  const addTime = () => (running ? setEndAt((e) => e + 15_000) : setRemaining((r) => r + 15_000))

  return (
    <Card>
      <CardHeader title="Rest timer" subtitle="Tap a preset, then start" icon={Timer} />
      <div className="flex flex-col items-center gap-5">
        <motion.div animate={finished ? { scale: [1, 1.06, 1] } : { scale: 1 }} transition={{ duration: 0.6, repeat: finished ? 2 : 0 }}>
          <ProgressRing value={left} max={max} size={180} stroke={10} label="Rest time left">
            <div>
              <p className="text-4xl font-semibold tracking-tight tabular-nums" aria-live="off">
                {clock(left)}
              </p>
              <p className="mt-1 text-xs text-ink-2">{finished ? 'Go!' : running ? 'Resting' : paused ? 'Paused' : 'Ready'}</p>
            </div>
          </ProgressRing>
        </motion.div>

        <div className="flex items-center gap-2">
          <IconButton label="Reset" icon={RotateCcw} variant="secondary" onClick={() => reset()} />
          {running ? (
            <Button size="lg" icon={Pause} onClick={pause} className="w-32">
              Pause
            </Button>
          ) : (
            <Button size="lg" icon={Play} onClick={start} className="w-32">
              {paused ? 'Resume' : 'Start'}
            </Button>
          )}
          <IconButton label="Add 15 seconds" icon={Plus} variant="secondary" onClick={addTime} />
        </div>

        <ChipGroup options={PRESETS} value={duration} onChange={choose} label="Rest length" size="sm" className="justify-center" />
      </div>
    </Card>
  )
}
