import type { DerivedStatus, ReportedStatus } from "./types";

/**
 * Derive a system's effective status from its latest heartbeat.
 * Pure: no IO, fully testable.
 *
 * - never seen            -> "unknown"
 * - last report was error -> "error"
 * - age <= threshold      -> "up"
 * - age <= 3x threshold   -> "stale"
 * - age > 3x threshold    -> "down"
 */
export function deriveStatus(
  now: Date,
  lastSeenIso: string | null,
  staleAfterSeconds: number,
  reportedStatus: ReportedStatus | null
): DerivedStatus {
  if (!lastSeenIso) return "unknown";
  if (reportedStatus === "error") return "error";
  const ageSec = (now.getTime() - new Date(lastSeenIso).getTime()) / 1000;
  if (ageSec <= staleAfterSeconds) return "up";
  if (ageSec <= staleAfterSeconds * 3) return "stale";
  return "down";
}
