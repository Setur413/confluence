// A candle used by the engine. `time` is the candle's OPEN time in milliseconds since 1970 (UTC).
export type Candle = {
  time: number
  open: number
  high: number
  low: number
  close: number
}

// A candle built by joining smaller candles.
// complete = false only for the newest candle, which is still forming.
export type BuiltCandle = Candle & {
  complete: boolean
  count: number // how many source candles were joined
}

export const MINUTE_MS = 60_000
export const HOUR_MS = 3_600_000
