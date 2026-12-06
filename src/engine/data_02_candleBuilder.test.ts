import { describe, expect, it } from 'vitest'
import { buildFromHoursNyAnchor, buildFromHoursUtc, buildFromMinutes } from './data_02_candleBuilder'
import { filterClosedMarket } from './data_01_marketOpen'
import type { Candle } from './types'

const utc = (iso: string) => new Date(iso).getTime()
const iso = (ms: number) => new Date(ms).toISOString()

// Real 1H candles from the app, Friday 4 Dec 2026 evening to Saturday morning (open times in UTC).
const real1h: Candle[] = [
  { time: utc('2026-12-04T20:00:00Z'), open: 3783.58298, high: 3789.02698, low: 3780.00378, close: 3788.83215 }, // 11:00 pm EAT
  { time: utc('2026-12-04T21:00:00Z'), open: 3788.36114, high: 3793.18544, low: 3781.43316, close: 3792.38851 }, // 12:00 am EAT
  { time: utc('2026-12-04T22:00:00Z'), open: 3792.65991, high: 3793.3389, low: 3790.18691, close: 3790.52254 }, // 1:00 am EAT
  { time: utc('2026-12-04T23:00:00Z'), open: 3790.43733, high: 3790.61837, low: 3790.3809, close: 3790.51985 }, // 2:00 am EAT
]

describe('D2 builder reproduces the feed', () => {
  it('UTC-aligned 4H from 1H equals the 4H candle the feed gave us for 4 Dec 11:00 pm EAT', () => {
    const [candle] = buildFromHoursUtc(real1h, 4)
    expect(iso(candle.time)).toBe('2026-12-04T20:00:00.000Z')
    expect(candle.open).toBe(3783.58298)
    expect(candle.high).toBe(3793.3389)
    expect(candle.low).toBe(3780.00378)
    expect(candle.close).toBe(3790.51985)
    expect(candle.count).toBe(4)
  })
})

describe('D2 New York anchored 4H', () => {
  it('starts 4H candles at 22:00, 02:00, 06:00, 10:00, 14:00, 18:00 UTC in winter', () => {
    const hours: Candle[] = []
    // One 1H candle for every hour of 3 Dec 2026 (UTC) with simple values.
    for (let h = 0; h < 24; h++) {
      const time = utc('2026-12-03T00:00:00Z') + h * 3_600_000
      hours.push({ time, open: h, high: h + 1, low: h - 1, close: h })
    }
    const starts = buildFromHoursNyAnchor(hours, 4).map((c) => iso(c.time).slice(11, 13))
    expect(starts).toEqual(['22', '02', '06', '10', '14', '18', '22'])
  })

  it('starts 4H candles at 21:00 UTC in summer (New York is UTC-4)', () => {
    const hours: Candle[] = []
    for (let h = 0; h < 8; h++) {
      const time = utc('2026-07-15T00:00:00Z') + h * 3_600_000
      hours.push({ time, open: h, high: h + 1, low: h - 1, close: h })
    }
    const starts = buildFromHoursNyAnchor(hours, 4).map((c) => iso(c.time).slice(11, 13))
    expect(starts).toEqual(['21', '01', '05'])
  })

  it('after dropping closed-market candles, the Friday 18:00 UTC candle holds only the two real hours', () => {
    const kept = filterClosedMarket(real1h, 'gold')
    const built = buildFromHoursNyAnchor(kept, 4)
    expect(built).toHaveLength(1)
    expect(iso(built[0].time)).toBe('2026-12-04T18:00:00.000Z')
    expect(built[0].count).toBe(2)
    expect(built[0].open).toBe(3783.58298)
    expect(built[0].high).toBe(3793.18544)
    expect(built[0].low).toBe(3780.00378)
    expect(built[0].close).toBe(3792.38851)
    expect(built[0].complete).toBe(true) // it ended at the 22:00 UTC close
  })

  it('daily candles start at 17:00 New York time', () => {
    const hours: Candle[] = []
    for (let h = 0; h < 48; h++) {
      const time = utc('2026-12-02T00:00:00Z') + h * 3_600_000
      hours.push({ time, open: h, high: h + 1, low: h - 1, close: h })
    }
    const starts = buildFromHoursNyAnchor(hours, 24).map((c) => iso(c.time))
    expect(starts).toEqual(['2026-12-01T22:00:00.000Z', '2026-12-02T22:00:00.000Z', '2026-12-03T22:00:00.000Z'])
  })

  it('marks the newest candle as not complete while it is still forming', () => {
    const hours: Candle[] = [0, 1, 2, 3, 4, 5].map((i) => ({
      time: utc('2026-12-03T22:00:00Z') + i * 3_600_000,
      open: 1,
      high: 2,
      low: 0,
      close: 1,
    }))
    const built = buildFromHoursNyAnchor(hours, 4)
    expect(built.map((c) => c.complete)).toEqual([true, false])
  })
})

describe('D2 3-minute candles from 1-minute candles', () => {
  it('joins three 1-minute candles', () => {
    const base = utc('2026-12-03T10:00:00Z')
    const minutes: Candle[] = [
      { time: base, open: 10, high: 12, low: 9, close: 11 },
      { time: base + 60_000, open: 11, high: 15, low: 10, close: 14 },
      { time: base + 120_000, open: 14, high: 14, low: 8, close: 9 },
      { time: base + 180_000, open: 9, high: 10, low: 9, close: 10 },
    ]
    const built = buildFromMinutes(minutes, 3)
    expect(built).toHaveLength(2)
    expect(built[0]).toMatchObject({ open: 10, high: 15, low: 8, close: 9, count: 3, complete: true })
    expect(built[1]).toMatchObject({ count: 1, complete: false })
  })
})
