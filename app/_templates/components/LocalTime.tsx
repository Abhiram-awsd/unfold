"use client";

import { useSyncExternalStore } from "react";

function subscribeMinute(cb: () => void) {
  let t = 0;
  const arm = () => { t = window.setTimeout(() => { cb(); arm(); }, 60_000 - (Date.now() % 60_000) + 50); };
  arm();
  return () => clearTimeout(t);
}
const minuteNow = () => Math.floor(Date.now() / 60_000);
const onServer = () => 0;

function offsetMinutes(zone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(at);
  const n = (t: string) => Number(parts.find(p => p.type === t)?.value);
  return Math.round((Date.UTC(n("year"), n("month") - 1, n("day"), n("hour"), n("minute")) - at.getTime()) / 60_000);
}

/** "IST", "PST", "CET"…: the first locale with a real abbreviation wins, else "UTC+5:30". */
function zoneAbbr(zone: string, at: Date): string {
  let fallback = "";
  for (const locale of ["en-US", "en-IN", "en-GB", "en-AU"]) {
    const name = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "short" }).formatToParts(at).find(p => p.type === "timeZoneName")?.value ?? "";
    if (name && !/^(GMT|UTC)/.test(name)) return name;
    fallback ||= name.replace(/^GMT/, "UTC");
  }
  return fallback;
}

function gap(minutes: number): string {
  if (Math.abs(minutes) < 1) return "same time as you";
  const h = Math.floor(Math.abs(minutes) / 60), m = Math.abs(minutes) % 60;
  return `${h ? `${h}h` : ""}${h && m ? " " : ""}${m ? `${m}m` : ""} ${minutes > 0 ? "ahead of" : "behind"} you`;
}

/**
 * The owner's local time ("16:10 IST"), ticking each minute; with `compare`, also how far it is from the visitor.
 * Renders an empty placeholder on the server, because the time depends on the visitor's clock.
 * Find the zone with zoneFor(location) from lib/timezone.ts. Class hooks: .lt-zone, .lt-gap, .lt-blink.
 */
export function LocalTime({ zone, compare = false, className }: { zone: string; compare?: boolean; className?: string }) {
  const minute = useSyncExternalStore(subscribeMinute, minuteNow, onServer);
  if (!minute) return <span className={className} aria-hidden="true">--:--</span>;
  const now = new Date(minute * 60_000);
  const [hh, mm] = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now).split(":");
  const abbr = zoneAbbr(zone, now);
  return (
    <span className={className}>
      <time dateTime={now.toISOString()}>{hh}<span className="lt-blink">:</span>{mm}</time>
      {abbr && <span className="lt-zone"> {abbr}</span>}
      {compare && <span className="lt-gap"> · {gap(offsetMinutes(zone, now) + now.getTimezoneOffset())}</span>}
    </span>
  );
}
