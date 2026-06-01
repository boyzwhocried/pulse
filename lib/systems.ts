import { getSupabase } from "./supabase";
import { deriveStatus } from "./status";
import { pollPullSystem } from "./poll";
import type { SystemRow, SystemStatus, Heartbeat } from "./types";

/**
 * Load every registered system with its current derived status.
 * Pull-mode systems are polled live on load, so opening the dashboard
 * always reflects fresh truth (and records a heartbeat as a side effect).
 */
export async function getSystemsWithStatus(): Promise<SystemStatus[]> {
  const supabase = getSupabase();
  const { data: systems } = await supabase.from("pulse_systems").select("*").order("name");
  const { data: latest } = await supabase.from("pulse_latest").select("*");
  const now = new Date();

  const latestById = new Map<string, Heartbeat>(
    (latest ?? []).map((h: Heartbeat) => [h.system_id, h] as [string, Heartbeat])
  );

  await Promise.all(
    (systems ?? [])
      .filter((s: SystemRow) => s.mode === "pull" && s.health_url)
      .map(async (s: SystemRow) => {
        const hb = await pollPullSystem(s.id, s.health_url as string);
        await supabase.from("pulse_heartbeats").insert({
          system_id: hb.system_id,
          status: hb.status,
          version: hb.version,
          metrics: hb.metrics,
        });
        latestById.set(s.id, {
          system_id: hb.system_id,
          status: hb.status,
          version: hb.version,
          metrics: hb.metrics,
          reported_at: new Date().toISOString(),
        });
      })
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
