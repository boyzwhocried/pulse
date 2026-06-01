import type { DerivedStatus } from "./types";

/**
 * P2 "Sentinel": detect up<->down transitions across poll cycles and alert
 * exactly once per transition, with hysteresis so brief blips and flapping
 * stay silent. Pure logic only; the cycle orchestrator (sentinel-cycle.ts)
 * wires this to Supabase + Telegram.
 */

export type Health = "healthy" | "unhealthy" | "neutral";
export type AlertState = "ok" | "down";
export type AlertKind = "down" | "recovery";

/** Persisted per-system alerting state (one row in pulse_alert_state). */
export interface AlertRow {
  system_id: string;
  alert_state: AlertState; // what the user currently believes
  last_health: Health; // the bucket the streak is counting
  streak: number; // consecutive cycles in last_health
}

export interface TransitionDecision {
  next: AlertRow;
  alert: AlertKind | null;
}

// Consecutive cycles required to confirm a transition (poll runs every 5 min).
// Symmetric hysteresis: a system flapping every cycle reaches neither, so it
// stays silent on both edges. ~10 min to confirm a death or a recovery.
export const DOWN_CONFIRM = 2;
export const UP_CONFIRM = 2;

/**
 * Collapse a derived status into an alerting health bucket.
 * - up               -> healthy
 * - down | error     -> unhealthy (alert-worthy)
 * - stale | unknown  -> neutral (grace zone / no baseline; never alerts)
 */
export function classifyHealth(derived: DerivedStatus): Health {
  if (derived === "up") return "healthy";
  if (derived === "down" || derived === "error") return "unhealthy";
  return "neutral";
}

/** Initial state for a system with no persisted row yet. */
export function defaultAlertRow(systemId: string): AlertRow {
  return { system_id: systemId, alert_state: "ok", last_health: "neutral", streak: 0 };
}

/**
 * Decide whether this cycle's observation crosses a transition.
 *
 * The alert_state flip (ok<->down) is the dedup: we cannot alert twice in the
 * same state. A down alert needs `downN` consecutive unhealthy cycles; a
 * recovery needs `upN` consecutive healthy cycles. Neutral is inert: it resets
 * the streak, fires nothing, and never recovers a down (only a clean sustained
 * up does).
 */
export function decideTransition(
  prev: AlertRow,
  current: Health,
  downN: number,
  upN: number
): TransitionDecision {
  const streak = current === prev.last_health ? prev.streak + 1 : 1;

  let alert: AlertKind | null = null;
  let alert_state = prev.alert_state;

  if (prev.alert_state === "ok" && current === "unhealthy" && streak >= downN) {
    alert = "down";
    alert_state = "down";
  } else if (prev.alert_state === "down" && current === "healthy" && streak >= upN) {
    alert = "recovery";
    alert_state = "ok";
  }

  return {
    next: { system_id: prev.system_id, alert_state, last_health: current, streak },
    alert,
  };
}

/** Telegram message for a transition. No em-dashes (vault house style). */
export function formatAlertMessage(name: string, kind: AlertKind, derived: DerivedStatus): string {
  return kind === "down"
    ? `🔴 *${name}* is down (${derived})`
    : `🟢 *${name}* recovered (back up)`;
}
