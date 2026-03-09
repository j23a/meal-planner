'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Recipe, Protein, CookTimeBucket, PROTEINS, COOK_TIME_BUCKETS } from '@/lib/types'
import RecipeCard from '@/components/RecipeCard'
import { Search, SlidersHorizontal } from 'lucide-react'

export default function RecipesPage() {
  const [recipes, setRecipes]           = useState<Recipe[]>([])
  const [loading, setLoading]           = useState(true)
  const [search, setSearch]             = useState('')
  const [proteinFilter, setProteinFilter] = useState<Protein | ''>('')
  const [timeFilter, setTimeFilter]     = useState<CookTimeBucket | ''>('')
  const [favOnly, setFavOnly]           = useState(false)
  const [easyOnly, setEasyOnly]         = useState(false)
  const [showFilters, setShowFilters]   = useState(false)

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('recipes')
        .select('*')
        .order('name')
      if (!error) setRecipes(data ?? [])
      setLoading(false)
    }
    load()
  }, [])

  const filtered = recipes.filter((r) => {
    if (search && !r.name.toLowerCase().includes(search.toLowerCase()) &&
        !r.protein.toLowerCase().includes(search.toLowerCase())) return false
    if (proteinFilter && r.protein !== proteinFilter) return false
    if (timeFilter && r.cook_time_bucket !== timeFilter) return false
    if (favOnly && !r.favorite) return false
    if (easyOnly && !r.easy) return false
    return true
  })

  const activeFilters = [proteinFilter, timeFilter, favOnly, easyOnly].filter(Boolean).length

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 pt-12 pb-3">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-xl font-bold text-gray-900">Recipes</h1>
            <span className="text-sm text-gray-500">{filtered.length} recipes</span>
          </div>

          {/* Search */}
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recipes…"
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 bg-gray-50"
            />
          </div>

          {/* Filter toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`mt-2 flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg transition-colors ${
              activeFilters > 0
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-600'
            }`}
          >
            <SlidersHorizontal size={14} />
            Filters {activeFilters > 0 && `(${activeFilters})`}
          </button>
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="max-w-lg mx-auto px-4 pb-3 space-y-3 border-t border-gray-100 pt-3">
            {/* Protein */}
            <div>
              <label className="text-xs text-gray-500 font-medium mb-1.5 block">Protein</label>
              <div className="flex flex-wrap gap-1.5">
                {PROTEINS.map((p) => (
                  <button
                    key={p}
                    onClick={() => setProteinFilter(proteinFilter === p ? '' : p)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      proteinFilter === p
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Cook time */}
            <div>
              <label className="text-xs text-gray-500 font-medium mb-1.5 block">Cook time</label>
              <div className="flex flex-wrap gap-1.5">
                {COOK_TIME_BUCKETS.map((b) => (
                  <button
                    key={b}
                    onClick={() => setTimeFilter(timeFilter === b ? '' : b)}
                    className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                      timeFilter === b
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick toggles */}
            <div className="flex gap-2">
              {[
                { label: '❤️ Favorites', value: favOnly, set: setFavOnly },
                { label: '⚡ Easy',       value: easyOnly, set: setEasyOnly },
              ].map(({ label, value, set }) => (
                <button
                  key={label}
                  onClick={() => set(!value)}
                  className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                    value
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-600 border-gray-200'
                  }`}
                >
                  {label}
                </button>
              ))}

              {activeFilters > 0 && (
                <button
                  onClick={() => {
                    setProteinFilter('')
                    setTimeFilter('')
                    setFavOnly(false)
                    setEasyOnly(false)
                  }}
                  className="text-xs px-3 py-1.5 rounded-full border border-red-200 text-red-500 bg-white"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Recipe grid */}
      <div className="max-w-lg mx-auto px-4 py-4 space-y-3">
        {loading ? (
          <div className="text-center py-16 text-gray-400">Loading recipes…</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">No recipes match your filters</div>
        ) : (
          filtered.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))
        )}
      </div>
    </div>
  )
}
