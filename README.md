# Pulse

> **⚠️ ARCHIVED — superseded by the ST-1 watchdog, 2026-06.**
> Monitoring moved to an off-substrate watchdog (healthchecks.io) with a
> severity-routed alert channel + daily dead-man beat. Pulse ran its own
> monitor inside the blast radius it watched (OB-25); that anti-pattern is
> retired. This repo is kept read-only for portfolio reference and runs nothing.

Personal mission control. One dashboard for every system I run (bots, sites,
pipelines), plus a daily plain-language briefing pushed to Telegram.

Pulse is **observe-only**. It never sits in the critical path of any monitored
system: every system runs fine whether Pulse is up or down.

## How it works

- A **registry** (`pulse_systems`) lists every system.
- Systems report a **heartbeat** in one of two modes — **push** (POST to
  `/api/heartbeat`) or **pull** (Pulse fetches their `/api/health`). See
  [docs/heartbeat-contract.md](docs/heartbeat-contract.md).
- The **dashboard** (`/`) shows a live card per system: status, version, age,
  key metrics. Pull systems are polled live on load.
- A **daily cron** builds a briefing (Claude) from the latest state and posts it
  to Telegram. The briefing always sends, so its absence is itself the alert
  that Pulse is down (dead-man's switch).

## Stack

Next.js (App Router) + Supabase Postgres + Anthropic SDK + Vitest. Deploys on
Vercel Hobby + Supabase Free.

## Local dev

```bash
cp .env.example .env.local   # fill in values
npm install
npm run test                 # logic unit tests
npm run dev                  # http://localhost:3000
```

Leave `PULSE_DASHBOARD_USER` / `PULSE_DASHBOARD_PASS` unset locally to skip the
auth gate.

## Database

Apply `supabase/migrations/0001_pulse_init.sql` to the Supabase project
(`personal-os-reminders`, `pulse_`-prefixed tables). All DB access is server-side
via the service-role key.

## Adding a system

See [docs/heartbeat-contract.md](docs/heartbeat-contract.md): one registry row +
one pasted snippet. No code change.

## Roadmap

v1 (this): status board + daily briefing. v2: API usage/cost via self-reported
metrics, free-tier quota warnings, untracked-project detector. v3: vault/portfolio
representation-drift detector, security aggregator. Full plan lives in the vault
at `docs/superpowers/plans/2026-06-01-pulse-mission-control.md`.
