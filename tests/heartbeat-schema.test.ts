import { describe, it, expect } from "vitest";
import { heartbeatPayloadSchema } from "@/lib/heartbeat-schema";

describe("heartbeatPayloadSchema", () => {
  it("accepts a minimal valid payload", () => {
    const r = heartbeatPayloadSchema.safeParse({ system_id: "apollo-bot", status: "up" });
    expect(r.success).toBe(true);
  });
  it("accepts version + metrics", () => {
    const r = heartbeatPayloadSchema.safeParse({
      system_id: "finos",
      status: "up",
      version: "1.2.0",
      metrics: { txToday: 4 },
    });
    expect(r.success).toBe(true);
  });
  it("rejects bad status", () => {
    const r = heartbeatPayloadSchema.safeParse({ system_id: "x", status: "broken" });
    expect(r.success).toBe(false);
  });
  it("rejects missing system_id", () => {
    const r = heartbeatPayloadSchema.safeParse({ status: "up" });
    expect(r.success).toBe(false);
  });
});
