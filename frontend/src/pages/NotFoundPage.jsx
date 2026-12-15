import { House } from 'lucide-react'
import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <div className="grid grid-cols-1 min-h-[60vh] place-items-center text-center">
      <div>
        <p className="font-display-tight text-[7rem] text-lime text-glow-lime">404</p>
        <p className="mt-2 text-ink-2">This page skipped leg day. It doesn't exist.</p>
        <Link
          to="/"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-lime px-4 text-sm font-semibold text-bg"
        >
          <House className="size-4" aria-hidden /> Back home
        </Link>
      </div>
    </div>
  )
}
