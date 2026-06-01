import type { SystemStatus } from "@/lib/types";
import { StatusDot } from "./StatusDot";

function ageLabel(s: number | null): string {
  if (s == null) return "never";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  return `${Math.round(s / 3600)}h ago`;
}

export function SystemCard({ status }: { status: SystemStatus }) {
  const { system, latest, derived, ageSeconds } = status;
  const metrics = (latest?.metrics ?? {}) as Record<string, unknown>;
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 backdrop-blur transition hover:border-zinc-700">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-zinc-100">{system.name}</h2>
        <StatusDot status={derived} />
      </div>
      <p className="mt-1 text-xs uppercase tracking-wide text-zinc-500">
        {derived} · {system.mode} · {ageLabel(ageSeconds)}
      </p>
      {latest?.version && <p className="mt-2 text-xs text-zinc-400">v{latest.version}</p>}
      {Object.keys(metrics).length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          {Object.entries(metrics)
            .slice(0, 4)
            .map(([k, v]) => (
              <div key={k} className="rounded-lg bg-zinc-800/50 px-3 py-2">
                <dt className="text-[10px] uppercase text-zinc-500">{k}</dt>
                <dd className="text-zinc-200">{String(v)}</dd>
              </div>
            ))}
        </dl>
      )}
    </div>
  );
}
