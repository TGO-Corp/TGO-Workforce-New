// Small centered loading modal shown for a beat after picking a new time
// zone in the header clock — same visual language as RoleSwitchOverlay (a
// re-render-worthy moment deserves a deliberate loading screen rather than
// the dashboard's relative dates silently reshuffling), just shorter, since
// nothing here actually reloads from the server.

import { useEffect, useState } from "react";
import { Globe } from "lucide-react";

import { useCurrentAccount } from "@/lib/session";
import { TIMEZONE_SWITCH_CLOSE_MS, useTimezoneSwitch } from "@/lib/timezone-switch";

const STEPS = ["Adjusting clocks", "Recalculating timestamps", "Syncing dashboard"];

export function TimezoneSwitchOverlay() {
  const { phase, label, durationMs } = useTimezoneSwitch();
  const { data: account } = useCurrentAccount();
  const animate = account?.animations_enabled ?? true;
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);

  const active = phase !== "idle";

  useEffect(() => {
    if (phase === "idle") {
      setStarted(false);
      setStep(0);
      return;
    }
    if (phase !== "active") return;
    const frame = requestAnimationFrame(() => setStarted(true));
    const interval = window.setInterval(
      () => setStep((current) => Math.min(current + 1, STEPS.length - 1)),
      Math.max(250, durationMs / STEPS.length),
    );
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(interval);
    };
  }, [phase, durationMs]);

  if (!active || !label) return null;

  const closing = phase === "closing";

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 px-4"
      style={{
        opacity: closing ? 0 : 1,
        transition: `opacity ${TIMEZONE_SWITCH_CLOSE_MS}ms ease-out`,
      }}
    >
      <div
        className="flex w-full max-w-[20rem] flex-col items-center gap-4 rounded-2xl border border-white/10 px-7 py-7 text-center text-white shadow-2xl"
        style={{
          background: "linear-gradient(160deg, #1e4761 0%, #183445 55%, #112936 100%)",
          transform: closing ? "scale(0.96)" : "scale(1)",
          transition: `transform ${TIMEZONE_SWITCH_CLOSE_MS}ms ease-out`,
        }}
        role="status"
        aria-live="polite"
        aria-label={`Switching to ${label} time`}
      >
        <div className="relative flex h-14 w-14 items-center justify-center">
          <svg
            viewBox="0 0 128 128"
            className={`absolute inset-0 h-full w-full ${animate ? "animate-spin" : ""}`}
            style={
              animate ? { animationDuration: "6s", animationTimingFunction: "linear" } : undefined
            }
            aria-hidden="true"
          >
            <circle
              cx="64"
              cy="64"
              r="58"
              fill="none"
              stroke="#fff"
              strokeOpacity="0.22"
              strokeWidth="3"
              strokeDasharray="1.5 7"
              strokeLinecap="round"
            />
          </svg>
          <Globe className={`h-6 w-6 text-white ${animate ? "animate-pulse" : ""}`} />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-base font-semibold tracking-tight">Switching to {label} time</h2>
          <div className="relative h-5 w-full">
            {STEPS.map((text, i) => (
              <p
                key={text}
                className="absolute inset-0 text-sm text-white/70"
                style={{
                  opacity: i === step ? 1 : 0,
                  transition: animate ? "opacity 250ms ease" : "none",
                }}
              >
                {text}…
              </p>
            ))}
          </div>
        </div>

        <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full w-full origin-left rounded-full bg-[#72b360]"
            style={{
              transform: closing ? "scaleX(1)" : started ? "scaleX(0.94)" : "scaleX(0)",
              transition: closing
                ? "transform 200ms ease-out"
                : `transform ${durationMs}ms cubic-bezier(0.3, 0.05, 0.25, 1)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
