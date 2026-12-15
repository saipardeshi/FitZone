import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { Suspense, lazy } from 'react'
import { Navigate, RouterProvider, createBrowserRouter, useLocation } from 'react-router'
import { DumbbellLoader } from './components/DumbbellLoader'
import { AppShell } from './components/layout/AppShell'
import { ToastProvider } from './components/ui/Toast'
import { AuthProvider, useAuth } from './lib/auth'
import { SelectedDateProvider } from './lib/selected-date'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'

// Pages other than Home load on demand (charts and forms stay out of the first download).
const FoodPage = lazy(() => import('./pages/FoodPage'))
const WorkoutPage = lazy(() => import('./pages/WorkoutPage'))
const ExpensePage = lazy(() => import('./pages/ExpensePage'))
const ReportsPage = lazy(() => import('./pages/ReportsPage'))
const CoachPage = lazy(() => import('./pages/CoachPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Don't retry client errors (bad input, not found, logged out); retry network/server errors once.
      retry: (failureCount, error) => !(error?.status >= 400 && error?.status < 500) && failureCount < 1,
    },
  },
})

/** Sends visitors without a valid token to the login page, then back where they were. */
function RequireAuth({ children }) {
  const { auth } = useAuth()
  const location = useLocation()
  if (!auth) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

const page = (element) => <Suspense fallback={<DumbbellLoader />}>{element}</Suspense>

const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: (
      <RequireAuth>
        <SelectedDateProvider>
          <AppShell />
        </SelectedDateProvider>
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'food', element: page(<FoodPage />) },
      { path: 'workout', element: page(<WorkoutPage />) },
      { path: 'expense', element: page(<ExpensePage />) },
      { path: 'reports', element: page(<ReportsPage />) },
      { path: 'coach', element: page(<CoachPage />) },
      { path: 'profile', element: page(<ProfilePage />) },
      { path: '*', element: page(<NotFoundPage />) },
    ],
  },
])

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <MotionConfig reducedMotion="user">
            <RouterProvider router={router} />
          </MotionConfig>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
