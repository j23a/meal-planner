/**
 * weeks.ts
 * ────────
 * Date/week utilities. All meal plans are keyed by Monday of that week.
 */

import { format, startOfWeek, addDays, isMonday } from 'date-fns'

export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
export const DAY_FULL   = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']

/** Get the Monday of the current week (or a given date's week) */
export function getMondayOf(date: Date = new Date()): Date {
  return startOfWeek(date, { weekStartsOn: 1 })
}

/** Format a Date as 'YYYY-MM-DD' */
export function toISO(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

/** Get Mon–Fri dates for the week containing `date` */
export function getWeekdays(monday: Date): Date[] {
  return Array.from({ length: 5 }, (_, i) => addDays(monday, i))
}

/** Human-readable week label: "March 10 – 14, 2025" */
export function weekLabel(monday: Date): string {
  const fri = addDays(monday, 4)
  if (monday.getMonth() === fri.getMonth()) {
    return `${format(monday, 'MMMM d')} – ${format(fri, 'd, yyyy')}`
  }
  return `${format(monday, 'MMM d')} – ${format(fri, 'MMM d, yyyy')}`
}

/** Short date label for a slot: "Mon 3/10" */
export function slotLabel(date: Date): { short: string; full: string } {
  return {
    short: format(date, 'EEE M/d'),
    full:  format(date, 'EEEE, MMMM d'),
  }
}
