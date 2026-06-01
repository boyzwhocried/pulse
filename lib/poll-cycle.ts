import { retentionCutoffIso, heartbeatIdsToPrune, RETENTION_DAYS } from "./retention";
import type { NormalizedHeartbeat } from "./poll";
import type { SystemRow } from "./types";

/**
 * IO seams for one poll cycle. The route wires these to Supabase + pollPullSystem;
 * tests wire fakes. Keeps the orchestration logic pure of any client specifics.
 */
export interface PollDeps {
  loadSystems: () => Promise<SystemRow[]>;
  poll: (id: string, healthUrl: string) => Promise<NormalizedHeartbeat>;
  insertHeartbeats: (beats: NormalizedHeartbeat[]) => Promise<void>;
  loadExpiredIds: (cutoffIso: string) => Promise<{ id: number }[]>;
  loadLatestIds: () => Promise<number[]>;
  deleteHeartbeats: (ids: number[]) => Promise<void>;
  now: () => Date;
}

export interface PollResult {
  polled: number;
  written: number;
  pruned: number;
}

/**
 * Off-request-path poll cycle: poll every pull system, write a heartbeat each,
 * then prune the table to the retention window (keeping each system's latest).
 */
export async function runPollCycle(deps: PollDeps): Promise<PollResult> {
  const systems = await deps.loadSystems();
  const pull = systems.filter((s) => s.mode === "pull" && s.health_url);

  const beats = await Promise.all(pull.map((s) => deps.poll(s.id, s.health_url as string)));
  if (beats.length) await deps.insertHeartbeats(beats);

  const cutoff = retentionCutoffIso(deps.now(), RETENTION_DAYS);
  const expired = await deps.loadExpiredIds(cutoff);
  const latestIds = new Set(await deps.loadLatestIds());
  const pruneIds = heartbeatIdsToPrune(expired, latestIds);
  if (pruneIds.length) await deps.deleteHeartbeats(pruneIds);

  return { polled: pull.length, written: beats.length, pruned: pruneIds.length };
}
