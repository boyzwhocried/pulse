/**
 * Heartbeat retention policy. Pure: no IO, fully testable.
 *
 * The poller prunes `pulse_heartbeats` on every run so the append-only table
 * stays bounded on the Supabase free tier. Rule: drop rows older than the
 * window, but ALWAYS keep each system's latest row so a long-silent system
 * still shows its last-known state on the board.
 */

export const RETENTION_DAYS = 7;

const MS_PER_DAY = 86_400_000;

/** ISO timestamp marking the oldest row to keep (rows strictly older are candidates). */
export function retentionCutoffIso(now: Date, retentionDays: number): string {
  return new Date(now.getTime() - retentionDays * MS_PER_DAY).toISOString();
}

/**
 * Given heartbeat rows already filtered to "older than the cutoff" plus the set
 * of latest-per-system heartbeat ids to protect, return the ids safe to delete.
 */
export function heartbeatIdsToPrune(
  expiredRows: { id: number }[],
  latestIds: ReadonlySet<number>
): number[] {
  return expiredRows.map((r) => r.id).filter((id) => !latestIds.has(id));
}
