import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { eatDateKey, formatCountdown, formatEatDay } from '../lib/time'
import './CandlesTest.css'

const CURRENCIES = ['USD', 'EUR', 'All']
const IMPACTS = ['High', 'Medium and High', 'All']

type NewsEvent = {
  currency: string
  event_time: string
  title: string
  impact: string
  forecast: string | null
  previous: string | null
  raw_date: string
}

type FetchResult = {
  cached?: boolean
  message?: string
  count?: number
  highImpact?: number
  error?: string
}

function EventTable({ events }: { events: NewsEvent[] }) {
  if (events.length === 0) return <p className="hint">No events match these filters.</p>
  return (
    <div className="table-wrap">
      <table className="candles">
        <thead>
          <tr>
            <th>Time (EAT)</th>
            <th>Currency</th>
            <th>Impact</th>
            <th>Event</th>
            <th>Forecast</th>
            <th>Previous</th>
            <th>Source time</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => (
            <tr key={`${e.currency}|${e.event_time}|${e.title}`}>
              <td>{formatEatDay(e.event_time)}</td>
              <td>{e.currency}</td>
              <td>{e.impact}</td>
              <td>{e.title}</td>
              <td>{e.forecast ?? ''}</td>
              <td>{e.previous ?? ''}</td>
              <td>{e.raw_date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function NewsTest() {
  const [currency, setCurrency] = useState('USD')
  const [impact, setImpact] = useState('High')
  const [events, setEvents] = useState<NewsEvent[]>([])
  const [loadedAtMs, setLoadedAtMs] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Read every saved event, oldest first. Filtering happens below, in the browser.
  useEffect(() => {
    let cancelled = false
    supabase
      .from('news_events')
      .select('currency, event_time, title, impact, forecast, previous, raw_date')
      .order('event_time', { ascending: true })
      .limit(500)
      .then(({ data, error: readError }) => {
        if (cancelled) return
        if (readError) {
          setError(`Could not read news: ${readError.message}`)
          return
        }
        setError('')
        setEvents((data ?? []) as NewsEvent[])
        setLoadedAtMs(Date.now())
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  async function fetchNow() {
    setBusy(true)
    setError('')
    setStatus('Fetching the news calendar...')
    const { data, error: invokeError } = await supabase.functions.invoke<FetchResult>('fetch-news', {
      body: {},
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
      setStatus(data.message ?? 'Used saved news.')
    } else {
      setStatus(`Saved ${data?.count} events (${data?.highImpact} high impact).`)
    }
    setReloadKey((k) => k + 1)
  }

  const byCurrency = useMemo(
    () => events.filter((e) => currency === 'All' || e.currency === currency),
    [events, currency],
  )

  const filtered = useMemo(
    () =>
      byCurrency.filter((e) => {
        if (impact === 'High') return e.impact === 'High'
        if (impact === 'Medium and High') return e.impact === 'High' || e.impact === 'Medium'
        return true
      }),
    [byCurrency, impact],
  )

  const todayKey = loadedAtMs === null ? null : eatDateKey(loadedAtMs)
  const today = filtered.filter((e) => todayKey !== null && eatDateKey(e.event_time) === todayKey)
  const later = filtered.filter((e) => todayKey !== null && eatDateKey(e.event_time) > todayKey)
  const earlier = filtered.filter((e) => todayKey !== null && eatDateKey(e.event_time) < todayKey)

  const nextHigh =
    loadedAtMs === null
      ? undefined
      : byCurrency.find((e) => e.impact === 'High' && new Date(e.event_time).getTime() > loadedAtMs)
  const nextHighMinutes =
    nextHigh && loadedAtMs !== null
      ? Math.round((new Date(nextHigh.event_time).getTime() - loadedAtMs) / 60000)
      : null

  return (
    <div className="page">
      <h1>News test</h1>
      <p className="hint">
        All times are Kenyan time (EAT). "Source time" is the raw time the feed gave, so you can check
        the conversion.
      </p>

      <div className="controls">
        <label>
          Currency{' '}
          <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Impact{' '}
          <select value={impact} onChange={(e) => setImpact(e.target.value)}>
            {IMPACTS.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        </label>
        <button onClick={fetchNow} disabled={busy}>
          {busy ? 'Fetching...' : 'Fetch news now'}
        </button>
      </div>

      {status && <p className="status">{status}</p>}
      {error && <p className="status error">{error}</p>}

      {events.length === 0 && !error && (
        <p className="hint">No news saved yet. Press "Fetch news now".</p>
      )}

      {nextHigh && nextHighMinutes !== null && (
        <p className="status">
          Next high-impact {nextHigh.currency} event: {nextHigh.title} at {formatEatDay(nextHigh.event_time)},
          in {formatCountdown(nextHighMinutes)}.
        </p>
      )}

      <h2>Today</h2>
      <EventTable events={today} />

      <h2>Rest of the week</h2>
      <EventTable events={later} />

      <h2>Earlier this week</h2>
      <EventTable events={earlier} />
    </div>
  )
}
