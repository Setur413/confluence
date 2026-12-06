// Kenyan time (EAT, UTC+3, no daylight saving). All times shown in the app use this.
const eatFormatter = new Intl.DateTimeFormat('en-KE', {
  timeZone: 'Africa/Nairobi',
  day: '2-digit',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

export function formatEat(iso: string): string {
  return eatFormatter.format(new Date(iso))
}

export function minutesBetween(fromIso: string, toMs: number): number {
  return Math.max(0, Math.round((toMs - new Date(fromIso).getTime()) / 60000))
}

const eatDayFormatter = new Intl.DateTimeFormat('en-KE', {
  timeZone: 'Africa/Nairobi',
  weekday: 'short',
  day: '2-digit',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

// Example: "Fri, 04 Dec, 4:30 pm"
export function formatEatDay(iso: string): string {
  return eatDayFormatter.format(new Date(iso))
}

const eatDateKeyFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi' })

// "2026-12-04" for the Kenyan calendar day of a moment, used to decide what counts as "today".
export function eatDateKey(isoOrMs: string | number): string {
  return eatDateKeyFormatter.format(new Date(isoOrMs))
}

export function formatCountdown(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h > 0 ? `${h} h ${m} min` : `${m} min`
}
