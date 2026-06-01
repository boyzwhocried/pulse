import { NextRequest, NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { pollPullSystem, type NormalizedHeartbeat } from "@/lib/poll";
import { runPollCycle } from "@/lib/poll-cycle";
import { runSentinelCycle } from "@/lib/sentinel-cycle";
import { getSystemsWithStatus } from "@/lib/systems";
import { sendTelegram } from "@/lib/telegram";
import type { AlertRow } from "@/lib/sentinel";
import type { SystemRow } from "@/lib/types";

export const dynamic = "force-dynamic";

// PostgREST returns at most 1000 rows per select and chokes on huge `in(...)`
// lists; prune runs every cycle so it converges even if a backlog needs a few.
const DELETE_CHUNK = 500;

/**
 * Off-request-path poller. A pg_cron + pg_net job hits this every 5 minutes
 * with a bearer token (PULSE_POLL_SECRET, falling back to CRON_SECRET). It polls
 * pull systems, writes their heartbeats, and prunes the table to the retention
 * window. The dashboard never writes.
 */
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization") ?? "";
  const expected = process.env.PULSE_POLL_SECRET ?? process.env.CRON_SECRET;
  if (!expected || auth !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const supabase = getSupabase();

  const result = await runPollCycle({
    loadSystems: async () => {
      const { data } = await supabase.from("pulse_systems").select("*");
      return (data ?? []) as SystemRow[];
    },
    poll: (id, healthUrl) => pollPullSystem(id, healthUrl),
    insertHeartbeats: async (beats: NormalizedHeartbeat[]) => {
      await supabase.from("pulse_heartbeats").insert(
        beats.map((hb) => ({
          system_id: hb.system_id,
          status: hb.status,
          version: hb.version,
          metrics: hb.metrics,
        }))
      );
    },
    loadExpiredIds: async (cutoffIso) => {
      const { data } = await supabase
        .from("pulse_heartbeats")
        .select("id")
        .lt("reported_at", cutoffIso);
      return (data ?? []) as { id: number }[];
    },
    loadLatestIds: async () => {
      const { data } = await supabase.from("pulse_latest").select("id");
      return ((data ?? []) as { id: number }[]).map((r) => r.id);
    },
    deleteHeartbeats: async (ids) => {
      for (let i = 0; i < ids.length; i += DELETE_CHUNK) {
        const chunk = ids.slice(i, i + DELETE_CHUNK);
        await supabase.from("pulse_heartbeats").delete().in("id", chunk);
      }
    },
    now: () => new Date(),
  });

  // Sentinel: detect up<->down transitions over ALL systems (pull failures show
  // instantly as "error"; push deaths age into "down"). Reads pulse_latest fresh
  // after the poll write above, alerts once per confirmed transition.
  const sentinel = await runSentinelCycle({
    loadStatuses: async () => {
      const systems = await getSystemsWithStatus();
      return systems.map((s) => ({ id: s.system.id, name: s.system.name, derived: s.derived }));
    },
    loadAlertStates: async () => {
      const { data } = await supabase.from("pulse_alert_state").select("*");
      return (data ?? []) as AlertRow[];
    },
    saveAlertStates: async (rows: AlertRow[]) => {
      await supabase
        .from("pulse_alert_state")
        .upsert(
          rows.map((r) => ({
            system_id: r.system_id,
            alert_state: r.alert_state,
            last_health: r.last_health,
            streak: r.streak,
            updated_at: new Date().toISOString(),
          })),
          { onConflict: "system_id" }
        );
    },
    sendAlert: (msg: string) => sendTelegram(msg),
  });

  return NextResponse.json({ ok: true, poll: result, sentinel });
}
