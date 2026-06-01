import {
  classifyHealth,
  decideTransition,
  defaultAlertRow,
  formatAlertMessage,
  DOWN_CONFIRM,
  UP_CONFIRM,
  type AlertRow,
} from "./sentinel";
import type { DerivedStatus } from "./types";

/**
 * IO seams for one sentinel cycle. The route wires these to getSystemsWithStatus,
 * the pulse_alert_state table, and the Telegram sender; tests wire fakes. Keeps
 * the transition logic (sentinel.ts) free of any client specifics.
 */
export interface SentinelDeps {
  loadStatuses: () => Promise<{ id: string; name: string; derived: DerivedStatus }[]>;
  loadAlertStates: () => Promise<AlertRow[]>;
  saveAlertStates: (rows: AlertRow[]) => Promise<void>;
  sendAlert: (msg: string) => Promise<void>;
}

export interface SentinelResult {
  checked: number;
  alerts: number;
}

/**
 * Runs after the poll cycle on the same 5-min cron hit. Derives each system's
 * health, compares to its persisted alert state, sends one Telegram message per
 * confirmed up<->down transition, and persists the new state.
 *
 * Send-fail safety: if sendAlert throws, the state flip is reverted (streak is
 * kept) so the transition re-fires next cycle instead of being silently lost,
 * and the rest of the systems still process.
 */
export async function runSentinelCycle(deps: SentinelDeps): Promise<SentinelResult> {
  const statuses = await deps.loadStatuses();
  const states = await deps.loadAlertStates();
  const byId = new Map(states.map((s) => [s.system_id, s]));

  const toSave: AlertRow[] = [];
  let alerts = 0;

  for (const s of statuses) {
    const prev = byId.get(s.id) ?? defaultAlertRow(s.id);
    const health = classifyHealth(s.derived);
    const { next, alert } = decideTransition(prev, health, DOWN_CONFIRM, UP_CONFIRM);

    if (alert) {
      try {
        await deps.sendAlert(formatAlertMessage(s.name, alert, s.derived));
        alerts++;
      } catch {
        toSave.push({ ...next, alert_state: prev.alert_state });
        continue;
      }
    }
    toSave.push(next);
  }

  if (toSave.length) await deps.saveAlertStates(toSave);
  return { checked: statuses.length, alerts };
}
