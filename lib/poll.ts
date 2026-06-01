import { healthResponseSchema } from "./heartbeat-schema";

export interface NormalizedHeartbeat {
  system_id: string;
  status: "up" | "error";
  version: string | null;
  metrics: Record<string, unknown>;
}

/**
 * Fetch a pull-mode system's /api/health and normalize it into a heartbeat.
 * Never throws: any failure becomes an "error" heartbeat so the dashboard
 * shows the real state instead of crashing.
 */
export async function pollPullSystem(
  systemId: string,
  healthUrl: string,
  fetchImpl: typeof fetch = fetch
): Promise<NormalizedHeartbeat> {
  try {
    const res = await fetchImpl(healthUrl, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) {
      return { system_id: systemId, status: "error", version: null, metrics: { httpStatus: res.status } };
    }
    const json = await res.json();
    const parsed = healthResponseSchema.safeParse(json);
    if (!parsed.success) {
      return { system_id: systemId, status: "error", version: null, metrics: { reason: "bad-shape" } };
    }
    return {
      system_id: systemId,
      status: parsed.data.status,
      version: parsed.data.version ?? null,
      metrics: parsed.data.metrics ?? {},
    };
  } catch {
    return { system_id: systemId, status: "error", version: null, metrics: { reason: "unreachable" } };
  }
}
