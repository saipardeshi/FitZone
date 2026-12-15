import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { api } from './api'
import { useToast } from '../components/ui/Toast'

/**
 * Data hooks (TanStack Query). Each screen reads through these so caching, refetching and
 * "keep the previous day on screen while the next one loads" behave the same everywhere.
 */

export const useSummary = (date) =>
  useQuery({ queryKey: ['summary', date], queryFn: () => api.summary(date), placeholderData: keepPreviousData })

export const useProfile = () => useQuery({ queryKey: ['profile'], queryFn: api.profile, staleTime: 5 * 60_000 })

export const useMeals = (date) =>
  useQuery({ queryKey: ['meals', date], queryFn: () => api.meals(date), placeholderData: keepPreviousData })

export const useWorkouts = (date) =>
  useQuery({ queryKey: ['workouts', date], queryFn: () => api.workouts(date), placeholderData: keepPreviousData })

export const useMonthExpenses = (month) =>
  useQuery({ queryKey: ['expenses', month], queryFn: () => api.expenses({ month }), placeholderData: keepPreviousData })

export const useExpenseTotals = (date) =>
  useQuery({ queryKey: ['expenseTotals', date], queryFn: () => api.expenseTotals(date), placeholderData: keepPreviousData })

export const useReport = (range, date) =>
  useQuery({ queryKey: ['report', range, date], queryFn: () => api.report(range, date), placeholderData: keepPreviousData })

export const useCalendar = (month) =>
  useQuery({ queryKey: ['calendar', month], queryFn: () => api.calendar(month), placeholderData: keepPreviousData })

export const useAiStatus = () => useQuery({ queryKey: ['aiStatus'], queryFn: api.aiStatus, staleTime: 5 * 60_000 })

export const useExerciseNames = () =>
  useQuery({ queryKey: ['exerciseNames'], queryFn: api.exerciseNames, staleTime: 5 * 60_000 })

export const useFoodSearch = (q) =>
  useQuery({
    queryKey: ['foods', 'search', q],
    queryFn: ({ signal }) => api.foods({ q, limit: 20 }, signal),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
  })

export const useCustomFoods = () =>
  useQuery({ queryKey: ['foods', 'custom'], queryFn: ({ signal }) => api.foods({ customOnly: true, limit: 200 }, signal) })

/** Which cached data each kind of change makes stale. */
const AFFECTS = {
  meal: ['summary', 'meals', 'report', 'calendar'],
  workout: ['summary', 'workouts', 'report', 'calendar', 'exerciseNames', 'previous'],
  expense: ['summary', 'expenses', 'expenseTotals', 'report', 'calendar'],
  profile: ['profile', 'summary', 'report'],
  weight: ['summary', 'report', 'profile'],
  food: ['foods'],
}

export function useInvalidate() {
  const qc = useQueryClient()
  return useCallback((kind) => Promise.all(AFFECTS[kind].map((key) => qc.invalidateQueries({ queryKey: [key] }))), [qc])
}

/**
 * A write (create/update/delete) that refreshes the affected screens and shows a toast.
 * @param kind     key of AFFECTS
 * @param success  toast text on success (string or function of the result)
 */
export function useSaveMutation({ kind, mutationFn, success, onSuccess }) {
  const invalidate = useInvalidate()
  const toast = useToast()
  return useMutation({
    mutationFn,
    onSuccess: (data, variables) => {
      invalidate(kind)
      const message = typeof success === 'function' ? success(data, variables) : success
      if (message) toast.success(message)
      onSuccess?.(data, variables)
    },
    onError: (err) => toast.error(err.message),
  })
}
