import { addMinutes, format } from "date-fns";
import { fromZonedTime, toZonedTime } from "date-fns-tz";

/** All storage is UTC; all display is Asia/Kolkata (spec §4). */
export const TZ = "Asia/Kolkata";

/** A UTC Date -> wall-clock Date in IST (for display math like positioning). */
export function toIST(utc: Date | string): Date {
  return toZonedTime(typeof utc === "string" ? new Date(utc) : utc, TZ);
}

/** IST wall-clock components -> the correct UTC instant. */
export function istToUtc(
  dateISO: string, // yyyy-MM-dd
  timeHHmm: string, // HH:mm (24h)
): Date {
  return fromZonedTime(`${dateISO}T${timeHHmm}:00`, TZ);
}

export function endsAt(startsAt: Date | string, durationMin: number): Date {
  return addMinutes(typeof startsAt === "string" ? new Date(startsAt) : startsAt, durationMin);
}

/** "3:30–5:00 PM" compact range in IST. */
export function formatTimeRange(startsAt: Date | string, durationMin: number): string {
  const s = toIST(startsAt);
  const e = toIST(endsAt(startsAt, durationMin));
  const sameMeridiem = format(s, "a") === format(e, "a");
  const left = sameMeridiem ? format(s, "h:mm") : format(s, "h:mm a");
  const right = format(e, "h:mm a");
  return `${left}–${right}`;
}

export function formatDateIST(d: Date | string, fmt = "EEE d MMM"): string {
  return format(toIST(d), fmt);
}

export function formatTimeIST(d: Date | string, fmt = "h:mm a"): string {
  return format(toIST(d), fmt);
}

/** yyyy-MM-dd of an instant in IST — used as the calendar "day bucket". */
export function istDateKey(d: Date | string): string {
  return format(toIST(d), "yyyy-MM-dd");
}

export function istTimeValue(d: Date | string): string {
  return format(toIST(d), "HH:mm");
}

/** Minutes since IST midnight — used for vertical positioning in the week grid. */
export function minutesIntoDayIST(d: Date | string): number {
  const z = toIST(d);
  return z.getHours() * 60 + z.getMinutes();
}
