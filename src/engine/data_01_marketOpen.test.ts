import { describe, expect, it } from 'vitest'
import { filterClosedMarket, isMarketOpen } from './data_01_marketOpen'

const utc = (iso: string) => new Date(iso).getTime()

describe('D1 market open filter (winter, New York = UTC-5)', () => {
  it('is open on a normal Friday afternoon', () => {
    expect(isMarketOpen(utc('2026-12-04T21:00:00Z'), 'gold')).toBe(true) // 16:00 NY
  })
  it('closes on Friday at 17:00 New York (22:00 UTC)', () => {
    expect(isMarketOpen(utc('2026-12-04T21:59:00Z'), 'gold')).toBe(true)
    expect(isMarketOpen(utc('2026-12-04T22:00:00Z'), 'gold')).toBe(false)
  })
  it('is closed all of Saturday', () => {
    expect(isMarketOpen(utc('2026-12-05T12:00:00Z'), 'gold')).toBe(false)
    expect(isMarketOpen(utc('2026-12-05T23:59:00Z'), 'forex')).toBe(false)
  })
  it('reopens on Sunday: gold at 18:00 New York, forex at 17:00', () => {
    expect(isMarketOpen(utc('2026-12-06T22:00:00Z'), 'gold')).toBe(false) // 17:00 NY
    expect(isMarketOpen(utc('2026-12-06T23:00:00Z'), 'gold')).toBe(true) // 18:00 NY
    expect(isMarketOpen(utc('2026-12-06T22:00:00Z'), 'forex')).toBe(true) // 17:00 NY
  })
})

describe('D1 market open filter (summer, New York = UTC-4)', () => {
  it('closes on Friday at 17:00 New York (21:00 UTC)', () => {
    expect(isMarketOpen(utc('2026-07-17T20:59:00Z'), 'gold')).toBe(true)
    expect(isMarketOpen(utc('2026-07-17T21:00:00Z'), 'gold')).toBe(false)
  })
  it('reopens gold on Sunday at 18:00 New York (22:00 UTC)', () => {
    expect(isMarketOpen(utc('2026-07-19T21:00:00Z'), 'gold')).toBe(false)
    expect(isMarketOpen(utc('2026-07-19T22:00:00Z'), 'gold')).toBe(true)
  })
})

describe('filterClosedMarket', () => {
  it('drops the closing hour and the weekend candles seen in the real data', () => {
    // Real 1H candle open times (UTC) from the 4 to 6 Dec 2026 data.
    const times = [
      '2026-12-04T20:00:00Z', // 11:00 pm EAT Friday: real
      '2026-12-04T21:00:00Z', // 12:00 am EAT Saturday: real
      '2026-12-04T22:00:00Z', // 1:00 am EAT Saturday: closing hour, dropped
      '2026-12-04T23:00:00Z', // 2:00 am EAT Saturday: fake flat candle
      '2026-12-05T12:00:00Z', // Saturday midday: fake
    ].map((t) => ({ time: utc(t) }))
    const kept = filterClosedMarket(times, 'gold')
    expect(kept.map((c) => new Date(c.time).toISOString())).toEqual([
      '2026-12-04T20:00:00.000Z',
      '2026-12-04T21:00:00.000Z',
    ])
  })
})
