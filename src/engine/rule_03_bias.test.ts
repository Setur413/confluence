import { describe, expect, it } from 'vitest'
import { rule_03_bias } from './rule_03_bias'

describe('R3 bias', () => {
  it('follows the trend when 1H and 4H agree', () => {
    expect(rule_03_bias('bullish', 'bullish')).toBe('bullish')
    expect(rule_03_bias('bearish', 'bearish')).toBe('bearish')
  })
  it('waits when 1H and 4H disagree', () => {
    expect(rule_03_bias('bullish', 'bearish')).toBe('wait')
    expect(rule_03_bias('bearish', 'bullish')).toBe('wait')
  })
  it('waits when either timeframe has no trend yet', () => {
    expect(rule_03_bias(null, 'bullish')).toBe('wait')
    expect(rule_03_bias('bearish', null)).toBe('wait')
    expect(rule_03_bias(null, null)).toBe('wait')
  })
})
