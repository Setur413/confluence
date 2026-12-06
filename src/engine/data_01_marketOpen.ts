// Data rule D1: ignore candles from times when the market is closed.
// While the market is closed the feed repeats the last price, which makes fake, nearly flat candles.
import { getNyParts } from './nyTime'

export type Market = 'gold' | 'forex'

// Gold and forex both close on Friday at 17:00 New York time.
// They reopen on Sunday at 18:00 New York time for gold, and 17:00 for forex.
// The times move with US daylight saving, because they are fixed in New York time.
export function isMarketOpen(timeMs: number, market: Market): boolean {
  const p = getNyParts(timeMs)
  const minutes = p.hour * 60 + p.minute
  switch (p.weekday) {
    case 'Sat':
      return false
    case 'Fri':
      return minutes < 17 * 60
    case 'Sun':
      return minutes >= (market === 'gold' ? 18 * 60 : 17 * 60)
    default:
      return true
  }
}

// Keeps only candles whose OPEN time is inside market hours.
export function filterClosedMarket<T extends { time: number }>(candles: T[], market: Market): T[] {
  return candles.filter((c) => isMarketOpen(c.time, market))
}
