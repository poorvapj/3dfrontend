export const inr = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);

const TZ = "Asia/Kolkata";
type When = Date | string | null | undefined;
export const fmtDate = (d: When) =>
  d ? new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: TZ }).format(new Date(d)) : "—";
export const fmtDateTime = (d: When) =>
  d ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }).format(new Date(d)) : "—";

/** Today's calendar date in India as a UTC-midnight Date (matches @db.Date columns). */
export const today = (now = new Date()) =>
  new Date(new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now) + "T00:00:00Z");
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
