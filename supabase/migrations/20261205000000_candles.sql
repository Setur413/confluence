-- Phase 1A: store price candles.
-- ts is the candle's OPEN time in UTC. Times are shown in Kenyan time (EAT) only in the app.
create table public.candles (
  symbol     text        not null,
  timeframe  text        not null,
  ts         timestamptz not null,
  open       numeric     not null,
  high       numeric     not null,
  low        numeric     not null,
  close      numeric     not null,
  volume     numeric,
  fetched_at timestamptz not null default now(),
  primary key (symbol, timeframe, ts)
);

-- Anyone can read prices. Nothing can write from the browser:
-- only the Edge Function, using the service role, inserts candles.
alter table public.candles enable row level security;

create policy "candles are readable by anyone"
  on public.candles
  for select
  using (true);
