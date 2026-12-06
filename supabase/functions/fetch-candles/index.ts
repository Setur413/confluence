// Phase 1A: fetch candles from Twelve Data and save them to the candles table.
// The Twelve Data key lives only here, as the Supabase secret TWELVEDATA_API_KEY.
import { createClient } from 'npm:@supabase/supabase-js@2'

const ALLOWED_SYMBOLS = ['XAU/USD', 'EUR/USD', 'SPX', 'SPY']
const ALLOWED_INTERVALS = ['1min', '5min', '15min', '1h', '4h']
const MAX_OUTPUTSIZE = 200
// Protects the free plan (800 requests a day): a repeat call within this window
// returns what is already saved instead of calling Twelve Data again.
const MIN_SECONDS_BETWEEN_CALLS = 60

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

type TwelveDataValue = {
  datetime: string
  open: string
  high: string
  low: string
  close: string
  volume?: string
}

// Twelve Data gives "2026-12-04 21:55:00" when asked for timezone=UTC.
function toIsoUtc(datetime: string): string | null {
  const d = new Date(datetime.replace(' ', 'T') + 'Z')
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const body = await req.json().catch(() => ({}))
    const symbol: string = body.symbol ?? 'XAU/USD'
    const interval: string = body.interval ?? '5min'
    const outputsize = Math.min(Number(body.outputsize ?? 100) || 100, MAX_OUTPUTSIZE)

    if (!ALLOWED_SYMBOLS.includes(symbol)) {
      return json({ error: `Symbol not allowed. Use one of: ${ALLOWED_SYMBOLS.join(', ')}` }, 400)
    }
    if (!ALLOWED_INTERVALS.includes(interval)) {
      return json({ error: `Interval not allowed. Use one of: ${ALLOWED_INTERVALS.join(', ')}` }, 400)
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Credit protection: reuse recent data.
    const { data: newest } = await supabase
      .from('candles')
      .select('ts, fetched_at')
      .eq('symbol', symbol)
      .eq('timeframe', interval)
      .order('fetched_at', { ascending: false })
      .limit(1)

    if (newest && newest.length > 0) {
      const ageSeconds = (Date.now() - new Date(newest[0].fetched_at).getTime()) / 1000
      if (ageSeconds < MIN_SECONDS_BETWEEN_CALLS) {
        return json({
          cached: true,
          message: `Used saved data: fetched ${Math.round(ageSeconds)}s ago (minimum gap is ${MIN_SECONDS_BETWEEN_CALLS}s).`,
        })
      }
    }

    const apiKey = Deno.env.get('TWELVEDATA_API_KEY')
    if (!apiKey) {
      return json({ error: 'TWELVEDATA_API_KEY is not set. Run: npx supabase secrets set TWELVEDATA_API_KEY=...' }, 500)
    }

    const url = new URL('https://api.twelvedata.com/time_series')
    url.searchParams.set('symbol', symbol)
    url.searchParams.set('interval', interval)
    url.searchParams.set('outputsize', String(outputsize))
    url.searchParams.set('timezone', 'UTC')
    url.searchParams.set('apikey', apiKey)

    const started = Date.now()
    const response = await fetch(url)
    const payload = await response.json()
    const durationMs = Date.now() - started

    if (payload.status === 'error' || !Array.isArray(payload.values)) {
      return json(
        { error: payload.message ?? 'Unexpected response from Twelve Data', providerCode: payload.code ?? null },
        502,
      )
    }

    const fetchedAt = new Date().toISOString()
    const rows = (payload.values as TwelveDataValue[])
      .map((v) => {
        const ts = toIsoUtc(v.datetime)
        if (!ts) return null
        return {
          symbol,
          timeframe: interval,
          ts,
          open: Number(v.open),
          high: Number(v.high),
          low: Number(v.low),
          close: Number(v.close),
          volume: v.volume !== undefined ? Number(v.volume) : null,
          fetched_at: fetchedAt,
        }
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)

    if (rows.length === 0) {
      return json({ error: 'Twelve Data returned no usable candles.' }, 502)
    }

    const { error } = await supabase.from('candles').upsert(rows, { onConflict: 'symbol,timeframe,ts' })
    if (error) return json({ error: `Could not save candles: ${error.message}` }, 500)

    const latest = rows.reduce((a, b) => (a.ts > b.ts ? a : b))
    return json({ cached: false, count: rows.length, latestCandleTime: latest.ts, fetchedAt, durationMs })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unknown error' }, 500)
  }
})
