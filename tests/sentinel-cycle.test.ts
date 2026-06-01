import { describe, it, expect } from "vitest";
import { runSentinelCycle, type SentinelDeps } from "@/lib/sentinel-cycle";
import type { AlertRow } from "@/lib/sentinel";
import type { DerivedStatus } from "@/lib/types";

type Snapshot = { id: string; name: string; derived: DerivedStatus };

/** In-memory alert-state store + controllable status snapshot + send recorder. */
function makeHarness(initial: AlertRow[] = []) {
  const store = new Map(initial.map((r) => [r.system_id, r]));
  let current: Snapshot[] = [];
  const sent: string[] = [];
  let failNext = false;

  const deps: SentinelDeps = {
    loadStatuses: async () => current,
    loadAlertStates: async () => [...store.values()],
    saveAlertStates: async (rows) => {
      for (const r of rows) store.set(r.system_id, r);
    },
    sendAlert: async (msg) => {
      if (failNext) {
        failNext = false;
        throw new Error("telegram down");
      }
      sent.push(msg);
    },
  };

  return {
    deps,
    sent,
    store,
    setStatuses: (s: Snapshot[]) => {
      current = s;
    },
    failNextSend: () => {
      failNext = true;
    },
  };
}

describe("runSentinelCycle", () => {
  it("fires exactly one down alert when a system stays unhealthy, then nothing more", async () => {
    const h = makeHarness();
    h.setStatuses([{ id: "a", name: "A", derived: "error" }]);

    await runSentinelCycle(h.deps); // streak 1, no alert
    expect(h.sent).toHaveLength(0);

    await runSentinelCycle(h.deps); // streak 2 -> DOWN
    expect(h.sent).toHaveLength(1);
    expect(h.sent[0]).toContain("A");

    await runSentinelCycle(h.deps); // still down, no dup
    await runSentinelCycle(h.deps);
    expect(h.sent).toHaveLength(1);
    expect(h.store.get("a")?.alert_state).toBe("down");
  });

  it("fires exactly one recovery ping after a confirmed recovery", async () => {
    const h = makeHarness([
      { system_id: "a", alert_state: "down", last_health: "unhealthy", streak: 4 },
    ]);
    h.setStatuses([{ id: "a", name: "A", derived: "up" }]);

    await runSentinelCycle(h.deps); // healthy streak 1, no ping
    expect(h.sent).toHaveLength(0);

    await runSentinelCycle(h.deps); // healthy streak 2 -> RECOVERY
    expect(h.sent).toHaveLength(1);
    expect(h.sent[0].toLowerCase()).toContain("recover");

    await runSentinelCycle(h.deps); // ok, no dup
    expect(h.sent).toHaveLength(1);
    expect(h.store.get("a")?.alert_state).toBe("ok");
  });

  it("never alerts for a never-seen (unknown) system, even across many cycles", async () => {
    const h = makeHarness();
    h.setStatuses([{ id: "bot", name: "apollo-bot", derived: "unknown" }]);
    for (let i = 0; i < 5; i++) await runSentinelCycle(h.deps);
    expect(h.sent).toHaveLength(0);
    expect(h.store.get("bot")?.alert_state).toBe("ok");
  });

  it("does not spam on a sustained outage (one alert only)", async () => {
    const h = makeHarness();
    h.setStatuses([{ id: "a", name: "A", derived: "down" }]);
    for (let i = 0; i < 10; i++) await runSentinelCycle(h.deps);
    const downs = h.sent.filter((m) => m.toLowerCase().includes("down"));
    expect(downs).toHaveLength(1);
  });

  it("when the alert send fails, does not flip state and re-fires next cycle", async () => {
    const h = makeHarness();
    h.setStatuses([{ id: "a", name: "A", derived: "error" }]);

    await runSentinelCycle(h.deps); // streak 1
    h.failNextSend();
    await expect(runSentinelCycle(h.deps)).resolves.toBeDefined(); // streak 2, send throws -> caught
    expect(h.sent).toHaveLength(0);
    expect(h.store.get("a")?.alert_state).toBe("ok"); // NOT flipped
    expect(h.store.get("a")?.streak).toBe(2); // streak preserved

    await runSentinelCycle(h.deps); // retry succeeds
    expect(h.sent).toHaveLength(1);
    expect(h.store.get("a")?.alert_state).toBe("down");
  });

  it("persists a row for every checked system and reports counts", async () => {
    const h = makeHarness();
    h.setStatuses([
      { id: "a", name: "A", derived: "up" },
      { id: "b", name: "B", derived: "unknown" },
    ]);
    const result = await runSentinelCycle(h.deps);
    expect(result.checked).toBe(2);
    expect(result.alerts).toBe(0);
    expect(h.store.size).toBe(2);
  });
});
