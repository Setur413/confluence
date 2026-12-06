// Rule R2: market structure. Swings, BOS (break of structure) and CHoCH (change of character).
import type { Candle } from './types'

export type Trend = 'bullish' | 'bearish' | null

export type Swing = {
  kind: 'high' | 'low'
  index: number // position of the swing candle in the list
  time: number
  price: number
}

export type StructureEvent = {
  type: 'BOS' | 'CHoCH'
  direction: 'bullish' | 'bearish'
  index: number // the candle whose BODY closed beyond the level
  time: number
  level: number // the swing price that was broken
  swingIndex: number
  swingTime: number
}

export type StructureResult = {
  swings: Swing[]
  events: StructureEvent[]
  trend: Trend
}

// A swing high is a candle whose high is above the highs of the `lookback` candles on each side.
// A swing low is the reverse. Equal values do not count. A swing is only known once
// the `lookback` candles after it have closed, so the last candles can never be swings yet.
export function findSwings(candles: Candle[], lookback = 3): Swing[] {
  const swings: Swing[] = []
  for (let i = lookback; i < candles.length - lookback; i++) {
    let isHigh = true
    let isLow = true
    for (let k = 1; k <= lookback; k++) {
      if (!(candles[i].high > candles[i - k].high && candles[i].high > candles[i + k].high)) isHigh = false
      if (!(candles[i].low < candles[i - k].low && candles[i].low < candles[i + k].low)) isLow = false
    }
    if (isHigh) swings.push({ kind: 'high', index: i, time: candles[i].time, price: candles[i].high })
    if (isLow) swings.push({ kind: 'low', index: i, time: candles[i].time, price: candles[i].low })
  }
  return swings
}

// Walks the candles in order and records every BOS and CHoCH.
//  - "Last swing" means the most recent swing that has been confirmed at that moment.
//  - Only a candle BODY close counts. A wick through the level does nothing.
//  - Closing beyond the last swing in the trend direction is a BOS.
//    Closing beyond the last swing against the trend is a CHoCH, and it flips the trend.
//  - With no trend yet, the first break is a BOS and sets the trend.
//  - After a break, that swing is used up until a new swing of the same kind is confirmed.
export function analyzeStructure(candles: Candle[], lookback = 3): StructureResult {
  const swings = findSwings(candles, lookback)
  const confirmedAt = new Map<number, Swing[]>()
  for (const s of swings) {
    const at = s.index + lookback
    confirmedAt.set(at, [...(confirmedAt.get(at) ?? []), s])
  }

  const events: StructureEvent[] = []
  let trend: Trend = null
  let highLevel: Swing | null = null
  let lowLevel: Swing | null = null

  for (let i = 0; i < candles.length; i++) {
    for (const s of confirmedAt.get(i) ?? []) {
      if (s.kind === 'high') highLevel = s
      else lowLevel = s
    }

    const close = candles[i].close
    if (highLevel && close > highLevel.price) {
      events.push({
        type: trend === 'bearish' ? 'CHoCH' : 'BOS',
        direction: 'bullish',
        index: i,
        time: candles[i].time,
        level: highLevel.price,
        swingIndex: highLevel.index,
        swingTime: highLevel.time,
      })
      trend = 'bullish'
      highLevel = null
    } else if (lowLevel && close < lowLevel.price) {
      events.push({
        type: trend === 'bullish' ? 'CHoCH' : 'BOS',
        direction: 'bearish',
        index: i,
        time: candles[i].time,
        level: lowLevel.price,
        swingIndex: lowLevel.index,
        swingTime: lowLevel.time,
      })
      trend = 'bearish'
      lowLevel = null
    }
  }

  return { swings, events, trend }
}
