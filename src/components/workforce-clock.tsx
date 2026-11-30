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
  const [zoneKey, setZoneKey] = useState<ZoneKey>("pst");
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setZoneKey(readStoredZone());
  }, []);

  // Ticks on the second so the displayed time never drifts stale.
  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  function changeZone(next: ZoneKey) {
    setZoneKey(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* zone choice just won't persist across reloads */
    }
  }

  const zone = ZONES.find((z) => z.key === zoneKey) ?? ZONES[0];
  const time = now.toLocaleTimeString("en-US", {
    timeZone: zone.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  return (
    <div className="hidden items-center gap-1.5 rounded-full border bg-muted/40 pl-2.5 pr-1 py-1 text-sm md:flex">
      <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="font-mono tabular-nums whitespace-nowrap">{time}</span>
      <Select value={zoneKey} onValueChange={(v) => changeZone(v as ZoneKey)}>
        <SelectTrigger
          className="h-6 w-auto gap-1 border-none bg-transparent px-1.5 text-xs font-medium shadow-none focus-visible:ring-0"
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
