import {
  Activity,
  Bed,
  Cookie,
  Dumbbell,
  Footprints,
  HeartPulse,
  Moon,
  Package,
  Pill,
  Receipt,
  Salad,
  Shirt,
  Shield,
  Sun,
  Sunrise,
  Target,
  Zap,
} from 'lucide-react'

/**
 * Shared enums and their display data. The ids match the backend enums exactly.
 * Colours here are *data* colours: they mark identity next to a label and are never used for text.
 */

export const MEAL_TYPES = [
  { id: 'BREAKFAST', label: 'Breakfast', icon: Sunrise },
  { id: 'LUNCH', label: 'Lunch', icon: Sun },
  { id: 'SNACK', label: 'Snack', icon: Cookie },
  { id: 'DINNER', label: 'Dinner', icon: Moon },
]

export const BODY_PARTS = [
  { id: 'CHEST', label: 'Chest', icon: Shield },
  { id: 'BACK', label: 'Back', icon: Activity },
  { id: 'LEGS', label: 'Legs', icon: Footprints },
  { id: 'SHOULDERS', label: 'Shoulders', icon: Target },
  { id: 'ARMS', label: 'Arms', icon: Dumbbell },
  { id: 'CORE', label: 'Core', icon: Zap },
  { id: 'CARDIO', label: 'Cardio', icon: HeartPulse },
  { id: 'REST', label: 'Rest', icon: Bed },
]

/** Fixed category -> colour mapping (monochrome black & white). */
export const EXPENSE_CATEGORIES = [
  { id: 'GYM_FEES', label: 'Gym fees', color: '#ffffff', icon: Dumbbell },
  { id: 'SUPPLEMENTS', label: 'Supplements', color: '#d4d4d4', icon: Pill },
  { id: 'PROTEIN_POWDER', label: 'Protein powder', color: '#a3a3a3', icon: Package },
  { id: 'FOOD_DIET', label: 'Food / diet', color: '#8a8a8a', icon: Salad },
  { id: 'GYM_GEAR', label: 'Gym gear', color: '#6b6b6b', icon: Shirt },
  { id: 'OTHER', label: 'Other', color: '#525252', icon: Receipt },
]

export const MACROS = {
  protein: { label: 'Protein', color: '#ffffff' },
  carbs: { label: 'Carbs', color: '#b3b3b3' },
  fats: { label: 'Fats', color: '#737373' },
}

/** Chart chrome for the black & white theme: recessive grid and axes, text in the ink colours. */
export const CHART = {
  lime: '#ffffff',
  surface: '#0a0a0a',
  grid: '#262626',
  axis: '#404040',
  ink1: '#ffffff',
  ink2: '#b3b3b3',
  tick: { fill: '#b3b3b3', fontSize: 12 },
}

export const STATUS = {
  good: '#ffffff',
  warning: '#d4d4d4',
  serious: '#a3a3a3',
  critical: '#8a8a8a',
}

export const GENDERS = [
  { id: 'MALE', label: 'Male' },
  { id: 'FEMALE', label: 'Female' },
  { id: 'OTHER', label: 'Other' },
]

export const ACTIVITY_LEVELS = [
  { id: 'SEDENTARY', label: 'Sedentary', hint: 'Desk job, little exercise' },
  { id: 'LIGHT', label: 'Light', hint: 'Exercise 1–3 days a week' },
  { id: 'MODERATE', label: 'Moderate', hint: 'Exercise 3–5 days a week' },
  { id: 'ACTIVE', label: 'Active', hint: 'Hard exercise 6–7 days a week' },
  { id: 'VERY_ACTIVE', label: 'Very active', hint: 'Physical job plus training' },
]

export const GOALS = [
  { id: 'CUT', label: 'Cut', hint: 'Lose fat (about 20% below maintenance)' },
  { id: 'MAINTAIN', label: 'Maintain', hint: 'Stay at your current weight' },
  { id: 'BULK', label: 'Bulk', hint: 'Build muscle (about 10% above maintenance)' },
]

export const byId = (list, id) => list.find((item) => item.id === id)
