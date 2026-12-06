// Data rule D2: build bigger candles ourselves, so we control where each candle starts.
//  - 3-minute candles from 1-minute candles (Twelve Data has no 3-minute candles).
//  - 4-hour and daily candles from 1-hour candles, starting at 17:00 New York time.
import { forexDayStart } from './nyTime'
import { HOUR_MS, MINUTE_MS, type BuiltCandle, type Candle } from './types'

// Joins candles into buckets. bucketStart says which bucket a candle belongs to.
// sourceMs is the length of one source candle, used to decide if the newest bucket is finished.
export function aggregate(
  candles: Candle[],
  bucketStart: (timeMs: number) => number,
  bucketMs: number,
  sourceMs: number,
): BuiltCandle[] {
  const sorted = [...candles].sort((a, b) => a.time - b.time)
  if (sorted.length === 0) return []

  const latestEnd = sorted[sorted.length - 1].time + sourceMs
  const out: BuiltCandle[] = []
  let current: BuiltCandle | null = null

  for (const c of sorted) {
    const start = bucketStart(c.time)
    if (current === null || current.time !== start) {
      current = { time: start, open: c.open, high: c.high, low: c.low, close: c.close, complete: false, count: 1 }
      out.push(current)
    } else {
      current.high = Math.max(current.high, c.high)
      current.low = Math.min(current.low, c.low)
      current.close = c.close
      current.count += 1
    }
  }

  for (const b of out) b.complete = b.time + bucketMs <= latestEnd
  return out
}

// 3-minute (or any whole-minute) candles from 1-minute candles, aligned to the clock.
export function buildFromMinutes(candles1m: Candle[], minutes: number): BuiltCandle[] {
  const bucketMs = minutes * MINUTE_MS
  return aggregate(candles1m, (t) => Math.floor(t / bucketMs) * bucketMs, bucketMs, MINUTE_MS)
}

// Candles of `hours` hours from 1-hour candles, starting at 17:00 New York time. Use 4 for 4H, 24 for daily.
export function buildFromHoursNyAnchor(candles1h: Candle[], hours: number): BuiltCandle[] {
  const bucketMs = hours * HOUR_MS
  const bucketStart = (t: number) => {
    const anchor = forexDayStart(t)
    return anchor + Math.floor((t - anchor) / bucketMs) * bucketMs
  }
  return aggregate(candles1h, bucketStart, bucketMs, HOUR_MS)
}

// Candles of `hours` hours from 1-hour candles, aligned to UTC midnight. This is how the data feed does it.
// Kept so we can prove our builder reproduces the feed's own 4-hour candles.
export function buildFromHoursUtc(candles1h: Candle[], hours: number): BuiltCandle[] {
  const bucketMs = hours * HOUR_MS
  return aggregate(candles1h, (t) => Math.floor(t / bucketMs) * bucketMs, bucketMs, HOUR_MS)
}
