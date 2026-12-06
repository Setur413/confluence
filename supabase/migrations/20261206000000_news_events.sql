-- Phase 1B: store economic calendar events (news).
-- event_time is the exact moment of the release in UTC. Times are shown in Kenyan time (EAT) in the app.
create table public.news_events (
  currency   text        not null,
  event_time timestamptz not null,
  title      text        not null,
  impact     text        not null,
  forecast   text,
  previous   text,
  raw_date   text        not null,
  fetched_at timestamptz not null default now(),
  primary key (currency, event_time, title)
);

create index news_events_event_time_idx on public.news_events (event_time);

-- Anyone can read. Nothing can write from the browser:
-- only the Edge Function, using the service role, inserts events.
alter table public.news_events enable row level security;

create policy "news events are readable by anyone"
  on public.news_events
  for select
  using (true);
