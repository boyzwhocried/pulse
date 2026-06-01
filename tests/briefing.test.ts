import { describe, it, expect } from "vitest";
import { buildBriefingInput } from "@/lib/briefing";
import type { SystemStatus } from "@/lib/types";

const mk = (id: string, derived: SystemStatus["derived"]): SystemStatus => ({
  system: { id, name: id, mode: "push", kind: "site", health_url: null, stale_after_seconds: 900 },
  latest:
    derived === "unknown"
      ? null
      : { system_id: id, status: "up", version: null, metrics: {}, reported_at: new Date().toISOString() },
  derived,
  ageSeconds: derived === "unknown" ? null : 30,
});

describe("buildBriefingInput", () => {
  it("summarizes all-clear", () => {
    const text = buildBriefingInput([mk("a", "up"), mk("b", "up")]);
    expect(text).toContain("2 systems");
    expect(text).toContain("0 need attention");
  });
  it("flags problems by name", () => {
    const text = buildBriefingInput([mk("a", "up"), mk("finos", "down")]);
    expect(text).toContain("finos");
    expect(text).toContain("down");
  });
});
