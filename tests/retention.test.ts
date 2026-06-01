import { describe, it, expect } from "vitest";
import { retentionCutoffIso, heartbeatIdsToPrune, RETENTION_DAYS } from "@/lib/retention";

describe("retentionCutoffIso", () => {
  it("returns the ISO timestamp N days before now", () => {
    const now = new Date("2026-06-08T00:00:00.000Z");
    expect(retentionCutoffIso(now, 7)).toBe("2026-06-01T00:00:00.000Z");
  });

  it("honors a different retention window", () => {
    const now = new Date("2026-06-15T12:00:00.000Z");
    expect(retentionCutoffIso(now, 14)).toBe("2026-06-01T12:00:00.000Z");
  });

  it("defaults the policy window to 7 days", () => {
    expect(RETENTION_DAYS).toBe(7);
  });
});

describe("heartbeatIdsToPrune", () => {
  it("prunes expired rows that are not a system's latest", () => {
    const expired = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const latest = new Set<number>([3]); // id 3 is some system's latest
    expect(heartbeatIdsToPrune(expired, latest)).toEqual([1, 2]);
  });

  it("never prunes a system's latest row even when it is older than the window", () => {
    // A long-silent system: its only/last row is expired but must survive so
    // the board still shows its last-known state.
    const expired = [{ id: 42 }];
    const latest = new Set<number>([42]);
    expect(heartbeatIdsToPrune(expired, latest)).toEqual([]);
  });

  it("returns an empty list when nothing is expired", () => {
    expect(heartbeatIdsToPrune([], new Set([1, 2]))).toEqual([]);
  });

  it("prunes all expired rows when none are a latest", () => {
    const expired = [{ id: 10 }, { id: 11 }, { id: 12 }];
    expect(heartbeatIdsToPrune(expired, new Set<number>())).toEqual([10, 11, 12]);
  });

  it("handles a mix of systems, keeping each latest", () => {
    const expired = [{ id: 1 }, { id: 2 }, { id: 5 }, { id: 6 }, { id: 9 }];
    const latest = new Set<number>([2, 9]); // latest of two systems
    expect(heartbeatIdsToPrune(expired, latest)).toEqual([1, 5, 6]);
  });
});
