-- Atomic per-IP rate limiting for the unauthenticated, cost-relevant endpoints
-- (free AI paths, Stripe checkout/verify, telemetry). Mirrors the analytics
-- sink's access model (0001_analytics_telemetry.sql): server-only writes via
-- the service_role key, RLS enabled with NO policies, explicit grants, and
-- default anon/authenticated grants revoked.
--
-- The counter MUST be atomic under concurrency — a separate SELECT then
-- UPDATE from the application would race (two concurrent requests could both
-- read count=14, both write count=15, and the 16th request would never see
-- the limit). All counting therefore happens inside bump_rate_limit() via a
-- single INSERT ... ON CONFLICT ... DO UPDATE ... RETURNING statement, which
-- Postgres serializes at the row level, so the read-and-increment is one
-- indivisible operation.

create table if not exists public.rate_limits (
  bucket       text        not null,
  identifier   text        not null,
  window_start timestamptz not null,
  count        integer     not null default 0,
  updated_at   timestamptz not null default now(),
  primary key (bucket, identifier, window_start)
);

-- Supports a future cleanup job (e.g. a pg_cron delete of rows older than a
-- couple of windows); not scheduled here, out of scope for this migration.
create index if not exists rate_limits_window_start_idx on public.rate_limits (window_start);

alter table public.rate_limits enable row level security;
-- No policies on purpose: anon / authenticated get zero access. service_role
-- bypasses RLS, so the server-side bump below still works.

grant select, insert, update on public.rate_limits to service_role;

-- Supabase auto-grants anon / authenticated default privileges on new public
-- tables, which would expose this table through the public Data API. Revoke
-- those grants so it stays a private, server-only sink (defense-in-depth on
-- top of RLS, same reasoning as 0001_analytics_telemetry.sql).
revoke all on public.rate_limits from anon, authenticated;

-- Atomically increments the counter for one (bucket, identifier) in the
-- current fixed window and returns the new count in a single round trip.
-- Windows are aligned to epoch boundaries (e.g. an 86400s window always starts
-- at 00:00 UTC, a 3600s window always starts on the hour), so callers never
-- need to track or pass a window id themselves — just the window length.
create or replace function public.bump_rate_limit(
  p_bucket text,
  p_identifier text,
  p_window_seconds integer
)
returns integer
language plpgsql
set search_path = public
as $$
declare
  v_window_start timestamptz;
  v_count integer;
begin
  v_window_start := to_timestamp(floor(extract(epoch from clock_timestamp()) / p_window_seconds) * p_window_seconds);

  insert into public.rate_limits as rl (bucket, identifier, window_start, count, updated_at)
  values (p_bucket, p_identifier, v_window_start, 1, now())
  on conflict (bucket, identifier, window_start)
  do update set count = rl.count + 1, updated_at = now()
  returning rl.count into v_count;

  return v_count;
end;
$$;

-- PostgREST exposes this as POST /rest/v1/rpc/bump_rate_limit. Only the
-- server (service_role, via rateLimit.ts) may call it.
revoke all on function public.bump_rate_limit(text, text, integer) from public;
grant execute on function public.bump_rate_limit(text, text, integer) to service_role;
