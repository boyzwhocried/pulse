# Heartbeat Contract

How any system reports its status to Pulse. The contract is generic: Pulse holds
zero system-specific logic. A system self-describes via a registry row plus one
of two integration modes.

## Design invariant

A heartbeat call must **never** break or block the host system. Always
fire-and-forget with a `.catch(() => {})`. Pulse only observes; nothing depends
on it to function.

## The two modes

| Mode | For | How |
|------|-----|-----|
| `push` | bots, loops, scripts, anything with no public URL (Apollo, OSAgent, YT bot) | the system POSTs a heartbeat from a cron it already runs |
| `pull` | public web services (FinOS, portfolio, greywater) | the system exposes `/api/health`; Pulse fetches it |

## Payload shape

See `lib/heartbeat-schema.ts`. Push payload:

```json
{
  "system_id": "apollo-bot",
  "status": "up",
  "version": "1.0",
  "metrics": { "entries": 3 }
}
```

`status` is `"up"` or `"error"`. `version` and `metrics` are optional. `metrics`
is a free-form object — put any counts you want shown on the card (and, later,
API usage like `anthropicCallsToday`). Never put sensitive content values here;
report counts, not contents.

## Push snippet (Node / bot)

```ts
await fetch("https://<pulse-domain>/api/heartbeat", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.PULSE_INGEST_TOKEN}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    system_id: "apollo-bot",
    status: "up",
    version: "1.0",
    metrics: { entries: 3 },
  }),
}).catch(() => {}); // never let Pulse break the host system
```

## Pull snippet (Next.js site `/api/health`)

```ts
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ status: "up", version: "1.0", metrics: { ok: true } });
}
```

The pull response is the same shape minus `system_id` (Pulse already knows it
from the registry).

## Registering a system

Insert one row into `pulse_systems`:

```sql
insert into pulse_systems (id, name, mode, health_url, stale_after_seconds) values
  ('finos', 'FinOS', 'pull', 'https://finance-dashboard-five-ashen.vercel.app/api/health', 86400);
```

- `mode = 'pull'` -> set `health_url`.
- `mode = 'push'` -> leave `health_url` null; add the push snippet to the system's cron.
- `stale_after_seconds` -> how long without a heartbeat before the card goes
  "stale" (3x that = "down"). Tune per system (a daily YT bot is not stale at 1h;
  a webhook bot might be).

## Adding a new island

1. Add one registry row (above).
2. Paste the matching snippet into the system.

That's it. The dashboard and the daily briefing pick it up with no Pulse code
change.

## Repo / pipeline flavor (e.g. Strata)

A system with no web surface (a dbt/CI pipeline) reports liveness from its CI
workflow on success:

```yaml
- name: Heartbeat to Pulse
  if: success()
  run: |
    curl -s -X POST "$PULSE_URL/api/heartbeat" \
      -H "Authorization: Bearer $PULSE_INGEST_TOKEN" \
      -H "Content-Type: application/json" \
      -d '{"system_id":"strata","status":"up","metrics":{"ci":"green"}}' || true
```

(v2 will add a GitHub-Actions adapter that *pulls* the last-run conclusion, which
also catches failed runs a success-only push cannot.)
