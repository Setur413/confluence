import { describe, expect, it } from 'vitest'
import { analyzeStructure, findSwings } from './rule_02_structure'
import type { Candle } from './types'

// Builds simple candles from a list of closes. Each candle has a tiny body and a wick of 0.5
// above and below its close, so neighbouring highs and lows are never equal.
function fromCloses(closes: number[]): Candle[] {
  return closes.map((close, i) => ({
    time: i * 3_600_000,
    open: close - 0.1,
    high: close + 0.5,
    low: close - 0.5,
    close,
  }))
}

describe('R2 swings', () => {
  it('finds a swing high and swing low using one candle on each side', () => {
    const candles = fromCloses([10, 12, 11, 13, 12])
    const swings = findSwings(candles, 1)
    expect(swings.map((s) => `${s.kind}@${s.index}`)).toEqual(['high@1', 'low@2', 'high@3'])
  })

  it('does not count equal highs as a swing', () => {
    const candles: Candle[] = [
      { time: 0, open: 1, high: 5, low: 1, close: 2 },
      { time: 1, open: 2, high: 5, low: 1.5, close: 3 },
      { time: 2, open: 3, high: 4, low: 2, close: 3 },
    ]
    expect(findSwings(candles, 1).filter((s) => s.kind === 'high')).toHaveLength(0)
  })

  it('needs 3 candles on each side by default, so the last 3 candles cannot be swings', () => {
    const closes = [10, 11, 12, 20, 12, 11, 10, 11, 12]
    const swings = findSwings(fromCloses(closes))
    expect(swings.some((s) => s.kind === 'high' && s.index === 3)).toBe(true)
    expect(Math.max(...swings.map((s) => s.index))).toBeLessThanOrEqual(closes.length - 4)
  })
})

describe('R2 BOS and CHoCH', () => {
  // Closes 10 12 11 13 12 14 13 10: two bullish breaks, then a close below the last swing low.
  const closes = [10, 12, 11, 13, 12, 14, 13, 10]

  it('records BOS, BOS, then CHoCH, with the right levels', () => {
    const result = analyzeStructure(fromCloses(closes), 1)
    expect(result.events.map((e) => `${e.type} ${e.direction} @${e.index}`)).toEqual([
      'BOS bullish @3',
      'BOS bullish @5',
      'CHoCH bearish @7',
    ])
    expect(result.events[0].level).toBe(12.5)
    expect(result.events[2].level).toBe(11.5)
    expect(result.trend).toBe('bearish')
  })

  it('ignores a wick through the level when the body does not close beyond it', () => {
    const candles = fromCloses(closes)
    // Last candle: wicks down to 9.5 but closes at 12, above the swing low of 11.5.
    candles[7] = { time: candles[7].time, open: 13, high: 13.5, low: 9.5, close: 12 }
    const result = analyzeStructure(candles, 1)
    expect(result.events.map((e) => e.type)).toEqual(['BOS', 'BOS'])
    expect(result.trend).toBe('bullish')
  })

  it('has no trend and no events on flat data', () => {
    const result = analyzeStructure(fromCloses([5, 5, 5, 5, 5, 5, 5, 5]), 1)
    expect(result.events).toEqual([])
    expect(result.trend).toBeNull()
  })
})
