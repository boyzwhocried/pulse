import { describe, it, expect } from "vitest";
import { runPollCycle, type PollDeps } from "@/lib/poll-cycle";
import type { SystemRow } from "@/lib/types";
import type { NormalizedHeartbeat } from "@/lib/poll";

function sys(partial: Partial<SystemRow> & { id: string }): SystemRow {
  return { name: partial.id, mode: "pull", kind: "site", health_url: `https://x/${partial.id}`, stale_after_seconds: 900, ...partial };
}

/** Build deps with recording fakes; override pieces per test. */
function makeDeps(over: Partial<PollDeps> & { systems?: SystemRow[] }): {
  deps: PollDeps;
  inserted: NormalizedHeartbeat[][];
  deleted: number[][];
} {
  const inserted: NormalizedHeartbeat[][] = [];
  const deleted: number[][] = [];
  const deps: PollDeps = {
    loadSystems: async () => over.systems ?? [],
    poll: async (id) => ({ system_id: id, status: "up", version: null, metrics: {} }),
    insertHeartbeats: async (beats) => {
      inserted.push(beats);
    },
    loadExpiredIds: async () => [],
    loadLatestIds: async () => [],
    deleteHeartbeats: async (ids) => {
      deleted.push(ids);
    },
    now: () => new Date("2026-06-08T00:00:00.000Z"),
    ...over,
  };
  return { deps, inserted, deleted };
}

describe("runPollCycle", () => {
  it("polls only pull systems that have a health_url", async () => {
    const polled: string[] = [];
    const { deps } = makeDeps({
      systems: [
        sys({ id: "a", mode: "pull" }),
        sys({ id: "b", mode: "push", health_url: null }),
        sys({ id: "c", mode: "pull", health_url: null }),
      ],
      poll: async (id) => {
        polled.push(id);
        return { system_id: id, status: "up", version: null, metrics: {} };
      },
    });
    const result = await runPollCycle(deps);
    expect(polled).toEqual(["a"]);
    expect(result.polled).toBe(1);
  });

  it("writes one heartbeat per polled system", async () => {
    const { deps, inserted } = makeDeps({
      systems: [sys({ id: "a" }), sys({ id: "b" })],
    });
    const result = await runPollCycle(deps);
    expect(inserted).toHaveLength(1);
    expect(inserted[0].map((h) => h.system_id)).toEqual(["a", "b"]);
    expect(result.written).toBe(2);
  });

  it("does not insert when there are no pull systems", async () => {
    const { deps, inserted } = makeDeps({
      systems: [sys({ id: "bot", mode: "push", health_url: null })],
    });
    const result = await runPollCycle(deps);
    expect(inserted).toHaveLength(0);
    expect(result.written).toBe(0);
  });

  it("prunes expired rows that are not a latest", async () => {
    const { deps, deleted } = makeDeps({
      systems: [sys({ id: "a" })],
      loadExpiredIds: async () => [{ id: 1 }, { id: 2 }, { id: 3 }],
      loadLatestIds: async () => [3],
    });
    const result = await runPollCycle(deps);
    expect(deleted).toEqual([[1, 2]]);
    expect(result.pruned).toBe(2);
  });

  it("does not delete when nothing is prunable", async () => {
    const { deps, deleted } = makeDeps({
      systems: [sys({ id: "a" })],
      loadExpiredIds: async () => [{ id: 9 }],
      loadLatestIds: async () => [9], // the only expired row is a latest
    });
    const result = await runPollCycle(deps);
    expect(deleted).toHaveLength(0);
    expect(result.pruned).toBe(0);
  });

  it("computes the prune cutoff from now() minus the retention window", async () => {
    let seenCutoff = "";
    const { deps } = makeDeps({
      systems: [],
      loadExpiredIds: async (cutoff) => {
        seenCutoff = cutoff;
        return [];
      },
    });
    await runPollCycle(deps);
    expect(seenCutoff).toBe("2026-06-01T00:00:00.000Z"); // 7 days before the fake now
  });
});
