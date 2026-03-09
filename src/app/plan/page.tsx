'use client'

import { useEffect, useState } from 'react'
import { addDays, format } from 'date-fns'
import { getMondayOf, toISO, weekLabel, getWeekdays } from '@/lib/weeks'
import { suggestWeek } from '@/lib/suggestions'
import { deriveCook, DayAvailability } from '@/components/AvailabilityGrid'
import AvailabilityGrid from '@/components/AvailabilityGrid'
import MealSlot from '@/components/MealSlot'
import { Recipe, Cook } from '@/lib/types'
import { supabase } from '@/lib/supabase'
import { ChevronLeft, ChevronRight, Sparkles, CheckCircle } from 'lucide-react'

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']

type Step = 'availability' | 'plan'

// Task 4: Jason defaults to Friday only (commutes Mon–Thu); wife all false (ER schedule varies)
function defaultAvailability(monday: Date): DayAvailability[] {
  return getWeekdays(monday).map((d, i) => ({
    date:  toISO(d),
    label: DAY_SHORT[i],
    jason: i === 4,  // Friday only
    wife:  false,
  }))
}

// Reconstruct availability toggles from a saved cook value
function cookToAvailability(cook: Cook): { jason: boolean; wife: boolean } {
  return {
    jason: cook === 'jason' || cook === 'both',
    wife:  cook === 'wife'  || cook === 'both',
  }
}

export default function PlanPage() {
  const [monday, setMonday] = useState<Date>(getMondayOf())
  const [step, setStep]     = useState<Step>('availability')

  const [availability, setAvailability] = useState<DayAvailability[]>(() =>
    defaultAvailability(getMondayOf())
  )
  const [plan, setPlan]                     = useState<Record<string, Recipe | null>>({})
  const [generating, setGenerating]         = useState(false)
  const [confirmed, setConfirmed]           = useState(false)
  const [confirming, setConfirming]         = useState(false)
  const [weekComplete, setWeekComplete]     = useState(false)
  const [markingComplete, setMarkingComplete] = useState(false)

  // Task 5: Load saved plan when navigating weeks, or reset to defaults for new weeks
  useEffect(() => {
    let cancelled = false

    async function loadWeek() {
      const { data: mealPlan } = await supabase
        .from('meal_plans')
        .select('id, confirmed')
        .eq('week_start', toISO(monday))
        .maybeSingle()

      if (cancelled) return

      if (!mealPlan) {
        setAvailability(defaultAvailability(monday))
        setPlan({})
        setConfirmed(false)
        setWeekComplete(false)
        setStep('availability')
        return
      }

      const { data: slots } = await supabase
        .from('meal_plan_slots')
        .select('plan_date, recipe_id, cook, recipes(*)')
        .eq('meal_plan_id', mealPlan.id)

      if (cancelled) return

      if (!slots?.length) {
        setAvailability(defaultAvailability(monday))
        setPlan({})
        setConfirmed(mealPlan.confirmed)
        setWeekComplete(false)
        setStep('availability')
        return
      }

      // Reconstruct availability from saved cook values
      const slotMap = Object.fromEntries(slots.map((s) => [s.plan_date, s]))
      const loadedAvailability: DayAvailability[] = getWeekdays(monday).map((d, i) => {
        const iso  = toISO(d)
        const slot = slotMap[iso]
        const { jason, wife } = slot
          ? cookToAvailability(slot.cook as Cook)
          : { jason: false, wife: false }
        return { date: iso, label: DAY_SHORT[i], jason, wife }
      })

      // Reconstruct plan map
      const loadedPlan: Record<string, Recipe | null> = {}
      for (const slot of slots) {
        loadedPlan[slot.plan_date] = (slot as any).recipes ?? null
      }

      setAvailability(loadedAvailability)
      setPlan(loadedPlan)
      setConfirmed(mealPlan.confirmed)
      setWeekComplete(false)
      setStep('plan')
    }

    loadWeek()
    return () => { cancelled = true }
  }, [monday])

  function handleAvailabilityChange(date: string, person: 'jason' | 'wife', value: boolean) {
    setAvailability((prev) =>
      prev.map((d) => (d.date === date ? { ...d, [person]: value } : d))
    )
  }

  async function generatePlan() {
    setGenerating(true)
    const cooks: { date: string; cook: Cook }[] = availability.map((d) => ({
      date: d.date,
      cook: deriveCook(d.jason, d.wife),
    }))
    const suggestions = await suggestWeek(cooks)
    setPlan(suggestions)
    setStep('plan')
    setGenerating(false)
  }

  function handleRecipeChange(date: string, recipe: Recipe | null) {
    setPlan((prev) => ({ ...prev, [date]: recipe }))
  }

  function navigateWeek(dir: -1 | 1) {
    setMonday((prev) => addDays(prev, dir * 7))
  }

  // Task 1: Save confirmed plan to Supabase
  async function confirmPlan() {
    setConfirming(true)

    // Upsert meal_plans row (unique on week_start)
    const { data: mealPlan, error: planError } = await supabase
      .from('meal_plans')
      .upsert({ week_start: toISO(monday), confirmed: true }, { onConflict: 'week_start' })
      .select('id')
      .single()

    if (planError || !mealPlan) {
      console.error('Failed to save meal plan:', planError)
      setConfirming(false)
      return
    }

    // Upsert one slot per weekday (unique on meal_plan_id + plan_date)
    const slots = availability.map((day) => ({
      meal_plan_id: mealPlan.id,
      plan_date:    day.date,
      recipe_id:    plan[day.date]?.id ?? null,
      cook:         deriveCook(day.jason, day.wife),
    }))

    const { error: slotsError } = await supabase
      .from('meal_plan_slots')
      .upsert(slots, { onConflict: 'meal_plan_id,plan_date' })

    if (slotsError) {
      console.error('Failed to save slots:', slotsError)
      setConfirming(false)
      return
    }

    setConfirmed(true)
    setConfirming(false)
  }

  // Task 3: Write cook_history and update recipe stats
  async function markWeekComplete() {
    setMarkingComplete(true)

    const { data: mealPlan } = await supabase
      .from('meal_plans')
      .select('id')
      .eq('week_start', toISO(monday))
      .single()

    if (!mealPlan) { setMarkingComplete(false); return }

    const { data: slots } = await supabase
      .from('meal_plan_slots')
      .select('recipe_id, plan_date')
      .eq('meal_plan_id', mealPlan.id)
      .not('recipe_id', 'is', null)

    if (!slots?.length) { setMarkingComplete(false); return }

    // Insert cook_history rows (one per slot)
    await supabase
      .from('cook_history')
      .insert(slots.map((s) => ({ recipe_id: s.recipe_id, cooked_on: s.plan_date })))

    // Get current times_cooked for each unique recipe
    const recipeIds = [...new Set(slots.map((s) => s.recipe_id as string))]
    const { data: recipes } = await supabase
      .from('recipes')
      .select('id, times_cooked')
      .in('id', recipeIds)

    const timesMap = Object.fromEntries((recipes ?? []).map((r) => [r.id, r.times_cooked]))

    // Find the latest plan_date per recipe (handles same recipe appearing twice)
    const latestDate: Record<string, string> = {}
    for (const s of slots) {
      if (!s.recipe_id) continue
      if (!latestDate[s.recipe_id] || s.plan_date > latestDate[s.recipe_id]) {
        latestDate[s.recipe_id] = s.plan_date
      }
    }

    // Update last_cooked and times_cooked for each recipe
    await Promise.all(
      recipeIds.map((id) =>
        supabase
          .from('recipes')
          .update({ last_cooked: latestDate[id], times_cooked: (timesMap[id] ?? 0) + 1 })
          .eq('id', id)
      )
    )

    setWeekComplete(true)
    setMarkingComplete(false)
  }

  const cookDays = availability.filter((d) => deriveCook(d.jason, d.wife) !== 'takeout')

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 pt-12 pb-3">
          {/* Week nav */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigateWeek(-1)}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="text-center">
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Week of</p>
              <p className="text-base font-bold text-gray-900">{weekLabel(monday)}</p>
            </div>
            <button
              onClick={() => navigateWeek(1)}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Step tabs */}
          <div className="flex mt-3 bg-gray-100 rounded-lg p-0.5">
            {(['availability', 'plan'] as Step[]).map((s) => (
              <button
                key={s}
                onClick={() => {
                  if (s === 'availability') setStep('availability')
                  else if (s === 'plan' && Object.keys(plan).length > 0) setStep('plan')
                }}
                className={`flex-1 text-sm font-medium py-1.5 rounded-md transition-colors capitalize ${
                  step === s
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500'
                }`}
              >
                {s === 'availability' ? "1. Who's home" : '2. Meal plan'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4">

        {/* ── Step 1: Availability ── */}
        {step === 'availability' && (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">
              Toggle who&apos;s available to cook each night. Nights with no one available become takeout.
            </p>

            <AvailabilityGrid
              monday={monday}
              availability={availability}
              onChange={handleAvailabilityChange}
            />

            <div className="pt-2">
              <p className="text-xs text-gray-400 mb-3 text-center">
                {cookDays.length} cook nights · {5 - cookDays.length} takeout nights
              </p>
              <button
                onClick={generatePlan}
                disabled={generating || cookDays.length === 0}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles size={18} />
                {generating ? 'Generating plan…' : 'Generate meal plan'}
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2: Meal Plan ── */}
        {step === 'plan' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">Tap &quot;Swap&quot; on any night to change the recipe.</p>
              <button
                onClick={() => {
                  setStep('availability')
                  generatePlan()
                }}
                className="text-xs text-blue-600 font-medium hover:underline"
              >
                Re-generate
              </button>
            </div>

            {availability.map((day) => {
              const cook = deriveCook(day.jason, day.wife)
              return (
                <MealSlot
                  key={day.date}
                  date={day.date}
                  label={`${day.label} ${format(new Date(day.date + 'T12:00:00'), 'M/d')}`}
                  cook={cook}
                  recipe={plan[day.date] ?? null}
                  onRecipeChange={handleRecipeChange}
                />
              )
            })}

            {/* Confirm / Complete buttons */}
            <div className="pt-2 space-y-2">
              {confirmed ? (
                <>
                  <div className="flex items-center justify-center gap-2 py-3 bg-green-50 rounded-xl border border-green-200 text-green-700 font-semibold text-sm">
                    <CheckCircle size={18} />
                    Plan confirmed! Head to Grocery →
                  </div>
                  {weekComplete ? (
                    <div className="flex items-center justify-center gap-2 py-3 bg-purple-50 rounded-xl border border-purple-200 text-purple-700 font-semibold text-sm">
                      <CheckCircle size={18} />
                      Week marked complete!
                    </div>
                  ) : (
                    <button
                      onClick={markWeekComplete}
                      disabled={markingComplete}
                      className="w-full py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold rounded-xl transition-colors"
                    >
                      {markingComplete ? 'Saving…' : 'Mark week complete'}
                    </button>
                  )}
                </>
              ) : (
                <button
                  onClick={confirmPlan}
                  disabled={confirming}
                  className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold rounded-xl transition-colors"
                >
                  {confirming ? 'Saving…' : 'Confirm this plan'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
