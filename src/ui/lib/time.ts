/** Dates, said as a person would. */
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31536000],
  ["month", 2592000],
  ["week", 604800],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "3 hours ago" for a date like 2026-12-26T09:00:00Z. Any other text (the demo's own words) comes back as it is. */
export function when(at: string, now = Date.now()): string {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(at)) return at;
  const seconds = Math.round((Date.parse(at) - now) / 1000);
  const [unit, size] = UNITS.find(([, s]) => Math.abs(seconds) >= s) ?? ["second", 0];
  return size === 0 ? "just now" : relative.format(Math.round(seconds / size), unit);
}
