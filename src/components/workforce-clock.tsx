// Live clock in the global header, switchable between the offices' time
// zones — PST (TGO's base), Colombia (CO Medellin hub), and Manila (PH
// Eastwood hub) — so anyone glancing at the header knows what time it is
// for whichever team they're about to reach out to.
import { useEffect, useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock } from "lucide-react";
import {
  beginTimezoneSwitch,
  endTimezoneSwitch,
  TIMEZONE_SWITCH_MS,
  TIMEZONE_SWITCH_REDUCED_MS,
} from "@/lib/timezone-switch";
import { useCurrentAccount } from "@/lib/session";

const ZONES = [
  { key: "pst", label: "PST", timeZone: "America/Los_Angeles" },
  { key: "co", label: "Colombia", timeZone: "America/Bogota" },
  { key: "ph", label: "Manila", timeZone: "Asia/Manila" },
] as const;

type ZoneKey = (typeof ZONES)[number]["key"];

const STORAGE_KEY = "tgo-clock-timezone";

function readStoredZone(): ZoneKey {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (ZONES.some((z) => z.key === stored)) return stored as ZoneKey;
  } catch {
    /* fall through to default */
  }
  return "pst";
}

export function WorkforceClock() {
  const { data: account } = useCurrentAccount();
  const animate = account?.animations_enabled ?? true;
  const [zoneKey, setZoneKey] = useState<ZoneKey>("pst");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setZoneKey(readStoredZone());
  }, []);

  // Display is minute-resolution, so a 15s tick is plenty to stay fresh
  // without re-rendering the header every second.
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(interval);
  }, []);

  function changeZone(next: ZoneKey) {
    if (next === zoneKey) return;
    setZoneKey(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* zone choice just won't persist across reloads */
    }
    // The dashboard's relative dates ("3d ago", "in 2d") and every other
    // on-screen timestamp read off this zone once it changes — same kind of
    // whole-page recompute as a role switch, so it gets the same brief,
    // deliberate loading cover instead of those numbers silently jumping.
    const nextLabel = ZONES.find((z) => z.key === next)?.label ?? next;
    const duration = animate ? TIMEZONE_SWITCH_MS : TIMEZONE_SWITCH_REDUCED_MS;
    beginTimezoneSwitch(nextLabel, duration);
    window.setTimeout(() => endTimezoneSwitch(), duration);
  }

  const zone = ZONES.find((z) => z.key === zoneKey) ?? ZONES[0];
  const time = now.toLocaleTimeString("en-US", {
    timeZone: zone.timeZone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return (
    <div className="flex shrink-0 items-center gap-1 rounded-full border bg-muted/40 py-1 pl-2 pr-0.5 text-xs sm:gap-1.5 sm:pl-2.5 sm:pr-1 sm:text-sm">
      <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="font-mono tabular-nums whitespace-nowrap">{time}</span>
      <Select value={zoneKey} onValueChange={(v) => changeZone(v as ZoneKey)}>
        <SelectTrigger
          className="h-6 w-auto gap-1 border-none bg-transparent px-1 text-[11px] font-medium shadow-none focus-visible:ring-0 sm:px-1.5 sm:text-xs"
          aria-label="Time zone"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {ZONES.map((z) => (
            <SelectItem key={z.key} value={z.key}>
              {z.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
