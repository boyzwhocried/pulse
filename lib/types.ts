export type Mode = "push" | "pull";
export type ReportedStatus = "up" | "error";
export type DerivedStatus = "up" | "stale" | "down" | "error" | "unknown";
// self drives the CH0 scope; the rest categorize the channel rows.
export type SystemKind = "self" | "bot" | "site" | "pipeline";

export interface SystemRow {
  id: string;
  name: string;
  mode: Mode;
  kind: SystemKind;
  health_url: string | null;
  stale_after_seconds: number;
}

export interface Heartbeat {
  system_id: string;
  status: ReportedStatus;
  version: string | null;
  metrics: Record<string, unknown>;
  reported_at: string; // ISO timestamp
}

export interface SystemStatus {
  system: SystemRow;
  latest: Heartbeat | null;
  derived: DerivedStatus;
  ageSeconds: number | null;
}
