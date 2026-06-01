-- P1: move polling off the dashboard request path.
--
-- The dashboard is now read-only. A pg_cron job hits the bearer-gated
-- /api/cron/poll endpoint every 5 minutes via pg_net; that endpoint polls the
-- pull systems, writes their heartbeats, and prunes pulse_heartbeats to the
-- retention window (keeping each system's latest row).
--
-- SECRET HANDLING (public repo): the bearer token is NOT in this file. It lives
-- in Supabase Vault under the name 'pulse_cron_secret' and equals the Vercel
-- env var PULSE_POLL_SECRET that the /api/cron/poll route validates against.
-- Create it once, out of band:
--   select vault.create_secret('<PULSE_POLL_SECRET value>', 'pulse_cron_secret');

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Idempotent (re)schedule. cron.schedule upserts by job name.
-- The /api/cron/poll route is a GET handler (matches the briefing cron and how
-- Vercel cron itself invokes routes), so use net.http_get, not http_post.
select cron.schedule(
  'pulse-poll',
  '*/5 * * * *',
  $$
  select net.http_get(
    url := 'https://pulse-one-taupe.vercel.app/api/cron/poll',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'pulse_cron_secret')
    ),
    timeout_milliseconds := 10000
  );
  $$
);
