-- v1.5: categorize each registered system.
--   self     = Pulse's own self-channel (drives the CH0 oscilloscope scope)
--   bot      = automated agent / scheduled content bot
--   site     = web application
--   pipeline = data / CI pipeline
-- Additive + idempotent. Default 'site' so a new web system needs no kind set
-- (design invariant #4: add-a-system = 1 registry row, no code change).
alter table pulse_systems
  add column if not exists kind text not null default 'site'
  check (kind in ('self', 'bot', 'site', 'pipeline'));

-- Backfill the existing registry. The 4 web apps keep the default 'site'.
update pulse_systems set kind = 'self'     where id = 'pulse';
update pulse_systems set kind = 'bot'      where id in ('apollo-bot', 'yt-shorts-bot');
update pulse_systems set kind = 'pipeline' where id = 'strata';
