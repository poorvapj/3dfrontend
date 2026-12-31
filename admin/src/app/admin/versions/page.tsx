import Link from "next/link";
import { ApiButton } from "@nws/shared/components/form";
import { PageHeader, Panel, Table } from "@/components/ui";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { ReleaseRow, VersionOverview, VersionRow } from "@nws/shared/lib/types";
import { Status, STATUS_OPTIONS, Tabs } from "./shared";

const FILTERS = ["page", "version", "author", "status", "from", "to", "kind", "state"] as const;
type Query = Partial<Record<(typeof FILTERS)[number] | "tab" | "p", string>>;

const open = (revisionId: string, label: React.ReactNode) => <Link className="font-semibold underline underline-offset-2" href={`/admin/versions/${revisionId}`}>{label}</Link>;
const stamp = (at: string, by: string) => <><span className="whitespace-nowrap">{fmtDateTime(at)}</span><span className="block text-xs text-muted">{by}</span></>;

export default async function Versions({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await requireUser("versions.view");
  const query = await searchParams;
  const tab = query.tab === "timeline" || query.tab === "schedules" ? query.tab : "pages";
  const chosen = new URLSearchParams(FILTERS.flatMap((k) => (query[k] ? [[k, query[k]!]] : [])));
  const params = new URLSearchParams(chosen);
  if (query.p) params.set("p", query.p);
  const data = await api<VersionOverview>(`/admin/versions?${params}`);
  const canPublish = user.permissions.includes("versions.schedule");

  const releaseRows = (rows: ReleaseRow[], actions: boolean) => rows.map((r) => [
    r.page,
    open(r.revisionId, r.version ? `v${r.version}` : "View"),
    <Status key="s" value={r.status === "PENDING" ? "SCHEDULED" : r.status} />,
    <span key="w" className="whitespace-nowrap">{fmtDateTime(r.runAt)}</span>,
    r.publishedAt ? <span key="p" className="whitespace-nowrap">{fmtDateTime(r.publishedAt)}</span> : "—",
    <span key="b">{r.createdBy}{r.updatedBy && r.updatedBy !== r.createdBy ? <span className="block text-xs text-muted">last changed by {r.updatedBy}</span> : null}{r.lastError ? <span className="block text-xs text-red-800">{r.status === "PENDING" ? `Retrying (${r.attempts}): ` : ""}{r.lastError}</span> : null}</span>,
    actions && canPublish ? <span key="a" className="flex flex-wrap gap-2">{open(r.revisionId, "Change time")}<ApiButton path={`/admin/versions/releases/${r.id}/cancel`} label="Cancel" confirm={`Cancel the scheduled publication of ${r.page}?`} /></span> : "",
  ]);
  const releaseHead = ["Page", "Version", "Status", "Scheduled for (IST)", "Published at (IST)", "By", ""];

  const versionRows = (rows: VersionRow[]) => rows.map((v) => [
    v.page,
    <span key="v" className="whitespace-nowrap">{open(v.revisionId, `v${v.version}`)}{v.live && <span className="ml-1 text-xs font-semibold text-emerald-800">● Live</span>}</span>,
    <Status key="s" value={v.status} />,
    stamp(v.createdAt, v.createdBy),
    stamp(v.modifiedAt, v.modifiedBy),
    v.scheduledAt ? fmtDateTime(v.scheduledAt) : "—",
    v.publishedAt ? fmtDateTime(v.publishedAt) : "—",
  ]);

  const last = Math.max(1, Math.ceil(data.total / data.size));
  const turn = (p: number) => `/admin/versions?${new URLSearchParams({ tab: "timeline", ...Object.fromEntries(chosen), p: String(p) })}`;

  return (
    <>
      <PageHeader title="Versions & schedule" description="Which version of each page is live, what changed, and what is due to publish. All times are India time (IST)." />
      <Tabs active={tab} />

      {tab === "pages" && (
        <>
          <Panel title={`Website pages (${data.pages.length})`} flush>
            <Table head={["Page", "Live now", "Published at", "Latest version", "Latest edit", "Next publication"]} rows={data.pages.map((p) => [
              <Link key="p" href={`/admin/versions?tab=timeline&page=${p.id}`} className="underline underline-offset-2">{p.title}<span className="block text-xs text-muted">/{p.slug === "home" ? "" : p.slug}</span></Link>,
              p.live ? <span key="l" className="whitespace-nowrap">{open(p.live.revisionId, `v${p.live.version}`)} <Status value="PUBLISHED" /></span> : <span key="l" className="text-muted">Not live</span>,
              p.live?.publishedAt ? fmtDateTime(p.live.publishedAt) : "—",
              p.latest ? <span key="v" className="whitespace-nowrap">{open(p.latest.revisionId, `v${p.latest.version}`)} <Status value={p.latest.status} /></span> : "—",
              p.latest ? stamp(p.latest.modifiedAt, p.latest.modifiedBy) : "—",
              p.next?.scheduledAt ? <span key="n">{open(p.next.revisionId, `v${p.next.version}`)}<span className="block whitespace-nowrap text-xs">{fmtDateTime(p.next.scheduledAt)}</span></span> : "—",
            ])} />
          </Panel>
          <p className="text-sm text-muted">The News and Events pages are built from individual <Link className="underline" href="/admin/r/news">news items</Link> and <Link className="underline" href="/admin/r/events">events</Link>. Those show in the calendar but do not keep versions.</p>
        </>
      )}

      {tab === "timeline" && (
        <>
          <form method="get" action="/admin/versions" className="panel mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <input type="hidden" name="tab" value="timeline" />
            <label><span className="label">Page</span><select className="input" name="page" defaultValue={query.page ?? ""}><option value="">All pages</option>{data.pages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
            <label><span className="label">Version number</span><input className="input" name="version" inputMode="numeric" defaultValue={query.version ?? ""} placeholder="e.g. 3" /></label>
            <label><span className="label">Author or editor</span><select className="input" name="author" defaultValue={query.author ?? ""}><option value="">Anyone</option>{data.authors.map((a) => <option key={a}>{a}</option>)}</select></label>
            <label><span className="label">Status</span><select className="input" name="status" defaultValue={query.status ?? ""}><option value="">Any status</option>{STATUS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label><span className="label">From date</span><input className="input" type="date" name="from" defaultValue={query.from ?? ""} /></label>
            <label><span className="label">To date</span><input className="input" type="date" name="to" defaultValue={query.to ?? ""} /></label>
            <label><span className="label">Scheduled or published</span><select className="input" name="kind" defaultValue={query.kind ?? ""}><option value="">Both</option><option value="scheduled">Has a schedule</option><option value="published">Has been published</option></select></label>
            <label><span className="label">Current or archived</span><select className="input" name="state" defaultValue={query.state ?? ""}><option value="">Both</option><option value="current">Current</option><option value="archived">Archived</option></select></label>
            <div className="col-span-full flex gap-2"><button className="btn-primary" type="submit">Apply filters</button><Link className="btn-outline" href="/admin/versions?tab=timeline">Clear</Link></div>
          </form>
          <Panel title={`Versions (${data.total})`} flush>
            <Table head={["Page", "Version", "Status", "Created", "Last modified", "Scheduled for", "Published at"]} rows={versionRows(data.timeline)} empty="No versions match these filters." />
          </Panel>
          {last > 1 && (
            <nav aria-label="Pages of results" className="flex items-center gap-3 text-sm">
              {data.pageNumber > 1 && <Link className="btn-outline" href={turn(data.pageNumber - 1)}>Newer</Link>}
              <span>Page {data.pageNumber} of {last}</span>
              {data.pageNumber < last && <Link className="btn-outline" href={turn(data.pageNumber + 1)}>Older</Link>}
            </nav>
          )}
        </>
      )}

      {tab === "schedules" && (
        <>
          <Panel title="Upcoming pages" flush><Table head={releaseHead} rows={releaseRows(data.upcoming, true)} empty="No page is scheduled." /></Panel>
          <Panel title="Upcoming news and events" flush>
            <Table head={["Title", "Type", "Status", "Shows on website (IST)"]} empty="No news or event is scheduled." rows={data.items.map((i) => [
              <Link key="t" className="font-semibold underline underline-offset-2" href={`/admin/r/${i.kind}/${i.id}`}>{i.title}</Link>,
              i.kind === "news" ? "News" : "Event",
              i.willPublish ? <Status key="s" value="SCHEDULED" /> : <span key="s" className="text-xs font-semibold text-red-800">Will not show: open it and set Status to PUBLISHED</span>,
              <span key="w" className="whitespace-nowrap">{fmtDateTime(i.at)}</span>,
            ])} />
          </Panel>
          <Panel title="Failed and cancelled" flush><Table head={releaseHead} rows={releaseRows(data.problems, false)} empty="No failed or cancelled schedules." /></Panel>
          <Panel title="Previously published" flush><Table head={releaseHead} rows={releaseRows(data.published, false)} empty="Nothing has been published since version history began." /></Panel>
        </>
      )}
    </>
  );
}
