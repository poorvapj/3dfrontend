import Link from "next/link";
import { CalendarDays, CalendarPlus, CheckCheck, FileText, Globe, ImagePlus, Inbox, Megaphone, Newspaper, PenLine, Trophy } from "lucide-react";
import { Empty, PageHeader, Panel } from "@/components/ui";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { Overview } from "@nws/shared/lib/types";
import { greeting } from "@/lib/names";

const ACTIONS = [
  { title: "Add news or a notice", href: "/admin/r/news/new", icon: Newspaper, needs: "news.create", tint: "bg-blue-600" },
  { title: "Add an event", href: "/admin/r/events/new", icon: CalendarPlus, needs: "events.create", tint: "bg-emerald-600" },
  { title: "Upload photos", href: "/admin/media", icon: ImagePlus, needs: "media.upload", tint: "bg-violet-600" },
  { title: "Add an achievement", href: "/admin/r/achievements/new", icon: Trophy, needs: "achievements.create", tint: "bg-amber-600" },
  { title: "Change a page", href: "/admin/pages", icon: FileText, needs: "pages.edit", tint: "bg-ink" },
  { title: "Change the admission popup", href: "/admin/banners", icon: Megaphone, needs: "settings.edit", tint: "bg-brand-dark" },
];

const More = ({ href, text }: { href: string; text: string }) => <Link href={href} className="text-xs font-semibold text-muted hover:text-ink">{text} →</Link>;

export default async function Page() {
  const user = await requireUser("dashboard.view");
  const d = await api<Overview>("/admin/overview");
  const can = (p: string) => user.permissions.includes(p);
  // Today's figures, each shown only to people who can open what it counts.
  const figures = [
    { label: "Waiting for approval", value: d.waiting.length, href: "#approvals", icon: CheckCheck, tint: "text-amber-500", show: can("pages.view") },
    { label: "New admission enquiries", value: d.counts.enquiries, href: "/admin/r/enquiries?status=NEW", icon: Inbox, tint: "text-brand", show: can("enquiries.view") },
    { label: "Pages live", value: d.counts.pages, href: "/admin/pages", icon: Globe, tint: "text-blue-500", show: can("pages.view") },
    { label: "Events coming up", value: d.counts.events, href: "/admin/r/events", icon: CalendarDays, tint: "text-green-500", show: can("events.view") },
  ].filter((f) => f.show);
  const actions = ACTIONS.filter((a) => can(a.needs));

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.name}`}
        description={d.latest[0] ? `Last published: ${d.latest[0].page}, ${fmtDateTime(d.latest[0].publishedAt)}.` : "Here is how the website stands today."}
        actions={<>
          <a className="btn-outline" href={process.env.SITE_URL} target="_blank" rel="noreferrer">View website</a>
          {can("pages.edit") && <Link className="btn-primary" href="/admin/pages"><PenLine size={15} aria-hidden />Edit a page</Link>}
        </>} />

      {figures.length > 0 && (
        <ul className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {figures.map((f) => (
            <li key={f.label}>
              <Link href={f.href} className="panel group flex h-full items-center gap-3 p-4 transition-colors hover:border-brand">
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg bg-current/10 ${f.tint}`}><f.icon size={20} aria-hidden /></span>
                <span className="min-w-0"><span className="block text-xs font-semibold text-muted">{f.label}</span><span className="block text-xl font-bold tabular-nums">{f.value}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {actions.length > 0 && (
        <section aria-labelledby="quick" className="mb-6">
          <h2 id="quick" className="mb-3 text-sm font-semibold">Quick actions</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
            {actions.map((a) => (
              <li key={a.href}>
                <Link href={a.href} className="panel group flex h-full flex-col items-center gap-3 p-4 text-center text-sm font-medium transition hover:shadow-lg">
                  <span className={`grid size-12 place-items-center rounded-lg text-white transition group-hover:scale-110 ${a.tint}`}><a.icon size={22} aria-hidden /></span>{a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-x-6 xl:grid-cols-2">
        <div className="min-w-0">
          <div id="approvals" className="scroll-mt-20">
            <Panel title="Waiting for your approval" flush>
              {d.waiting.length ? (
                <ul className="divide-y divide-line">{d.waiting.map((w) => <li key={w.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"><span><Link className="font-semibold hover:underline" href={`/admin/pages/${w.id}`}>{w.title}</Link><span className="block text-xs text-muted">{w.by} · {fmtDateTime(w.at)}</span></span><Link className="btn-outline px-3 py-1 text-xs" href={`/admin/pages/${w.id}`}>Review</Link></li>)}</ul>
              ) : <p className="px-4 py-5 text-sm text-muted">Nothing is waiting for approval.</p>}
            </Panel>
          </div>
          <Panel title="Recent edits" actions={<More href="/admin/versions?tab=timeline" text="Version history" />} flush>
            {d.recent.length ? (
              <ul className="divide-y divide-line">{d.recent.slice(0, 4).map((r) => <li key={r.id} className="px-4 py-3 text-sm"><p><b className="font-semibold">{r.page.title}</b> · {r.note}</p><p className="text-xs text-muted">{r.createdBy} · {fmtDateTime(r.createdAt)}</p></li>)}</ul>
            ) : <Empty text="No changes yet." />}
          </Panel>
        </div>

        <div className="min-w-0">
          <Panel title="Coming up" actions={<More href="/admin/versions/calendar" text="Calendar" />} flush>
            {d.upcoming.length ? <ul className="divide-y divide-line">{d.upcoming.map((u) => <li key={u.id} className="px-4 py-3 text-sm"><Link className="font-semibold hover:underline" href={`/admin/versions/${u.revisionId}`}>{u.page}</Link><span className="block text-xs text-muted">{fmtDateTime(u.runAt)} · {u.createdBy}</span></li>)}</ul> : <p className="px-4 py-5 text-sm text-muted">Nothing is scheduled.</p>}
          </Panel>
          <Panel title="Latest published" flush>
            {d.latest.length ? <ul className="divide-y divide-line">{d.latest.map((u) => <li key={u.id} className="px-4 py-3 text-sm"><Link className="font-semibold hover:underline" href={`/admin/versions/${u.revisionId}`}>{u.page}</Link><span className="block text-xs text-muted">{fmtDateTime(u.publishedAt)} · {u.createdBy}</span></li>)}</ul> : <p className="px-4 py-5 text-sm text-muted">Nothing has been published since version history began.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
