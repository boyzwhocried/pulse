import type { SystemStatus, DerivedStatus } from "@/lib/types";
import { StatusReadout } from "./StatusDot";

const WORD: Record<DerivedStatus, string> = {
  up: "UP",
  stale: "STALE",
  down: "DOWN",
  error: "ERR",
  unknown: "IDLE",
};

function ageLabel(s: number | null): string {
  if (s == null) return "never";
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.round(s / 60)}m`;
  return `${Math.round(s / 3600)}h`;
}

function metricValue(v: unknown): string {
  if (v == null) return "-";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

// One channel row. Renders only data the heartbeat actually carries; no
// fabricated values, no faked sparkline.
export function SystemCard({ status, index }: { status: SystemStatus; index: number }) {
  const { system, latest, derived, ageSeconds } = status;
  const metrics = Object.entries((latest?.metrics ?? {}) as Record<string, unknown>).slice(0, 4);
  const channel = `CH.${String(index).padStart(2, "0")}`;

  return (
    <li className="chan">
      <span className="chan-no">{channel}</span>
      <div className="chan-id">
        <span className="chan-name">{system.name}</span>
        <span className="chan-meta">
          {system.mode.toUpperCase()}
          {latest?.version ? ` · v${latest.version}` : ""}
        </span>
      </div>
      <div className="chan-signal">
        {metrics.length > 0 ? (
          metrics.map(([k, v]) => (
            <span key={k}>
              <b>{k}</b> {metricValue(v)}
            </span>
          ))
        ) : (
          <span className="chan-empty">no metrics</span>
        )}
      </div>
      <StatusReadout status={derived} word={WORD[derived]} age={ageLabel(ageSeconds)} />
    </li>
  );
}
