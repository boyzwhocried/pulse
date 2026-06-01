import { describe, it, expect } from "vitest";
import { statusWord, selfStatus } from "@/lib/display";
import type { DerivedStatus, SystemKind, SystemStatus } from "@/lib/types";

function mk(kind: SystemKind, derived: DerivedStatus, id: string = kind): SystemStatus {
  return {
    system: { id, name: id, mode: "pull", kind, health_url: null, stale_after_seconds: 900 },
    latest: null,
    derived,
    ageSeconds: null,
  };
}

describe("statusWord", () => {
  it("maps every derived status to its readout word", () => {
    expect(statusWord("up")).toBe("UP");
    expect(statusWord("stale")).toBe("STALE");
    expect(statusWord("down")).toBe("DOWN");
    expect(statusWord("error")).toBe("ERR");
    expect(statusWord("unknown")).toBe("IDLE");
  });
});

describe("selfStatus", () => {
  it("returns the self channel's derived status (by kind, not name)", () => {
    const systems = [mk("bot", "down"), mk("self", "up"), mk("site", "stale")];
    expect(selfStatus(systems)).toBe("up");
  });

  it("ignores other systems being down (scope reflects SELF only)", () => {
    const systems = [mk("self", "up"), mk("bot", "down"), mk("site", "down")];
    expect(selfStatus(systems)).toBe("up");
  });

  it("reflects the self channel going down", () => {
    expect(selfStatus([mk("self", "down"), mk("site", "up")])).toBe("down");
  });

  it("returns unknown when no self channel exists (never fakes a beat)", () => {
    expect(selfStatus([mk("bot", "up"), mk("site", "up")])).toBe("unknown");
  });

  it("returns unknown for an empty board", () => {
    expect(selfStatus([])).toBe("unknown");
  });

  it("does not match on a system merely named or id'd 'pulse' without kind self", () => {
    // The old fragile match keyed off id/name === "pulse"; the kind flag is now
    // the only thing that drives the scope.
    const systems = [mk("site", "down", "pulse")];
    expect(selfStatus(systems)).toBe("unknown");
  });
});
