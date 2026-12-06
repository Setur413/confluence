import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatEatDay } from '../lib/time'
import { filterClosedMarket, type Market } from '../engine/data_01_marketOpen'
import { buildFromHoursNyAnchor } from '../engine/data_02_candleBuilder'
import { analyzeStructure } from '../engine/rule_02_structure'
import { rule_03_bias } from '../engine/rule_03_bias'
import { HOUR_MS, MINUTE_MS, type Candle } from '../engine/types'
import './CandlesTest.css'

const SYMBOLS: { symbol: string; market: Market }[] = [
  { symbol: 'XAU/USD', market: 'gold' },
  { symbol: 'EUR/USD', market: 'forex' },
]
const TIMEFRAMES = [
  { id: '15min', label: '15 minutes' },
  { id: '1h', label: '1 hour' },
  { id: '4h', label: '4 hours (built, start 17:00 New York)' },
]

type FetchResult = { cached?: boolean; message?: string; count?: number; error?: string }

async function loadCandles(symbol: string, timeframe: string): Promise<Candle[]> {
  const { data, error } = await supabase
    .from('candles')
    .select('ts, open, high, low, close')
    .eq('symbol', symbol)
    .eq('timeframe', timeframe)
    .order('ts', { ascending: true })
    .limit(500)
  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => ({
    time: new Date(r.ts as string).getTime(),
    open: Number(r.open),
    high: Number(r.high),
    low: Number(r.low),
    close: Number(r.close),
  }))
}

export default function StructureTest() {
  const [symbol, setSymbol] = useState('XAU/USD')
  const [timeframe, setTimeframe] = useState('1h')
  const [candles1h, setCandles1h] = useState<Candle[]>([])
  const [candles15, setCandles15] = useState<Candle[]>([])
  const [loadedAtMs, setLoadedAtMs] = useState(0)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const market = SYMBOLS.find((s) => s.symbol === symbol)?.market ?? 'gold'

  useEffect(() => {
    let cancelled = false
    Promise.all([loadCandles(symbol, '1h'), loadCandles(symbol, '15min')])
      .then(([h1, m15]) => {
        if (cancelled) return
        setError('')
        setCandles1h(h1)
        setCandles15(m15)
        setLoadedAtMs(Date.now())
      })
      .catch((e: Error) => {
        if (!cancelled) setError(`Could not read candles: ${e.message}`)
      })
    return () => {
      cancelled = true
    }
  }, [symbol, reloadKey])

  async function fetchNow() {
    setBusy(true)
    setError('')
    const base = timeframe === '15min' ? '15min' : '1h'
    setStatus(`Fetching ${base} candles...`)
    const { data, error: invokeError } = await supabase.functions.invoke<FetchResult>('fetch-candles', {
      body: { symbol, interval: base, outputsize: 200 },
    })
    setBusy(false)
    if (invokeError || data?.error) {
      setStatus('')
      setError(`Fetch failed: ${invokeError?.message ?? data?.error}`)
      return
    }
    setStatus(data?.cached ? (data.message ?? 'Used saved data.') : `Saved ${data?.count} candles.`)
    setReloadKey((k) => k + 1)
  }

  const analysis = useMemo(() => {
    // Remove closed-market candles, and the newest candle if it is still forming.
    const clean = (candles: Candle[], periodMs: number) =>
      filterClosedMarket(candles, market).filter((c) => c.time + periodMs <= loadedAtMs)

    const oneHour = clean(candles1h, HOUR_MS)
    const fourHour = buildFromHoursNyAnchor(filterClosedMarket(candles1h, market), 4).filter((c) => c.complete)
    const fifteen = clean(candles15, 15 * MINUTE_MS)

    const chosen = timeframe === '15min' ? fifteen : timeframe === '4h' ? fourHour : oneHour
    return {
      chosen: analyzeStructure(chosen),
      count: chosen.length,
      trend1h: analyzeStructure(oneHour).trend,
      trend4h: analyzeStructure(fourHour).trend,
    }
  }, [candles1h, candles15, timeframe, market, loadedAtMs])

  const bias = rule_03_bias(analysis.trend1h, analysis.trend4h)
  const label = (t: string | null) => (t === null ? 'none yet' : t)
  const events = [...analysis.chosen.events].reverse().slice(0, 40)

  return (
    <div className="page">
      <h1>Structure test</h1>
      <p className="hint">
        Swings need 3 candles on each side. A break counts only when a candle body closes beyond the last
        swing. Times are Kenyan time (EAT) and show when the breaking candle opened.
      </p>

      <div className="controls">
        <label>
          Symbol{' '}
          <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
            {SYMBOLS.map((s) => (
              <option key={s.symbol}>{s.symbol}</option>
            ))}
          </select>
        </label>
        <label>
          Timeframe{' '}
          <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
            {TIMEFRAMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <button onClick={fetchNow} disabled={busy}>
          {busy ? 'Fetching...' : 'Fetch candles now'}
        </button>
      </div>

      {status && <p className="status">{status}</p>}
      {error && <p className="status error">{error}</p>}

      <p className="status">
        Bias (R3): <strong>{bias.toUpperCase()}</strong>. The 1H trend is {label(analysis.trend1h)}, and the 4H
        trend is {label(analysis.trend4h)}.
      </p>
      <p className="status">
        On this timeframe: {analysis.count} candles, {analysis.chosen.swings.length} swings, {analysis.chosen.events.length}{' '}
        breaks. The trend is {label(analysis.chosen.trend)}.
      </p>

      <div className="table-wrap">
        <table className="candles">
          <thead>
            <tr>
              <th>Breaking candle opens (EAT)</th>
              <th>Type</th>
              <th>Direction</th>
              <th>Level broken</th>
              <th>Swing formed (EAT)</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.index}>
                <td>{formatEatDay(new Date(e.time).toISOString())}</td>
                <td>{e.type}</td>
                <td>{e.direction}</td>
                <td>{e.level}</td>
                <td>{formatEatDay(new Date(e.swingTime).toISOString())}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {events.length === 0 && <p className="hint">No breaks found. Fetch more candles, or pick another timeframe.</p>}
    </div>
  )
}
