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

/** Fixed category -> colour mapping (colour follows the category, never its rank). */
export const EXPENSE_CATEGORIES = [
  { id: 'GYM_FEES', label: 'Gym fees', color: '#338ced', icon: Dumbbell },
  { id: 'SUPPLEMENTS', label: 'Supplements', color: '#e76624', icon: Pill },
  { id: 'PROTEIN_POWDER', label: 'Protein powder', color: '#00a888', icon: Package },
  { id: 'FOOD_DIET', label: 'Food / diet', color: '#d28e05', icon: Salad },
  { id: 'GYM_GEAR', label: 'Gym gear', color: '#e24d8b', icon: Shirt },
  { id: 'OTHER', label: 'Other', color: '#9887ef', icon: Receipt },
]

export const MACROS = {
  protein: { label: 'Protein', color: '#e76624' },
  carbs: { label: 'Carbs', color: '#338ced' },
  fats: { label: 'Fats', color: '#00a888' },
}

/** Chart chrome for the dark theme: recessive grid and axes, text in the ink colours. */
export const CHART = {
  lime: '#c6ff3d',
  surface: '#121218',
  grid: '#2a2a31',
  axis: '#45454d',
  ink1: '#f2f2f5',
  ink2: '#a3a3ad',
  tick: { fill: '#a3a3ad', fontSize: 12 },
}

export const STATUS = {
  good: '#0aac23',
  warning: '#fbb315',
  serious: '#f18a59',
  critical: '#dc3c3d',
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
