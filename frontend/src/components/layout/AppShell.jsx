import clsx from 'clsx'
import { ChartColumn, Dumbbell, House, LogOut, Sparkles, UserRound, Utensils, Wallet } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { NavLink, useLocation, useOutlet } from 'react-router'
import { useAuth } from '../../lib/auth'
import { Logo } from '../Logo'

/** Main navigation, in the order of the spec. */
export const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/food', label: 'Food', icon: Utensils },
  { to: '/workout', label: 'Workout', icon: Dumbbell },
  { to: '/expense', label: 'Expense', icon: Wallet },
  { to: '/reports', label: 'Reports', icon: ChartColumn },
  { to: '/coach', label: 'AI Coach', icon: Sparkles },
]

/** Layout for signed-in pages: sidebar on desktop, top bar + bottom nav on phones. */
export function AppShell() {
  return (
    <div className="relative min-h-dvh">
      <div className="ambient" aria-hidden />
      <Sidebar />
      <TopBar />
      <main className="relative z-10 lg:pl-64">
        <div className="mx-auto w-full max-w-6xl px-4 pt-4 pb-32 sm:px-6 lg:px-10 lg:pt-10 lg:pb-12">
          <AnimatedOutlet />
        </div>
      </main>
      <BottomNav />
    </div>
  )
}

/** Keeps the page that is leaving on screen during its exit animation. */
function FrozenOutlet() {
  const outlet = useOutlet()
  const [frozen] = useState(outlet)
  return frozen
}

function AnimatedOutlet() {
  const location = useLocation()
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo({ top: 0 })}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <FrozenOutlet />
      </motion.div>
    </AnimatePresence>
  )
}

function Sidebar() {
  const { logout } = useAuth()
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white/[0.025] px-4 py-6 shadow-[inset_-1px_0_0_rgb(255_255_255/0.03)] backdrop-blur-2xl lg:flex">
      <NavLink to="/" className="mb-10 px-2" aria-label="FitZone home">
        <Logo />
      </NavLink>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
        {NAV_ITEMS.map((item) => (
          <SidebarLink key={item.to} {...item} />
        ))}
      </nav>
      <div className="flex flex-col gap-1 border-t border-line pt-4">
        <SidebarLink to="/profile" label="Profile & goals" icon={UserRound} />
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-2 transition-colors hover:bg-white/[0.05] hover:text-ink-1"
        >
          <LogOut className="size-[18px]" aria-hidden />
          Log out
        </button>
      </div>
    </aside>
  )
}

function SidebarLink({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        clsx(
          'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
          isActive ? 'text-ink-1' : 'text-ink-2 hover:bg-white/[0.05] hover:text-ink-1',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="sidebar-active"
              className="absolute inset-0 rounded-xl border border-lime/30 bg-lime/[0.1] shadow-[0_0_24px_-8px_rgb(198_255_61/0.5)]"
              transition={{ type: 'spring', stiffness: 500, damping: 40 }}
            />
          )}
          <Icon className={clsx('relative size-[18px]', isActive && 'text-lime')} aria-hidden />
          <span className="relative">{label}</span>
        </>
      )}
    </NavLink>
  )
}

function TopBar() {
  const location = useLocation()
  const onProfile = location.pathname === '/profile'
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/70 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur-xl lg:hidden">
      <NavLink to="/" aria-label="FitZone home">
        <Logo size={30} />
      </NavLink>
      <NavLink
        to="/profile"
        aria-label="Profile and goals"
        className={clsx(
          'grid size-10 place-items-center rounded-full border transition-colors',
          onProfile ? 'border-lime/50 bg-lime/10 text-lime' : 'border-line bg-white/[0.04] text-ink-2',
        )}
      >
        <UserRound className="size-5" aria-hidden />
      </NavLink>
    </header>
  )
}

function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 rounded-t-3xl border-t border-line-strong bg-[rgb(18_18_25/0.88)] shadow-[0_-20px_40px_-20px_rgb(0_0_0/0.9)] backdrop-blur-2xl lg:hidden"
    >
      <ul className="grid grid-cols-6 px-1 pt-1.5 pb-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                clsx(
                  'relative flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[10.5px] font-medium transition-colors',
                  isActive ? 'text-ink-1' : 'text-ink-3',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="bottom-active"
                      className="absolute inset-x-1.5 inset-y-0 rounded-2xl bg-lime/[0.1]"
                      transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                    />
                  )}
                  <Icon
                    className={clsx('relative size-[22px]', isActive && 'text-lime drop-shadow-[0_0_8px_rgb(198_255_61/0.7)]')}
                    aria-hidden
                  />
                  <span className="relative">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
