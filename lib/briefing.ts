import Anthropic from "@anthropic-ai/sdk";
import type { SystemStatus } from "./types";

/**
 * Pure: turn system statuses into a compact, content-safe summary.
 * Reports counts and metric keys/values only (never sensitive content),
 * per design invariant #3.
 */
export function buildBriefingInput(systems: SystemStatus[]): string {
  const problems = systems.filter((s) => ["down", "error", "stale"].includes(s.derived));
  const lines = systems.map((s) => {
    const metrics = (s.latest?.metrics ?? {}) as Record<string, unknown>;
    const keys = Object.keys(metrics);
    const metricSummary = keys.length
      ? ` [${keys.map((k) => `${k}=${metrics[k]}`).join(", ")}]`
      : "";
    return `- ${s.system.name}: ${s.derived}${metricSummary}`;
  });
  return [`${systems.length} systems · ${problems.length} need attention`, ...lines].join("\n");
}

/**
 * Generate the friendly daily briefing. Falls back to the raw summary
 * if no API key is set, so the dead-man's-switch (Task 13) still fires.
 */
export async function generateBriefing(systems: SystemStatus[]): Promise<string> {
  const input = buildBriefingInput(systems);
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return input;

  const client = new Anthropic({ apiKey });
  const msg = await client.messages.create({
    model: process.env.PULSE_BRIEFING_MODEL ?? "claude-haiku-4-5",
    max_tokens: 400,
    system:
      "You are Pulse, a calm ops sidekick. Given a status summary of personal software systems, write a 2-4 sentence daily briefing like a friend updating me. Lead with whether everything is fine. Name only systems that need attention. No emojis, no em-dashes. Plain and warm.",
    messages: [{ role: "user", content: input }],
  });
  const block = msg.content.find((b) => b.type === "text");
  return block && block.type === "text" ? block.text : input;
}
