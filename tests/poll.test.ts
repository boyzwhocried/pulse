import { describe, it, expect } from "vitest";
import { pollPullSystem } from "@/lib/poll";

describe("pollPullSystem", () => {
  it("normalizes a healthy response", async () => {
    const fakeFetch = async () =>
      new Response(JSON.stringify({ status: "up", version: "1.0", metrics: { x: 1 } }), { status: 200 });
    const hb = await pollPullSystem("finos", "https://x/api/health", fakeFetch as typeof fetch);
    expect(hb).toMatchObject({ system_id: "finos", status: "up", version: "1.0" });
  });
  it("returns error status when fetch throws", async () => {
    const fakeFetch = async () => {
      throw new Error("network");
    };
    const hb = await pollPullSystem("finos", "https://x/api/health", fakeFetch as typeof fetch);
    expect(hb.status).toBe("error");
  });
  it("returns error status on non-200", async () => {
    const fakeFetch = async () => new Response("nope", { status: 500 });
    const hb = await pollPullSystem("finos", "https://x/api/health", fakeFetch as typeof fetch);
    expect(hb.status).toBe("error");
  });
});
