-- P2 "Sentinel": persist per-system alerting state so the poll cron can detect
-- up<->down transitions and alert exactly once per transition (with hysteresis).
--
-- One row per system. The /api/cron/poll route reads this, runs the transition
-- decision (lib/sentinel.ts), sends a Telegram alert per confirmed transition,
-- and upserts the new state. No new cron schedule: the sentinel rides the
-- existing pulse-poll job (every 5 min) added in 0002.

create table if not exists pulse_alert_state (
  system_id text primary key references pulse_systems(id) on delete cascade,
  alert_state text not null default 'ok'      check (alert_state in ('ok', 'down')),
  last_health text not null default 'neutral' check (last_health in ('healthy', 'unhealthy', 'neutral')),
  streak int not null default 0,
  updated_at timestamptz not null default now()
);
