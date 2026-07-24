-- Anonymous usage analytics + error telemetry for Nebenkosten Ninja.
--
-- Privacy contract (see PRODUCT.md, design.md): the statement never leaves the
-- browser. These tables therefore store NO statement content, amounts, names or
-- addresses. Only anonymous funnel counters keyed by a random per-visit id, plus
-- error metadata (type / message / location) that carries no user content.
--
-- Access model: rows are written ONLY by the server via the service_role key,
-- which bypasses RLS. RLS is enabled with NO policies, so the anon and
-- authenticated roles can neither read nor write. There is no public read.

create table if not exists public.events (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event      text        not null,
  visit_id   text,
  meta       jsonb       not null default '{}'::jsonb
);

create index if not exists events_created_at_idx on public.events (created_at desc);
create index if not exists events_event_idx      on public.events (event);

alter table public.events enable row level security;
-- No policies on purpose: anon / authenticated get zero access. service_role
-- bypasses RLS, so the server can still insert.

create table if not exists public.errors (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind       text        not null,
  message    text,
  location   text,
  visit_id   text,
  meta       jsonb       not null default '{}'::jsonb
);

create index if not exists errors_created_at_idx on public.errors (created_at desc);

alter table public.errors enable row level security;

-- The server writes with the service_role key. Grant it explicitly so writes do
-- not depend on default-privilege quirks. Do NOT grant anon / authenticated.
grant insert, select on public.events to service_role;
grant insert, select on public.errors to service_role;

-- Supabase auto-grants anon / authenticated default privileges on new public
-- tables, which would expose this sink through the public Data API. RLS with no
-- policy would still block every row, but that is a single layer. Revoke those
-- grants so the tables are private, server-only sinks: defense-in-depth on top of
-- RLS. service_role keeps its explicit grants above and bypasses RLS, so the
-- write path is unaffected.
revoke all on public.events from anon, authenticated;
revoke all on public.errors from anon, authenticated;
