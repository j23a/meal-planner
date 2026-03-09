/**
 * suggestions.ts
 * ──────────────
 * Core meal suggestion algorithm.
 *
 * Rules (in priority order):
 *  1. Never suggest a recipe cooked in the last 21 days
 *  2. Avoid repeating a protein used in the last 3 days (soft constraint — falls
 *     back to any recipe if nothing fits)
 *  3. Match cook time to who's cooking:
 *       - takeout        → skip (no recipe needed)
 *       - both available → any bucket
 *       - one person     → prefer '<20 min' or '20-40 min'
 *  4. Weight toward favorites and higher-rated recipes
 */

import { supabase } from './supabase'
import { Recipe, Cook, CookTimeBucket } from './types'

// ── Helpers ──────────────────────────────────────────────────────────────────

/** ISO date string N days ago */
function daysAgo(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().split('T')[0]
}

/** Pick a random item from an array, weighted by a weight function */
function weightedRandom<T>(items: T[], weight: (item: T) => number): T {
  const total = items.reduce((sum, item) => sum + weight(item), 0)
  let rand = Math.random() * total
  for (const item of items) {
    rand -= weight(item)
    if (rand <= 0) return item
  }
  return items[items.length - 1]
}

/** Weight a recipe: favorites = 3x, high rating = 2x, otherwise 1x */
function recipeWeight(r: Recipe): number {
  if (r.favorite) return 3
  if (r.rating && r.rating >= 4) return 2
  return 1
}

// ── Main exports ──────────────────────────────────────────────────────────────

/** IDs of recipes cooked in the last N days */
export async function recentlyCookedIds(days = 21): Promise<string[]> {
  const { data } = await supabase
    .from('cook_history')
    .select('recipe_id')
    .gte('cooked_on', daysAgo(days))
  return data?.map((r) => r.recipe_id) ?? []
}

/** Proteins cooked in the last N days */
export async function recentProteins(days = 3): Promise<string[]> {
  const { data } = await supabase
    .from('cook_history')
    .select('recipe_id, recipes(protein)')
    .gte('cooked_on', daysAgo(days))
  const proteins = data
    ?.map((r: any) => r.recipes?.protein)
    .filter(Boolean) as string[]
  return [...new Set(proteins)]
}

export interface SuggestOptions {
  cook: Cook
  /** Recipe IDs already assigned this week (avoid duplicates) */
  excludeIds?: string[]
  /** Proteins to avoid if possible */
  excludeProteins?: string[]
}

/**
 * Suggest a single recipe for one night.
 * Returns null only if the recipe table is completely empty.
 */
export async function suggestRecipe(options: SuggestOptions): Promise<Recipe | null> {
  if (options.cook === 'takeout') return null

  // Preferred cook time based on who's cooking
  const preferredBuckets: CookTimeBucket[] =
    options.cook === 'both'
      ? ['<20 min', '20-40 min', '40+ min']
      : ['<20 min', '20-40 min']

  const allExcluded = options.excludeIds ?? []

  // ── Attempt 1: match time AND avoid recent proteins ────────────────────────
  let { data: candidates } = await supabase
    .from('recipes')
    .select('*')
    .in('cook_time_bucket', preferredBuckets)
    .not('id', 'in', `(${['00000000-0000-0000-0000-000000000000', ...allExcluded].join(',')})`)

  candidates = (candidates ?? []).filter(
    (r) => !(options.excludeProteins ?? []).includes(r.protein)
  )

  if (candidates.length > 0) {
    return weightedRandom(candidates, recipeWeight)
  }

  // ── Attempt 2: match time, allow any protein ───────────────────────────────
  let { data: candidates2 } = await supabase
    .from('recipes')
    .select('*')
    .in('cook_time_bucket', preferredBuckets)
    .not('id', 'in', `(${['00000000-0000-0000-0000-000000000000', ...allExcluded].join(',')})`)

  if ((candidates2 ?? []).length > 0) {
    return weightedRandom(candidates2!, recipeWeight)
  }

  // ── Attempt 3: any recipe not excluded ────────────────────────────────────
  let { data: candidates3 } = await supabase
    .from('recipes')
    .select('*')
    .not('id', 'in', `(${['00000000-0000-0000-0000-000000000000', ...allExcluded].join(',')})`)

  if ((candidates3 ?? []).length > 0) {
    return weightedRandom(candidates3!, recipeWeight)
  }

  // ── Fallback: any recipe at all ───────────────────────────────────────────
  const { data: any } = await supabase.from('recipes').select('*').limit(1)
  return any?.[0] ?? null
}

/**
 * Generate a full week of suggestions.
 * Pass in the 5 weekday cooks (Mon–Fri).
 */
export async function suggestWeek(
  cooks: { date: string; cook: Cook }[]
): Promise<Record<string, Recipe | null>> {
  const recentIds = await recentlyCookedIds(21)
  const recentP   = await recentProteins(3)

  const result: Record<string, Recipe | null> = {}
  const usedIds: string[] = [...recentIds]
  const usedProteins: string[] = [...recentP]

  for (const { date, cook } of cooks) {
    if (cook === 'takeout') {
      result[date] = null
      continue
    }

    const recipe = await suggestRecipe({
      cook,
      excludeIds: usedIds,
      excludeProteins: usedProteins,
    })

    result[date] = recipe
    if (recipe) {
      usedIds.push(recipe.id)
      if (!usedProteins.includes(recipe.protein)) {
        usedProteins.push(recipe.protein)
      }
    }
  }

  return result
}
