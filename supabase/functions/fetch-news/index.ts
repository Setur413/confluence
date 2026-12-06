// Phase 1B: fetch this week's economic calendar and save it to news_events.
// Source: the public Forex Factory weekly JSON feed. It is unofficial, so it can change or stop.
// If it fails, the app must treat the day as "news data unavailable" (rule R11), never as "no news".
import { createClient } from 'npm:@supabase/supabase-js@2'

const FEED_URL = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json'
// The feed rate-limits aggressively, so never call it more often than this.
const MIN_MINUTES_BETWEEN_CALLS = 15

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

type FeedEvent = {
  title?: string
  country?: string
  date?: string
  impact?: string
  forecast?: string
  previous?: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Protect the feed: reuse saved data if it was fetched recently.
    const { data: newest } = await supabase
      .from('news_events')
      .select('fetched_at')
      .order('fetched_at', { ascending: false })
      .limit(1)

    if (newest && newest.length > 0) {
      const ageMinutes = (Date.now() - new Date(newest[0].fetched_at).getTime()) / 60000
      if (ageMinutes < MIN_MINUTES_BETWEEN_CALLS) {
        return json({
          cached: true,
          message: `Used saved news: fetched ${Math.round(ageMinutes)} minutes ago (minimum gap is ${MIN_MINUTES_BETWEEN_CALLS}).`,
        })
      }
    }

    const response = await fetch(FEED_URL, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Confluence/1.0)', Accept: 'application/json' },
    })
    if (response.status === 429) {
      return json({ error: 'The news feed is rate-limiting us. Try again in a few minutes.' }, 502)
    }
    if (!response.ok) {
      return json({ error: `News feed answered with status ${response.status}.` }, 502)
    }

    const payload = await response.json().catch(() => null)
    if (!Array.isArray(payload)) {
      return json({ error: 'News feed returned an unexpected format.' }, 502)
    }

    const fetchedAt = new Date().toISOString()
    // A Map removes duplicates (same currency, time and title), which would break the upsert.
    const rows = new Map<string, Record<string, unknown>>()
    for (const e of payload as FeedEvent[]) {
      if (!e.title || !e.country || !e.date || !e.impact) continue
      const when = new Date(e.date) // the feed gives an ISO time with its offset, e.g. -05:00
      if (Number.isNaN(when.getTime())) continue
      const eventTime = when.toISOString()
      rows.set(`${e.country}|${eventTime}|${e.title}`, {
        currency: e.country,
        event_time: eventTime,
        title: e.title,
        impact: e.impact,
        forecast: e.forecast || null,
        previous: e.previous || null,
        raw_date: e.date,
        fetched_at: fetchedAt,
      })
    }

    if (rows.size === 0) {
      return json({ error: 'The news feed had no usable events.' }, 502)
    }

    const list = [...rows.values()]
    const { error } = await supabase.from('news_events').upsert(list, { onConflict: 'currency,event_time,title' })
    if (error) return json({ error: `Could not save news: ${error.message}` }, 500)

    const highImpact = list.filter((r) => r.impact === 'High').length
    return json({ cached: false, count: list.length, highImpact, fetchedAt })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unknown error' }, 500)
  }
})
