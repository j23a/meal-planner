'use client'

import { useState } from 'react'
import { Recipe, Cook, PROTEIN_COLORS, COOK_TIME_COLORS } from '@/lib/types'
import { supabase } from '@/lib/supabase'
import { RefreshCw, ExternalLink, X, Clock } from 'lucide-react'
import RecipeCard from './RecipeCard'

interface MealSlotProps {
  date: string
  label: string
  cook: Cook
  recipe: Recipe | null
  onRecipeChange: (date: string, recipe: Recipe | null) => void
}

const COOK_BADGE: Record<Cook, string> = {
  both:    'bg-blue-100 text-blue-700',
  jason:   'bg-indigo-100 text-indigo-700',
  wife:    'bg-violet-100 text-violet-700',
  takeout: 'bg-gray-100 text-gray-500',
}

export default function MealSlot({
  date,
  label,
  cook,
  recipe,
  onRecipeChange,
}: MealSlotProps) {
  const [swapping, setSwapping]     = useState(false)
  const [allRecipes, setAllRecipes] = useState<Recipe[]>([])
  const [loading, setLoading]       = useState(false)
  const [search, setSearch]         = useState('')

  async function openSwap() {
    setSwapping(true)
    setLoading(true)
    const { data } = await supabase
      .from('recipes')
      .select('*')
      .order('name')
    setAllRecipes(data ?? [])
    setLoading(false)
  }

  const filtered = allRecipes.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.protein.toLowerCase().includes(search.toLowerCase())
  )

  if (cook === 'takeout') {
    return (
      <div className="bg-gray-50 rounded-xl border border-dashed border-gray-300 p-4 flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-700">{label}</p>
          <p className="text-xs text-gray-400 mt-0.5">Takeout night</p>
        </div>
        <span className="text-2xl">🥡</span>
      </div>
    )
  }

  return (
    <>
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-800">{label}</span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${COOK_BADGE[cook]}`}>
              {cook === 'both' ? 'Both' : cook === 'jason' ? 'Jason' : 'Wife'}
            </span>
          </div>
          <button
            onClick={openSwap}
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            <RefreshCw size={13} />
            Swap
          </button>
        </div>

        {/* Recipe */}
        <div className="px-4 py-3">
          {recipe ? (
            <div>
              <p className="font-medium text-gray-900 text-sm leading-snug">{recipe.name}</p>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${PROTEIN_COLORS[recipe.protein] ?? 'bg-gray-100 text-gray-600'}`}>
                  {recipe.protein}
                </span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${COOK_TIME_COLORS[recipe.cook_time_bucket]}`}>
                  <Clock size={10} className="inline mr-0.5 -mt-0.5" />
                  {recipe.cook_time_bucket}
                </span>
              </div>
              {recipe.url && (
                <a
                  href={recipe.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                >
                  View recipe <ExternalLink size={11} />
                </a>
              )}
            </div>
          ) : (
            <div className="text-center py-2">
              <p className="text-sm text-gray-400">No recipe assigned</p>
              <button onClick={openSwap} className="mt-1 text-xs text-blue-600 hover:underline">
                Pick one
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Swap drawer */}
      {swapping && (
        <div className="fixed inset-0 bg-black/40 z-50 flex flex-col justify-end">
          <div className="bg-white rounded-t-2xl max-h-[80vh] flex flex-col">
            {/* Drawer header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">Choose a recipe for {label}</h2>
              <button onClick={() => setSwapping(false)}>
                <X size={20} className="text-gray-400" />
              </button>
            </div>

            {/* Search */}
            <div className="px-4 py-2 border-b border-gray-100">
              <input
                autoFocus
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search recipes or protein…"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>

            {/* Recipe list */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
              {loading ? (
                <p className="text-center text-gray-400 py-8">Loading recipes…</p>
              ) : filtered.length === 0 ? (
                <p className="text-center text-gray-400 py-8">No recipes found</p>
              ) : (
                filtered.map((r) => (
                  <RecipeCard
                    key={r.id}
                    recipe={r}
                    compact
                    selected={recipe?.id === r.id}
                    onSelect={(selected) => {
                      onRecipeChange(date, selected)
                      setSwapping(false)
                    }}
                  />
                ))
              )}
            </div>

            {/* Clear button */}
            <div className="px-4 py-3 border-t border-gray-100">
              <button
                onClick={() => {
                  onRecipeChange(date, null)
                  setSwapping(false)
                }}
                className="w-full py-2.5 rounded-xl border border-gray-200 text-sm text-gray-500 hover:bg-gray-50"
              >
                Mark as takeout night
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
