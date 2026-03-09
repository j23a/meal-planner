'use client'

import { useEffect, useState } from 'react'
import { addDays } from 'date-fns'
import { supabase } from '@/lib/supabase'
import { Recipe } from '@/lib/types'
import { getMondayOf, toISO, weekLabel } from '@/lib/weeks'
import { ClipboardCopy, Check, ShoppingCart, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react'

export default function GroceryPage() {
  const [monday, setMonday] = useState<Date>(getMondayOf())
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied]   = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setRecipes([])

    async function load() {
      const { data: plan } = await supabase
        .from('meal_plans')
        .select('id')
        .eq('week_start', toISO(monday))
        .eq('confirmed', true)
        .maybeSingle()

      if (cancelled) return

      if (!plan) {
        setLoading(false)
        return
      }

      const { data: slots } = await supabase
        .from('meal_plan_slots')
        .select('recipe_id, recipes(*)')
        .eq('meal_plan_id', plan.id)
        .not('recipe_id', 'is', null)

      if (cancelled) return

      const recipeList = slots
        ?.map((s: any) => s.recipes)
        .filter(Boolean) as Recipe[] ?? []

      setRecipes(recipeList)
      setLoading(false)
    }

    load()
    return () => { cancelled = true }
  }, [monday])

  function buildGroceryText(): string {
    if (recipes.length === 0) return ''
    const lines = [
      `🍽 Meal Plan: ${weekLabel(monday)}`,
      '',
      ...recipes.map((r, i) =>
        `${i + 1}. ${r.name}${r.url ? `\n   ${r.url}` : ''}`
      ),
      '',
      '→ Add ingredients to Whole Foods cart from each recipe link above.',
    ]
    return lines.join('\n')
  }

  async function copyToClipboard() {
    await navigator.clipboard.writeText(buildGroceryText())
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 pt-12 pb-3">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setMonday((prev) => addDays(prev, -7))}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="text-center">
              <h1 className="text-base font-bold text-gray-900">Grocery List</h1>
              <p className="text-xs text-gray-500 mt-0.5">{weekLabel(monday)}</p>
            </div>
            <button
              onClick={() => setMonday((prev) => addDays(prev, 7))}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4 space-y-4">

        {loading ? (
          <p className="text-center text-gray-400 py-16">Loading…</p>
        ) : recipes.length === 0 ? (
          <div className="text-center py-16 space-y-2">
            <p className="text-gray-500 font-medium">No confirmed plan for this week.</p>
            <p className="text-sm text-gray-400">
              Confirm your plan on the <strong>Plan</strong> tab first.
            </p>
          </div>
        ) : (
          <>
            {/* Recipe list with links */}
            <div className="space-y-2">
              {recipes.map((recipe, i) => (
                <div
                  key={recipe.id}
                  className="bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3 flex items-start justify-between gap-3"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-400 w-5">{i + 1}</span>
                      <p className="text-sm font-semibold text-gray-900">{recipe.name}</p>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5 ml-7">{recipe.protein} · {recipe.cook_time_bucket}</p>
                  </div>
                  {recipe.url && (
                    <a
                      href={recipe.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 p-1.5 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg"
                      title="Open recipe"
                    >
                      <ExternalLink size={16} />
                    </a>
                  )}
                </div>
              ))}
            </div>

            {/* How to use */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
              <p className="font-semibold mb-1">📋 How to use</p>
              <p className="text-xs leading-relaxed">
                Tap the link icon on each recipe to open it, then add ingredients to your Whole Foods cart.
                Full auto-generated ingredient lists are coming in Phase 2.
              </p>
            </div>

            {/* Copy button */}
            <button
              onClick={copyToClipboard}
              className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 font-semibold text-sm transition-colors ${
                copied
                  ? 'bg-green-500 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {copied ? (
                <><Check size={18} /> Copied to clipboard!</>
              ) : (
                <><ClipboardCopy size={18} /> Copy for Whole Foods</>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
