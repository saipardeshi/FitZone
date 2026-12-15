import { Eye, EyeOff, LogIn } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Logo } from '../components/Logo'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { useAuth } from '../lib/auth'

const EASE = [0.16, 1, 0.3, 1]

export default function LoginPage() {
  const { auth, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const from = location.state?.from ?? '/'

  if (auth) return <Navigate to={from} replace />

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  return (
    <div className="relative grid grid-cols-1 min-h-dvh place-items-center overflow-hidden px-4 py-10">
      <div className="ambient" aria-hidden />
      <motion.div
        className="pointer-events-none absolute top-[12%] left-1/2 size-[28rem] -translate-x-1/2 rounded-full bg-lime/[0.12] blur-[110px]"
        animate={{ scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden
      />

      <div className="relative z-10 w-full max-w-sm">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} className="mb-8 text-center">
          <Logo size={56} withText={false} className="animate-float mb-5" />
          <h1 className="font-display-tight text-6xl">
            Fit<span className="text-glow-lime text-lime">Zone</span>
          </h1>
          <p className="mt-3 text-sm tracking-[0.25em] text-ink-2 uppercase">Train · Track · Transform</p>
        </motion.div>

        <motion.form
          onSubmit={submit}
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
          className="glass space-y-4 rounded-3xl p-6"
        >
          <Field label="Username">
            <Input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
          </Field>
          <Field label="Password">
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute top-1/2 right-2 grid grid-cols-1 size-8 -translate-y-1/2 place-items-center rounded-lg text-ink-2 hover:text-ink-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          {error && (
            <p className="rounded-xl border border-critical/30 bg-critical/10 px-3 py-2 text-sm text-ink-1" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" icon={LogIn} loading={loading} className="w-full">
            Log in
          </Button>
        </motion.form>
      </div>
    </div>
  )
}
