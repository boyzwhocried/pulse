import { getSupabase } from "./supabase";
import { deriveStatus } from "./status";
import type { SystemRow, SystemStatus, Heartbeat } from "./types";

/**
 * Load every registered system with its current derived status.
 * READ-ONLY: reads the registry + latest-heartbeat view and derives status.
 * Polling and heartbeat writes happen off the request path in /api/cron/poll,
 * so opening the dashboard inserts ZERO rows (no unbounded table growth, and a
 * slow/hung target can never block the render).
 */
export async function getSystemsWithStatus(): Promise<SystemStatus[]> {
  const supabase = getSupabase();
  const { data: systems } = await supabase.from("pulse_systems").select("*").order("name");
  const { data: latest } = await supabase.from("pulse_latest").select("*");
  const now = new Date();

  const latestById = new Map<string, Heartbeat>(
    (latest ?? []).map((h: Heartbeat) => [h.system_id, h] as [string, Heartbeat])
  );

  return (systems ?? []).map((s: SystemRow): SystemStatus => {
    const hb = latestById.get(s.id) ?? null;
    const ageSeconds = hb
      ? Math.round((now.getTime() - new Date(hb.reported_at).getTime()) / 1000)
      : null;
    return {
      system: s,
      latest: hb,
      derived: deriveStatus(now, hb?.reported_at ?? null, s.stale_after_seconds, hb?.status ?? null),
      ageSeconds,
    };
  });
}
