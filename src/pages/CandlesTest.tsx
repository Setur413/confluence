import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatEat, minutesBetween } from '../lib/time'
import './CandlesTest.css'

const SYMBOLS = ['XAU/USD', 'EUR/USD', 'SPX', 'SPY']
const INTERVALS = ['1min', '5min', '15min', '1h', '4h']

type Candle = { ts: string; open: number; high: number; low: number; close: number }

type FetchResult = {
  cached?: boolean
  message?: string
  count?: number
  latestCandleTime?: string
  durationMs?: number
  error?: string
}

export default function CandlesTest() {
  const [symbol, setSymbol] = useState('XAU/USD')
  const [interval, setInterval] = useState('5min')
  const [candles, setCandles] = useState<Candle[]>([])
  const [loadedAtMs, setLoadedAtMs] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Read the last 100 saved candles for the chosen symbol and timeframe.
  useEffect(() => {
    let cancelled = false
    supabase
      .from('candles')
      .select('ts, open, high, low, close')
      .eq('symbol', symbol)
      .eq('timeframe', interval)
      .order('ts', { ascending: false })
      .limit(100)
      .then(({ data, error: readError }) => {
        if (cancelled) return
        if (readError) {
          setError(`Could not read candles: ${readError.message}`)
          return
        }
        setError('')
        setCandles(
          (data ?? []).map((r) => ({
            ts: r.ts as string,
            open: Number(r.open),
            high: Number(r.high),
            low: Number(r.low),
            close: Number(r.close),
          })),
        )
        setLoadedAtMs(Date.now())
      })
    return () => {
      cancelled = true
    }
  }, [symbol, interval, reloadKey])

  async function fetchNow() {
    setBusy(true)
    setError('')
    setStatus('Fetching from Twelve Data...')
    const { data, error: invokeError } = await supabase.functions.invoke<FetchResult>('fetch-candles', {
      body: { symbol, interval, outputsize: 100 },
    })
    setBusy(false)

    if (invokeError) {
      setStatus('')
      setError(`Fetch failed: ${invokeError.message}`)
      return
    }
    if (data?.error) {
      setStatus('')
      setError(`Fetch failed: ${data.error}`)
      return
    }
    if (data?.cached) {
      setStatus(data.message ?? 'Used saved data.')
    } else {
      setStatus(`Saved ${data?.count} candles. Twelve Data answered in ${data?.durationMs} ms.`)
    }
    setReloadKey((k) => k + 1)
  }

  const newest = candles[0]

  return (
    <div className="page">
      <h1>Candles test</h1>
      <p className="hint">All times are Kenyan time (EAT). Each time is when the candle opened.</p>

      <div className="controls">
        <label>
          Symbol{' '}
          <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
            {SYMBOLS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Timeframe{' '}
          <select value={interval} onChange={(e) => setInterval(e.target.value)}>
            {INTERVALS.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <button onClick={fetchNow} disabled={busy}>
          {busy ? 'Fetching...' : 'Fetch now'}
        </button>
      </div>

      {status && <p className="status">{status}</p>}
      {error && <p className="status error">{error}</p>}

      {newest && loadedAtMs !== null && (
        <p className="status">
          Showing {candles.length} candles. The newest opened at {formatEat(newest.ts)}, which is{' '}
          {minutesBetween(newest.ts, loadedAtMs)} minutes ago.
        </p>
      )}
      <p className="hint">
        While the market is open, the newest candle should be less than one timeframe old, and it may
        still be forming. If the market is closed (weekends), it will show the last candle of Friday.
      </p>

      <div className="table-wrap">
        <table className="candles">
          <thead>
            <tr>
              <th>Time (EAT)</th>
              <th>Open</th>
              <th>High</th>
              <th>Low</th>
              <th>Close</th>
            </tr>
          </thead>
          <tbody>
            {candles.map((c) => (
              <tr key={c.ts}>
                <td>{formatEat(c.ts)}</td>
                <td>{c.open}</td>
                <td>{c.high}</td>
                <td>{c.low}</td>
                <td>{c.close}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
