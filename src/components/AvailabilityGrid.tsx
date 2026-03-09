'use client'

import { Cook } from '@/lib/types'
import { slotLabel } from '@/lib/weeks'
import { addDays } from 'date-fns'

interface DayAvailability {
  date: string
  label: string
  jason: boolean
  wife: boolean
}

interface AvailabilityGridProps {
  monday: Date
  availability: DayAvailability[]
  onChange: (date: string, person: 'jason' | 'wife', value: boolean) => void
}

function deriveCook(jason: boolean, wife: boolean): Cook {
  if (jason && wife) return 'both'
  if (jason) return 'jason'
  if (wife) return 'wife'
  return 'takeout'
}

const COOK_LABELS: Record<Cook, { label: string; color: string }> = {
  both:    { label: 'Both cooking',  color: 'text-blue-700 bg-blue-50' },
  jason:   { label: 'Jason cooks',   color: 'text-indigo-700 bg-indigo-50' },
  wife:    { label: 'Wife cooks',    color: 'text-violet-700 bg-violet-50' },
  takeout: { label: '🥡 Takeout',    color: 'text-gray-500 bg-gray-100' },
}

export default function AvailabilityGrid({
  monday,
  availability,
  onChange,
}: AvailabilityGridProps) {
  return (
    <div className="space-y-2">
      {/* Column headers */}
      <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-1 text-xs text-gray-500 font-medium">
        <span>Night</span>
        <span className="w-14 text-center">Jason</span>
        <span className="w-14 text-center">Wife</span>
        <span className="w-24 text-center">Result</span>
      </div>

      {availability.map((day) => {
        const cook = deriveCook(day.jason, day.wife)
        const { label, color } = COOK_LABELS[cook]

        return (
          <div
            key={day.date}
            className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-2 bg-white rounded-lg border border-gray-200 px-3 py-2.5"
          >
            {/* Day label */}
            <span className="text-sm font-medium text-gray-800">{day.label}</span>

            {/* Jason toggle */}
            <div className="w-14 flex justify-center">
              <button
                onClick={() => onChange(day.date, 'jason', !day.jason)}
                className={`w-10 h-6 rounded-full transition-colors ${
                  day.jason ? 'bg-indigo-500' : 'bg-gray-200'
                }`}
                aria-label={`Jason available ${day.label}`}
              >
                <span
                  className={`block w-5 h-5 bg-white rounded-full shadow transition-transform mx-0.5 ${
                    day.jason ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Wife toggle */}
            <div className="w-14 flex justify-center">
              <button
                onClick={() => onChange(day.date, 'wife', !day.wife)}
                className={`w-10 h-6 rounded-full transition-colors ${
                  day.wife ? 'bg-violet-500' : 'bg-gray-200'
                }`}
                aria-label={`Wife available ${day.label}`}
              >
                <span
                  className={`block w-5 h-5 bg-white rounded-full shadow transition-transform mx-0.5 ${
                    day.wife ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Result badge */}
            <div className="w-24 flex justify-end">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${color}`}>
                {label}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export { deriveCook }
export type { DayAvailability }
