-- Registry of monitored systems
create table if not exists pulse_systems (
  id text primary key,
  name text not null,
  mode text not null check (mode in ('push', 'pull')),
  health_url text,
  stale_after_seconds int not null default 900,
  created_at timestamptz not null default now()
);

-- Append-only heartbeat log
create table if not exists pulse_heartbeats (
  id bigint generated always as identity primary key,
  system_id text not null references pulse_systems(id) on delete cascade,
  status text not null check (status in ('up', 'error')),
  version text,
  metrics jsonb not null default '{}'::jsonb,
  reported_at timestamptz not null default now()
);

create index if not exists idx_heartbeats_system_time
  on pulse_heartbeats (system_id, reported_at desc);

-- Latest heartbeat per system
create or replace view pulse_latest as
select distinct on (system_id) *
from pulse_heartbeats
order by system_id, reported_at desc;
