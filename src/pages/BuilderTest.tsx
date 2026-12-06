import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatEatDay } from '../lib/time'
import { filterClosedMarket, type Market } from '../engine/data_01_marketOpen'
import { buildFromHoursNyAnchor, buildFromHoursUtc } from '../engine/data_02_candleBuilder'
import type { Candle } from '../engine/types'
import './CandlesTest.css'

const SYMBOLS: { symbol: string; market: Market }[] = [
  { symbol: 'XAU/USD', market: 'gold' },
  { symbol: 'EUR/USD', market: 'forex' },
]

const KINDS = [
  { id: 'ny4', label: '4H, start 17:00 New York (our plan)' },
  { id: 'utc4', label: '4H, start UTC midnight (the feed)' },
  { id: 'nyd', label: 'Daily, start 17:00 New York' },
]

type FetchResult = { cached?: boolean; message?: string; count?: number; error?: string }

export default function BuilderTest() {
  const [symbol, setSymbol] = useState('XAU/USD')
  const [kind, setKind] = useState('ny4')
  const [removeClosed, setRemoveClosed] = useState(true)
  const [source, setSource] = useState<Candle[]>([])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const market = SYMBOLS.find((s) => s.symbol === symbol)?.market ?? 'gold'

  // Read the saved 1-hour candles, oldest first.
  useEffect(() => {
    let cancelled = false
    supabase
      .from('candles')
      .select('ts, open, high, low, close')
      .eq('symbol', symbol)
      .eq('timeframe', '1h')
      .order('ts', { ascending: true })
      .limit(500)
      .then(({ data, error: readError }) => {
        if (cancelled) return
        if (readError) {
          setError(`Could not read candles: ${readError.message}`)
          return
        }
        setError('')
        setSource(
          (data ?? []).map((r) => ({
            time: new Date(r.ts as string).getTime(),
            open: Number(r.open),
            high: Number(r.high),
            low: Number(r.low),
            close: Number(r.close),
          })),
        )
      })
    return () => {
      cancelled = true
    }
  }, [symbol, reloadKey])

  async function fetchNow() {
    setBusy(true)
    setError('')
    setStatus('Fetching 1-hour candles...')
    const { data, error: invokeError } = await supabase.functions.invoke<FetchResult>('fetch-candles', {
      body: { symbol, interval: '1h', outputsize: 200 },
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

  const built = useMemo(() => {
    const input = removeClosed ? filterClosedMarket(source, market) : source
    if (kind === 'ny4') return buildFromHoursNyAnchor(input, 4)
    if (kind === 'utc4') return buildFromHoursUtc(input, 4)
    return buildFromHoursNyAnchor(input, 24)
  }, [source, kind, removeClosed, market])

  const rows = [...built].reverse().slice(0, 40)

  return (
    <div className="page">
      <h1>Candle builder test</h1>
      <p className="hint">
        Candles are built here from saved 1-hour candles. Times are Kenyan time (EAT). Compare the open
        times and prices with your TradingView chart on 4H, set to Nairobi time.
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
          Candle{' '}
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={removeClosed} onChange={(e) => setRemoveClosed(e.target.checked)} />{' '}
          Remove market-closed candles
        </label>
        <button onClick={fetchNow} disabled={busy}>
          {busy ? 'Fetching...' : 'Fetch 1H candles now'}
        </button>
      </div>

      {status && <p className="status">{status}</p>}
      {error && <p className="status error">{error}</p>}
      <p className="status">
        {source.length} saved 1-hour candles, {built.length} built candles. The newest may still be forming.
      </p>

      <div className="table-wrap">
        <table className="candles">
          <thead>
            <tr>
              <th>Opens (EAT)</th>
              <th>Open</th>
              <th>High</th>
              <th>Low</th>
              <th>Close</th>
              <th>Hours joined</th>
              <th>Complete</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.time}>
                <td>{formatEatDay(new Date(c.time).toISOString())}</td>
                <td>{c.open}</td>
                <td>{c.high}</td>
                <td>{c.low}</td>
                <td>{c.close}</td>
                <td>{c.count}</td>
                <td>{c.complete ? 'yes' : 'no'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
