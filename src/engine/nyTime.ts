// New York time helpers. Forex days start at 17:00 New York time, and that moves with US daylight saving,
// so everything here asks the platform's timezone database instead of using a fixed UTC offset.

const nyFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  weekday: 'short',
})

export type NyParts = {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  weekday: string // Mon, Tue, Wed, Thu, Fri, Sat, Sun
}

export function getNyParts(ms: number): NyParts {
  const o: Record<string, string> = {}
  for (const p of nyFormatter.formatToParts(new Date(ms))) o[p.type] = p.value
  return {
    year: Number(o.year),
    month: Number(o.month),
    day: Number(o.day),
    hour: Number(o.hour),
    minute: Number(o.minute),
    second: Number(o.second),
    weekday: o.weekday,
  }
}

// How far New York local time is ahead of UTC at a moment (negative: -5h in winter, -4h in summer).
function nyOffsetMs(utcMs: number): number {
  const p = getNyParts(utcMs)
  const asIfUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return asIfUtc - Math.floor(utcMs / 1000) * 1000
}

// The UTC moment when a New York wall clock shows year-month-day hour:minute.
export function nyLocalToUtc(year: number, month: number, day: number, hour: number, minute: number): number {
  const guess = Date.UTC(year, month - 1, day, hour, minute)
  const firstTry = guess - nyOffsetMs(guess)
  return guess - nyOffsetMs(firstTry)
}

const anchorCache = new Map<string, number>()

// The most recent 17:00 New York time at or before this moment, in UTC milliseconds.
// This is the start of the "forex day" that the moment belongs to.
export function forexDayStart(ms: number): number {
  const p = getNyParts(ms)
  let { year, month, day } = p
  if (p.hour < 17) {
    const prev = new Date(Date.UTC(year, month - 1, day - 1))
    year = prev.getUTCFullYear()
    month = prev.getUTCMonth() + 1
    day = prev.getUTCDate()
  }
  const key = `${year}-${month}-${day}`
  const cached = anchorCache.get(key)
  if (cached !== undefined) return cached
  const start = nyLocalToUtc(year, month, day, 17, 0)
  anchorCache.set(key, start)
  return start
}
