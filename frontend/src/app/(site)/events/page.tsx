import { Breadcrumbs } from "@/lib/breadcrumbs";
import { fmtDateTime } from "@nws/shared/lib/format";
import { publicApi } from "@nws/shared/lib/server-api";
import type { SchoolEvent } from "@nws/shared/lib/types";

export const metadata = { description: "School events and the calendar of Neoteric World School, Gwalior.", title: "Events & Calendar", alternates: { canonical: "/events" } };

export default async function Events() {
  const events = await publicApi<SchoolEvent[]>("/public/events");
  const months = Map.groupBy(events, (e) => new Date(e.startsAt).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" }));
  return (
    <div className="shell py-16" data-still>{/* a list to look things up in: shown at once */}
      <Breadcrumbs title="Events & Calendar" path="/events" />
      <h1 className="display text-4xl sm:text-6xl">Events & Calendar</h1>
      {!events.length && <p className="mt-8 text-muted">No upcoming events have been published.</p>}
      {[...months].map(([month, list]) => (
        <section key={month} className="mt-10">
          <h2 className="display border-b-2 border-ink pb-2 text-2xl">{month}</h2>
          <ul className="divide-y divide-line">
            {list.map((e) => (
              <li key={e.id} className="grid gap-2 py-5 md:grid-cols-[14rem_1fr]">
                <p className="text-sm font-semibold text-brand-dark">{fmtDateTime(e.startsAt)}</p>
                <div><h3 className="display text-xl">{e.title}</h3><p className="text-sm text-muted">{e.category}{e.location && ` · ${e.location}`}</p><p className="mt-1">{e.description}</p></div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
