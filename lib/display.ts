import type { DerivedStatus, SystemStatus } from "./types";

// Map a derived status to its readout word. Pure: the single source of truth
// for the channel-row status words (kept out of the client component so it is
// trivially unit-testable).
const WORD: Record<DerivedStatus, string> = {
  up: "UP",
  stale: "STALE",
  down: "DOWN",
  error: "ERR",
  unknown: "IDLE",
};

export function statusWord(status: DerivedStatus): string {
  return WORD[status];
}

// The scope is CH0 . SYS.SELF: it reflects Pulse's OWN heartbeat. The self
// system is now identified by its registry `kind === "self"` flag (no longer a
// fragile id/name === "pulse" string match). It never reacts to other systems
// being down (that would be dishonest); if no self channel exists it stays
// "unknown" (grey, flat) and the scope never fakes a beat.
export function selfStatus(systems: SystemStatus[]): DerivedStatus {
  const self = systems.find((s) => s.system.kind === "self");
  return self?.derived ?? "unknown";
}
