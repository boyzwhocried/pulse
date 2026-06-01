import type { DerivedStatus } from "@/lib/types";

const COLOR: Record<DerivedStatus, string> = {
  up: "bg-emerald-400",
  stale: "bg-amber-400",
  down: "bg-rose-500",
  error: "bg-rose-500",
  unknown: "bg-zinc-500",
};

export function StatusDot({ status }: { status: DerivedStatus }) {
  return (
    <span className="relative inline-flex h-3 w-3">
      {status === "up" && (
        <span
          className={`absolute inline-flex h-full w-full animate-ping rounded-full ${COLOR[status]} opacity-60`}
        />
      )}
      <span className={`relative inline-flex h-3 w-3 rounded-full ${COLOR[status]}`} />
    </span>
  );
}
