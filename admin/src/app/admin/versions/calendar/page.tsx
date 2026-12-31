import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { CalendarItem } from "@nws/shared/lib/types";
import { indiaDay, indiaFromNow, indiaInput, Status, Tabs } from "../shared";

type View = "day" | "week" | "month";
// Calendar dates are handled as plain "YYYY-MM-DD" text, so no time zone can shift them.
const date = (s: string) => new Date(`${s}T00:00:00Z`);
const text = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => text(new Date(date(s).getTime() + n * 86_400_000));
const addMonths = (s: string, n: number) => { const d = date(s); return text(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1))); };
const monday = (s: string) => addDays(s, -((date(s).getUTCDay() + 6) % 7));
const say = (s: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(date(s));

export default async function Calendar({ searchParams }: { searchParams: Promise<{ view?: string; date?: string }> }) {
  const user = await requireUser("versions.view");
  const canAdd = user.permissions.includes("events.create");
  const query = await searchParams;
  const view: View = query.view === "day" || query.view === "week" ? query.view : "month";
  const today = indiaFromNow().slice(0, 10);
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(query.date ?? "") && !Number.isNaN(date(query.date!).getTime()) ? query.date! : today;

  const month = anchor.slice(0, 7);
  const from = view === "day" ? anchor : view === "week" ? monday(anchor) : monday(`${month}-01`);
  const to = view === "day" ? anchor : view === "week" ? addDays(from, 6) : addDays(monday(addDays(addMonths(anchor, 1), -1)), 6);
  const days: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);

  const items = await api<CalendarItem[]>(`/admin/versions/calendar?from=${from}&to=${to}`);
  const on = (d: string) => items.filter((i) => indiaDay(i.at) === d);
  const link = (v: View, d: string) => `/admin/versions/calendar?view=${v}&date=${d}`;
  const step = (n: number) => (view === "day" ? addDays(anchor, n) : view === "week" ? addDays(anchor, 7 * n) : addMonths(anchor, n));
  const add = (d: string) => `/admin/r/events/new?date=${d}`;
  const heading = view === "day" ? say(anchor, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : view === "week" ? `${say(from, { day: "numeric", month: "short" })} – ${say(to, { day: "numeric", month: "short", year: "numeric" })}` : say(anchor, { month: "long", year: "numeric" });

  const entry = (i: CalendarItem, small: boolean) => {
    const href = i.revisionId ? `/admin/versions/${i.revisionId}` : `/admin/r/${i.kind === "news" ? "news" : "events"}/${i.itemId}`;
    return (
      <li key={`${i.kind}-${i.itemId}-${i.at}`}>
        <Link href={href} className="block rounded-sm border border-line bg-paper px-2 py-1 text-xs hover:border-ink/40">
          <span className="font-semibold tabular-nums">{indiaInput(i.at).slice(11)}</span> {i.title}
          <span className="block text-muted">{i.kind === "page" ? `Page${i.version ? ` · v${i.version}` : ""}` : i.kind === "news" ? "News item" : "Event"}</span>
          {!small || i.status !== "PUBLISHED" ? <Status value={i.status} /> : null}
        </Link>
      </li>
    );
  };

  return (
    <>
      <PageHeader title="Calendar" description="Events on the day they happen, and pages and news on the day they publish. Times are India time (IST)."
        actions={canAdd ? <Link className="btn-primary" href={add(anchor)}>+ Add event</Link> : undefined} />
      <Tabs active="calendar" />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(["day", "week", "month"] as const).map((v) => <Link key={v} href={link(v, anchor)} aria-current={view === v ? "true" : undefined} className={view === v ? "btn-primary" : "btn-outline"}>{v === "day" ? "Daily" : v === "week" ? "Weekly" : "Monthly"}</Link>)}
        <span className="mx-2 hidden h-6 border-l border-line sm:block" />
        <Link className="btn-outline" href={link(view, step(-1))}>← Previous</Link>
        <Link className="btn-outline" href={link(view, today)}>Today</Link>
        <Link className="btn-outline" href={link(view, step(1))}>Next →</Link>
        <h2 className="display ml-auto text-xl">{heading}</h2>
      </div>

      {view === "day" ? (
        <div className="panel p-4">{on(anchor).length ? <ul className="space-y-2">{on(anchor).map((i) => entry(i, false))}</ul> : <p className="text-sm text-muted">Nothing on this day.</p>}{canAdd && <Link className="btn-outline mt-3 inline-block" href={add(anchor)}>+ Add event on this day</Link>}</div>
      ) : (
        <div className="panel overflow-x-auto">
          <ol className="grid min-w-[52rem] grid-cols-7">
            {days.map((d) => (
              <li key={d} className={`border-b border-r border-line p-2 ${view === "week" ? "min-h-64" : "min-h-28"} ${view === "month" && !d.startsWith(month) ? "bg-slate-50" : ""}`}>
                {canAdd && <Link href={add(d)} aria-label={`Add event on ${say(d, { day: "numeric", month: "long" })}`} className="float-right rounded-sm border border-line px-1.5 text-sm leading-5 text-muted hover:border-ink/40 hover:text-ink">+</Link>}
                <Link href={link("day", d)} className={`mb-1 inline-block text-xs font-semibold ${d === today ? "rounded-full bg-brand-dark px-2 py-0.5 text-white" : "text-muted"}`}>{say(d, { weekday: "short", day: "numeric" })}</Link>
                <ul className="space-y-1">{on(d).map((i) => entry(i, view === "month"))}</ul>
              </li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}
