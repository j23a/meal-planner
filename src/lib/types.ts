// ─── Database Types ────────────────────────────────────────────────────────
// These mirror the Supabase schema exactly.

export type Protein =
  | 'Chicken'
  | 'Beef'
  | 'Pork'
  | 'Beef/Pork'
  | 'Fish'
  | 'Shrimp'
  | 'Vegetarian'
  | 'Other'

export type CookTimeBucket = '<20 min' | '20-40 min' | '40+ min' | 'Unknown'

export type Cook = 'jason' | 'wife' | 'both' | 'takeout'

export interface Recipe {
  id: string
  name: string
  protein: Protein
  url: string | null
  favorite: boolean
  easy: boolean
  kid_friendly: boolean | null
  cook_time_mins: number | null
  cook_time_bucket: CookTimeBucket
  notes: string | null
  ingredient_count: number | null
  rating: number | null
  times_cooked: number
  last_cooked: string | null   // ISO date string 'YYYY-MM-DD'
  created_at: string
  updated_at: string
}

export interface MealPlan {
  id: string
  week_start: string           // always a Monday, 'YYYY-MM-DD'
  confirmed: boolean
  created_at: string
  slots?: MealPlanSlot[]
}

export interface MealPlanSlot {
  id: string
  meal_plan_id: string
  plan_date: string            // 'YYYY-MM-DD'
  recipe_id: string | null     // null = takeout night
  cook: Cook
  notes: string | null
  recipe?: Recipe              // joined from recipes table
}

export interface Availability {
  id: string
  week_start: string
  plan_date: string
  person: 'jason' | 'wife'
  available: boolean
  notes: string | null
}

export interface CookHistory {
  id: string
  recipe_id: string
  cooked_on: string
  rating: number | null
  notes: string | null
  created_at: string
  recipe?: Recipe
}

// ─── UI / Helper Types ─────────────────────────────────────────────────────

export interface WeekDay {
  date: string          // 'YYYY-MM-DD'
  label: string         // 'Mon', 'Tue', etc.
  fullLabel: string     // 'Monday March 10'
  jasonAvailable: boolean
  wifeAvailable: boolean
  cook: Cook            // derived from availability
}

export interface GroceryItem {
  ingredient: string
  recipes: string[]     // which recipes need this ingredient
}

export const PROTEINS: Protein[] = [
  'Chicken', 'Beef', 'Pork', 'Beef/Pork', 'Fish', 'Shrimp', 'Vegetarian', 'Other',
]

export const COOK_TIME_BUCKETS: CookTimeBucket[] = [
  '<20 min', '20-40 min', '40+ min', 'Unknown',
]

export const COOK_TIME_COLORS: Record<CookTimeBucket, string> = {
  '<20 min':   'bg-green-100 text-green-800',
  '20-40 min': 'bg-yellow-100 text-yellow-800',
  '40+ min':   'bg-orange-100 text-orange-800',
  'Unknown':   'bg-gray-100 text-gray-600',
}

export const PROTEIN_COLORS: Record<string, string> = {
  Chicken:    'bg-amber-100 text-amber-800',
  Beef:       'bg-red-100 text-red-800',
  Pork:       'bg-pink-100 text-pink-800',
  'Beef/Pork':'bg-red-100 text-red-800',
  Fish:       'bg-blue-100 text-blue-800',
  Shrimp:     'bg-cyan-100 text-cyan-800',
  Vegetarian: 'bg-emerald-100 text-emerald-800',
  Other:      'bg-gray-100 text-gray-600',
}
