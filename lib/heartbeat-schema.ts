import { z } from "zod";

// Push-mode payload (includes system_id; sent by bots/scripts)
export const heartbeatPayloadSchema = z.object({
  system_id: z.string().min(1),
  status: z.enum(["up", "error"]),
  version: z.string().optional(),
  metrics: z.record(z.string(), z.unknown()).optional(),
});

// Pull-mode /api/health response (no system_id — Pulse already knows it)
export const healthResponseSchema = z.object({
  status: z.enum(["up", "error"]).default("up"),
  version: z.string().optional(),
  metrics: z.record(z.string(), z.unknown()).optional(),
});

export type HeartbeatPayload = z.infer<typeof heartbeatPayloadSchema>;
export type HealthResponse = z.infer<typeof healthResponseSchema>;
