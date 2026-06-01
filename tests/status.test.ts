import { describe, it, expect } from "vitest";
import { deriveStatus } from "@/lib/status";

const now = new Date("2026-06-01T12:00:00Z");
const ago = (s: number) => new Date(now.getTime() - s * 1000).toISOString();

describe("deriveStatus", () => {
  it("returns unknown when never seen", () => {
    expect(deriveStatus(now, null, 900, null)).toBe("unknown");
  });
  it("returns error when last report was error", () => {
    expect(deriveStatus(now, ago(10), 900, "error")).toBe("error");
  });
  it("returns up when fresh", () => {
    expect(deriveStatus(now, ago(60), 900, "up")).toBe("up");
  });
  it("returns stale past threshold but under 3x", () => {
    expect(deriveStatus(now, ago(1000), 900, "up")).toBe("stale");
  });
  it("returns down past 3x threshold", () => {
    expect(deriveStatus(now, ago(3000), 900, "up")).toBe("down");
  });
});
