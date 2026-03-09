'use client'

import { Recipe, COOK_TIME_COLORS, PROTEIN_COLORS } from '@/lib/types'
import { ExternalLink, Star, Heart, Clock } from 'lucide-react'

interface RecipeCardProps {
  recipe: Recipe
  onSelect?: (recipe: Recipe) => void  // optional — used in swap mode
  selected?: boolean
  compact?: boolean
}

export default function RecipeCard({
  recipe,
  onSelect,
  selected = false,
  compact = false,
}: RecipeCardProps) {
  const ctColor = COOK_TIME_COLORS[recipe.cook_time_bucket] ?? 'bg-gray-100 text-gray-600'
  const pColor  = PROTEIN_COLORS[recipe.protein] ?? 'bg-gray-100 text-gray-600'

  return (
    <div
      onClick={() => onSelect?.(recipe)}
      className={`
        bg-white rounded-xl border transition-all
        ${onSelect ? 'cursor-pointer active:scale-95' : ''}
        ${selected
          ? 'border-blue-500 ring-2 ring-blue-200 shadow-md'
          : 'border-gray-200 shadow-sm hover:shadow-md'
        }
        ${compact ? 'p-3' : 'p-4'}
      `}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <h3 className={`font-semibold text-gray-900 leading-snug flex-1 ${compact ? 'text-sm' : 'text-base'}`}>
          {recipe.name}
        </h3>
        <div className="flex items-center gap-1 shrink-0">
          {recipe.favorite && (
            <Heart size={14} className="text-red-400 fill-red-400" />
          )}
          {recipe.rating && (
            <span className="flex items-center gap-0.5 text-xs text-amber-500 font-medium">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              {recipe.rating.toFixed(1)}
            </span>
          )}
        </div>
      </div>

      {/* Tags row */}
      <div className="flex flex-wrap gap-1.5 mt-2">
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${pColor}`}>
          {recipe.protein}
        </span>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ctColor}`}>
          <Clock size={10} className="inline mr-0.5 -mt-0.5" />
          {recipe.cook_time_bucket}
        </span>
        {recipe.kid_friendly && (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
            👧 kid-friendly
          </span>
        )}
        {recipe.easy && !compact && (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-teal-100 text-teal-700">
            easy
          </span>
        )}
      </div>

      {/* Notes */}
      {recipe.notes && !compact && (
        <p className="mt-2 text-xs text-gray-500 leading-relaxed line-clamp-2">
          {recipe.notes}
        </p>
      )}

      {/* Link */}
      {recipe.url && !compact && (
        <a
          href={recipe.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
        >
          View recipe <ExternalLink size={11} />
        </a>
      )}
    </div>
  )
}
