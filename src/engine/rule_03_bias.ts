// Rule R3: bias. Trade only in the direction that the 1H and 4H structure agree on.
import type { Trend } from './rule_02_structure'

export type Bias = 'bullish' | 'bearish' | 'wait'

// If the 1H and 4H trends disagree, or either has no trend yet, the answer is wait.
export function rule_03_bias(trend1h: Trend, trend4h: Trend): Bias {
  if (trend1h !== null && trend1h === trend4h) return trend1h
  return 'wait'
}
