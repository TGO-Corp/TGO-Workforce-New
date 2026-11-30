// Tiny external store backing the brief "adjusting time zone" loading cover
// shown from the header clock (see components/timezone-switch-overlay.tsx) —
// same shape as lib/role-switch.ts, just a shorter-lived, lighter-weight
// loading moment since there's no real permission reload behind it, just the
// dashboard's relative dates ("3d ago", "in 2d") being worth re-settling
// against the newly selected zone.

import { useSyncExternalStore } from "react";

export type TimezoneSwitchPhase = "idle" | "active" | "closing";

export type TimezoneSwitchState = {
  phase: TimezoneSwitchPhase;
  label: string | null;
  durationMs: number;
};

export const TIMEZONE_SWITCH_MS = 1100;
export const TIMEZONE_SWITCH_REDUCED_MS = 350;
export const TIMEZONE_SWITCH_CLOSE_MS = 300;

const IDLE: TimezoneSwitchState = { phase: "idle", label: null, durationMs: 0 };

let state: TimezoneSwitchState = IDLE;
let closeTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: TimezoneSwitchState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function beginTimezoneSwitch(label: string, durationMs: number) {
  if (closeTimer) clearTimeout(closeTimer);
  set({ phase: "active", label, durationMs });
}

export function endTimezoneSwitch() {
  if (state.phase === "idle") return;
  if (closeTimer) clearTimeout(closeTimer);
  set({ ...state, phase: "closing" });
  closeTimer = setTimeout(() => set(IDLE), TIMEZONE_SWITCH_CLOSE_MS);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTimezoneSwitch(): TimezoneSwitchState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => IDLE,
  );
}
