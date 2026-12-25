import { useMutation } from '@tanstack/react-query'
import clsx from 'clsx'
import { ArrowUp, Bot, Lightbulb, RotateCcw, Sparkles } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { ErrorState } from '../components/ui/States'
import { api } from '../lib/api'
import { todayISO } from '../lib/dates'
import { humanize } from '../lib/format'
import { useSessionState } from '../lib/hooks'
import { useAiStatus } from '../lib/queries'

const SUGGESTIONS = [
  'How much protein do I still need today?',
  'What should I eat for dinner to hit my macros?',
  'Was my training balanced this week?',
  'Am I on track for my goal?',
]

const MAX_HISTORY = 12

let nextId = 0
const messageId = () => `${Date.now().toString(36)}-${nextId++}`

/**
 * Chat with the AI coach. The backend adds today's intake, workouts, goals and the last 7 days
 * to every request, so answers use real numbers. The conversation is kept for this browser tab.
 */
export default function CoachPage() {
  const [messages, setMessages] = useSessionState('fitzone.coach', [])
  const [input, setInput] = useState('')
  const { data: status } = useAiStatus()
  const endRef = useRef(null)
  const inputRef = useRef(null)

  const send = useMutation({
    mutationFn: ({ message, history }) => api.coach({ message, history, date: todayISO() }),
    onSuccess: (res) =>
      setMessages((list) => [
        ...list,
        { id: messageId(), role: 'ASSISTANT', content: res.reply, actions: res.actions ?? [], focus: res.focus },
      ]),
  })

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, send.isPending, send.isError])

  const submit = (text) => {
    const message = text.trim().slice(0, 1000)
    if (!message || send.isPending) return
    const history = messages.slice(-MAX_HISTORY).map(({ role, content }) => ({ role, content: content.slice(0, 4000) }))
    setMessages((list) => [...list, { id: messageId(), role: 'USER', content: message }])
    setInput('')
    send.mutate({ message, history })
  }

  const clear = () => {
    setMessages([])
    send.reset()
    inputRef.current?.focus()
  }

  const aiOff = status && !status.configured

  return (
    <>
      <PageHeader
        eyebrow="AI"
        title="Coach"
        subtitle="Knows today's food, training and goals"
        actions={
          messages.length > 0 && (
            <Button variant="ghost" size="sm" icon={RotateCcw} onClick={clear}>
              New chat
            </Button>
          )
        }
      />

      <div className="mx-auto max-w-3xl">
        {messages.length === 0 && (
          <Card className="mb-5 overflow-hidden text-center">
            <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto size-64 rounded-full bg-lime/15 blur-3xl" aria-hidden />
            <motion.div
              className="relative mx-auto mb-4 grid grid-cols-1 size-16 place-items-center rounded-2xl bg-lime text-bg shadow-[0_0_40px_-6px_rgb(255_255_255/0.35)]"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Bot className="size-8" aria-hidden />
            </motion.div>
            <h2 className="font-display-tight text-3xl">Ask your coach</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-2">
              Questions about meals, macros, training or recovery. Answers use what you've logged today and this week.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={aiOff}
                  onClick={() => submit(s)}
                  className="rounded-full border border-line bg-white/[0.04] px-3.5 py-2 text-sm text-ink-2 transition-colors hover:border-lime/50 hover:text-ink-1 disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
            {aiOff && <p className="mt-4 text-xs text-ink-2">AI is turned off on the server. Set ANTHROPIC_API_KEY for the backend and restart it.</p>}
          </Card>
        )}

        <ol className="space-y-4" aria-live="polite">
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.li
                key={m.id}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className={clsx('flex gap-3', m.role === 'USER' && 'justify-end')}
              >
                {m.role === 'ASSISTANT' ? <AssistantMessage message={m} /> : <UserMessage message={m} />}
              </motion.li>
            ))}
            {send.isPending && (
              <motion.li key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-3">
                <Avatar />
                <div className="glass flex items-center gap-1.5 rounded-2xl rounded-tl-md px-4 py-3" aria-label="Coach is typing">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="size-2 rounded-full bg-lime"
                      animate={{ y: [0, -5, 0], opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              </motion.li>
            )}
          </AnimatePresence>
        </ol>

        {send.isError && (
          <ErrorState error={send.error} onRetry={() => send.mutate(send.variables)} className="mt-4" />
        )}
        <div ref={endRef} />

        {/* Composer: sticks above the bottom nav on phones */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit(input)
          }}
          className="sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-20 mt-6 lg:bottom-6"
        >
          <div className="glass-strong flex items-end gap-2 rounded-3xl p-2 pl-4">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit(input)
                }
              }}
              rows={1}
              maxLength={1000}
              disabled={aiOff}
              placeholder={aiOff ? 'AI is turned off on the server' : 'Ask about food, training, recovery…'}
              aria-label="Message the coach"
              className="max-h-40 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-[15px] text-ink-1 placeholder:text-ink-3 focus:outline-none"
              style={{ fieldSizing: 'content' }}
            />
            <IconButton
              type="submit"
              label="Send"
              icon={ArrowUp}
              variant="primary"
              disabled={!input.trim() || send.isPending || aiOff}
              className="rounded-2xl"
            />
          </div>
        </form>
      </div>
    </>
  )
}

function Avatar() {
  return (
    <span className="grid grid-cols-1 size-9 shrink-0 place-items-center rounded-xl bg-lime/15 text-lime ring-1 ring-lime/30">
      <Sparkles className="size-[18px]" aria-hidden />
    </span>
  )
}

function UserMessage({ message }) {
  return (
    <div className="max-w-[85%] rounded-2xl rounded-tr-md border border-lime/30 bg-lime/[0.12] px-4 py-2.5 text-[15px] whitespace-pre-wrap text-ink-1">
      {message.content}
    </div>
  )
}

function AssistantMessage({ message }) {
  return (
    <>
      <Avatar />
      <div className="min-w-0 max-w-[85%] space-y-2">
        <div className="glass rounded-2xl rounded-tl-md px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap text-ink-1">
          {message.content}
        </div>
        {message.actions?.length > 0 && (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {message.actions.map((a, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 + i * 0.08 }}
                className="rounded-2xl border border-line bg-white/[0.03] px-3 py-2.5"
              >
                <p className="flex items-start gap-2 text-sm font-medium">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-lime" aria-hidden />
                  {a.title}
                </p>
                <p className="mt-1 pl-6 text-xs text-ink-2">{a.detail}</p>
              </motion.li>
            ))}
          </ul>
        )}
        {message.focus && message.focus !== 'GENERAL' && (
          <span className="inline-block rounded-full border border-line px-2 py-0.5 text-[11px] tracking-wider text-ink-3 uppercase">
            {humanize(message.focus)}
          </span>
        )}
      </div>
    </>
  )
}
