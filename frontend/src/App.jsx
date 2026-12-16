import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import { Suspense, lazy } from 'react'
import { RouterProvider, createBrowserRouter } from 'react-router'
import { AccessGate } from './components/AccessGate'
import { DumbbellLoader } from './components/DumbbellLoader'
import { AppShell } from './components/layout/AppShell'
import { ToastProvider } from './components/ui/Toast'
import { SelectedDateProvider } from './lib/selected-date'
import DashboardPage from './pages/DashboardPage'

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
      // Don't retry client errors (bad input, not found); retry network/server errors once.
      retry: (failureCount, error) => !(error?.status >= 400 && error?.status < 500) && failureCount < 1,
    },
  },
})

const page = (element) => <Suspense fallback={<DumbbellLoader />}>{element}</Suspense>

// No login on your own computer. A hosted copy (FITZONE_PASSWORD set) asks for its password once per
// device: see AccessGate.
const router = createBrowserRouter([
  {
    element: (
      <SelectedDateProvider>
        <AppShell />
      </SelectedDateProvider>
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
        <MotionConfig reducedMotion="user">
          <AccessGate>
            <RouterProvider router={router} />
          </AccessGate>
        </MotionConfig>
      </ToastProvider>
    </QueryClientProvider>
  )
}
