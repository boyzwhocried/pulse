import { describe, it, expect } from "vitest";
import {
  classifyHealth,
  decideTransition,
  defaultAlertRow,
  formatAlertMessage,
  DOWN_CONFIRM,
  UP_CONFIRM,
  type AlertRow,
  type Health,
} from "@/lib/sentinel";

describe("classifyHealth", () => {
  it("maps up to healthy", () => {
    expect(classifyHealth("up")).toBe("healthy");
  });
  it("maps down and error to unhealthy", () => {
    expect(classifyHealth("down")).toBe("unhealthy");
    expect(classifyHealth("error")).toBe("unhealthy");
  });
  it("maps stale and unknown to neutral", () => {
    expect(classifyHealth("stale")).toBe("neutral");
    expect(classifyHealth("unknown")).toBe("neutral");
  });
});

describe("defaultAlertRow", () => {
  it("starts ok / neutral / 0 for a never-seen system", () => {
    expect(defaultAlertRow("x")).toEqual({
      system_id: "x",
      alert_state: "ok",
      last_health: "neutral",
      streak: 0,
    });
  });
});

describe("decideTransition", () => {
  const ok = (over: Partial<AlertRow> = {}): AlertRow => ({
    system_id: "s",
    alert_state: "ok",
    last_health: "neutral",
    streak: 0,
    ...over,
  });

  it("increments the streak when the bucket holds", () => {
    const prev = ok({ last_health: "unhealthy", streak: 1 });
    const { next } = decideTransition(prev, "unhealthy", DOWN_CONFIRM, UP_CONFIRM);
    expect(next.streak).toBe(2);
    expect(next.last_health).toBe("unhealthy");
  });

  it("resets the streak to 1 when the bucket changes", () => {
    const prev = ok({ last_health: "unhealthy", streak: 5 });
    const { next } = decideTransition(prev, "healthy", DOWN_CONFIRM, UP_CONFIRM);
    expect(next.streak).toBe(1);
    expect(next.last_health).toBe("healthy");
  });

  it("does not alert when unhealthy streak is below the threshold", () => {
    const prev = ok({ last_health: "neutral", streak: 0 });
    const { next, alert } = decideTransition(prev, "unhealthy", DOWN_CONFIRM, UP_CONFIRM);
    expect(alert).toBeNull();
    expect(next.alert_state).toBe("ok");
    expect(next.streak).toBe(1);
  });

  it("fires one down alert when unhealthy reaches the threshold and flips to down", () => {
    const prev = ok({ last_health: "unhealthy", streak: DOWN_CONFIRM - 1 });
    const { next, alert } = decideTransition(prev, "unhealthy", DOWN_CONFIRM, UP_CONFIRM);
    expect(alert).toBe("down");
    expect(next.alert_state).toBe("down");
    expect(next.streak).toBe(DOWN_CONFIRM);
  });

  it("does not re-alert while already down", () => {
    const prev = ok({ alert_state: "down", last_health: "unhealthy", streak: DOWN_CONFIRM });
    const { next, alert } = decideTransition(prev, "unhealthy", DOWN_CONFIRM, UP_CONFIRM);
    expect(alert).toBeNull();
    expect(next.alert_state).toBe("down");
    expect(next.streak).toBe(DOWN_CONFIRM + 1);
  });

  it("does not recover when healthy streak is below the threshold", () => {
    const prev = ok({ alert_state: "down", last_health: "unhealthy", streak: 9 });
    const { next, alert } = decideTransition(prev, "healthy", DOWN_CONFIRM, UP_CONFIRM);
    expect(alert).toBeNull();
    expect(next.alert_state).toBe("down");
    expect(next.streak).toBe(1);
  });

  it("fires one recovery ping when healthy reaches the threshold and flips to ok", () => {
    const prev = ok({ alert_state: "down", last_health: "healthy", streak: UP_CONFIRM - 1 });
    const { next, alert } = decideTransition(prev, "healthy", DOWN_CONFIRM, UP_CONFIRM);
    expect(alert).toBe("recovery");
    expect(next.alert_state).toBe("ok");
    expect(next.streak).toBe(UP_CONFIRM);
  });

  it("treats neutral as inert: no alert, streak resets, state unchanged", () => {
    const prev = ok({ last_health: "unhealthy", streak: 1 });
    const { next, alert } = decideTransition(prev, "neutral", DOWN_CONFIRM, UP_CONFIRM);
    expect(alert).toBeNull();
    expect(next.alert_state).toBe("ok");
    expect(next.last_health).toBe("neutral");
    expect(next.streak).toBe(1);
  });

  it("never recovers a down via neutral (stale)", () => {
    const prev = ok({ alert_state: "down", last_health: "unhealthy", streak: DOWN_CONFIRM });
    const { next, alert } = decideTransition(prev, "neutral", DOWN_CONFIRM, UP_CONFIRM);
    expect(alert).toBeNull();
    expect(next.alert_state).toBe("down");
  });
});

/** Fold the decision over a sequence of health buckets, collecting alerts. */
function runSequence(seq: Health[]): { alerts: string[]; final: AlertRow } {
  let row = defaultAlertRow("s");
  const alerts: string[] = [];
  for (const h of seq) {
    const { next, alert } = decideTransition(row, h, DOWN_CONFIRM, UP_CONFIRM);
    if (alert) alerts.push(alert);
    row = next;
  }
  return { alerts, final: row };
}

describe("debounce + flapping behaviour over a sequence", () => {
  it("a single blip (one unhealthy cycle) never alerts", () => {
    const { alerts } = runSequence(["healthy", "unhealthy", "healthy", "healthy"]);
    expect(alerts).toEqual([]);
  });

  it("alternating flap stays silent on both edges", () => {
    const { alerts } = runSequence([
      "unhealthy", "healthy", "unhealthy", "healthy", "unhealthy", "healthy",
    ]);
    expect(alerts).toEqual([]);
  });

  it("sustained down fires exactly one alert, then recovery fires exactly one", () => {
    const { alerts } = runSequence([
      "healthy",          // ok
      "unhealthy",        // streak 1
      "unhealthy",        // streak 2 -> DOWN
      "unhealthy",        // still down, no dup
      "unhealthy",        // still down, no dup
      "healthy",          // streak 1
      "healthy",          // streak 2 -> RECOVERY
      "healthy",          // ok, no dup
    ]);
    expect(alerts).toEqual(["down", "recovery"]);
  });
});

describe("formatAlertMessage", () => {
  it("formats a down alert with the system name and status, no em-dash", () => {
    const msg = formatAlertMessage("apollo-bot", "down", "error");
    expect(msg).toContain("apollo-bot");
    expect(msg.toLowerCase()).toContain("down");
    expect(msg).toContain("error");
    expect(msg).not.toContain("—");
  });

  it("formats a recovery ping with the system name, no em-dash", () => {
    const msg = formatAlertMessage("pulse", "recovery", "up");
    expect(msg).toContain("pulse");
    expect(msg.toLowerCase()).toContain("recover");
    expect(msg).not.toContain("—");
  });
});
