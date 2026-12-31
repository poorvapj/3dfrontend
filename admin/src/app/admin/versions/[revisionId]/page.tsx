import Link from "next/link";
import { Blocks } from "@nws/shared/components/blocks";
import { ApiButton, ApiForm, Submit } from "@nws/shared/components/form";
import { PageHeader, Panel, Table } from "@/components/ui";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, getLayout, requireUser } from "@nws/shared/lib/server-api";
import type { VersionDetail } from "@nws/shared/lib/types";
import { indiaFromNow, indiaInput, Status, Tabs } from "../shared";

export default async function Version({ params }: { params: Promise<{ revisionId: string }> }) {
  const user = await requireUser("versions.view");
  const revisionId = encodeURIComponent((await params).revisionId);
  const [v, { settings }] = await Promise.all([api<VersionDetail>(`/admin/versions/${revisionId}`), getLayout()]);
  const canPublish = user.permissions.includes("pages.publish");
  const canSchedule = user.permissions.includes("versions.schedule");
  const soon = indiaFromNow(5 * 60_000);
  const warning = v.otherSchedule ? ` The publication of version ${v.otherSchedule.version ?? "?"} scheduled for ${fmtDateTime(v.otherSchedule.runAt)} will be cancelled.` : "";
  const facts: [string, React.ReactNode][] = [
    ["Created", `${fmtDateTime(v.createdAt)} by ${v.createdBy}`],
    ["Last modified", `${fmtDateTime(v.modifiedAt)} by ${v.modifiedBy}`],
    ["Scheduled for", v.scheduledAt ? fmtDateTime(v.scheduledAt) : "—"],
    ["Actually published", v.publishedAt ? fmtDateTime(v.publishedAt) : "—"],
    ["On the website now", v.live ? "Yes, this is the live version" : "No"],
  ];

  return (
    <>
      <PageHeader title={`${v.title} — version ${v.version}`} description={`/${v.slug === "home" ? "" : v.slug}`}
        actions={<><Status value={v.status} />
          {v.versions.length > 1 && <Link className="btn-outline" href={`/admin/versions/compare?a=${(v.versions.find((o) => o.version < v.version) ?? v.versions.find((o) => o.version !== v.version))!.revisionId}&b=${v.revisionId}`}>Compare</Link>}
          {user.permissions.includes("versions.restore") && <ApiButton path={`/admin/pages/revisions/${v.revisionId}/restore`} label="Restore as draft" confirm={`Replace the draft of ${v.title} with version ${v.version}? The website does not change until you publish.`} />}
          <Link className="btn-outline" href={`/admin/pages/${v.pageId}`}>Open page editor</Link></>} />
      <Tabs active="timeline" />

      <dl className="panel mb-6 grid gap-4 p-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
        {facts.map(([term, value]) => <div key={term}><dt className="label">{term}</dt><dd>{value}</dd></div>)}
      </dl>

      {(canPublish || canSchedule) && (
        <Panel title="Publishing">
          <div className="flex flex-wrap items-end gap-4">
            {v.releaseId ? canSchedule && (
              <>
                <ApiForm path={`/admin/versions/releases/${v.releaseId}/reschedule`} className="flex flex-wrap items-end gap-2">
                  <label><span className="label">Change the time (IST)</span><input key={v.scheduledAt} className="input" type="datetime-local" name="publishAt" required min={soon} defaultValue={indiaInput(v.scheduledAt!)} /></label>
                  <Submit className="btn-outline">Change time</Submit>
                </ApiForm>
                <ApiButton path={`/admin/versions/releases/${v.releaseId}/cancel`} label="Cancel schedule" confirm="Cancel this scheduled publication?" />
              </>
            ) : canSchedule && canPublish && (
              <ApiForm path={`/admin/versions/${v.revisionId}/schedule`} className="flex flex-wrap items-end gap-2">
                <label><span className="label">Publish on (IST)</span><input className="input" type="datetime-local" name="publishAt" required min={soon} /></label>
                <Submit className="btn-outline" confirm={v.otherSchedule ? `Schedule this version instead?${warning}` : undefined}>Schedule</Submit>
              </ApiForm>
            )}
            {canPublish && (!v.live || v.releaseId) && <ApiButton path={`/admin/versions/${v.revisionId}/publish`} label="Publish now" className="btn-primary" confirm={`Make version ${v.version} of ${v.title} live now?${warning}`} />}
          </div>
          {v.otherSchedule && <p className="mt-3 text-sm text-amber-800">Version {v.otherSchedule.version ?? "?"} of this page is scheduled for {fmtDateTime(v.otherSchedule.runAt)}. A page has one schedule at a time.</p>}
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="What happened to this version" flush>
          <Table head={["When", "Change", "By"]} rows={[...v.entries].reverse().map((e) => [fmtDateTime(e.updatedAt ?? e.createdAt), e.note, e.createdBy])} />
        </Panel>
        <Panel title="Publications of this version" flush>
          <Table head={["Status", "Scheduled for", "Published at", "By"]} empty="Never scheduled or published." rows={v.releases.map((r) => [
            <Status key="s" value={r.status === "PENDING" ? "SCHEDULED" : r.status} />,
            r.kind === "SCHEDULED" ? fmtDateTime(r.runAt) : "Published at once",
            r.publishedAt ? fmtDateTime(r.publishedAt) : "—",
            <span key="b">{r.createdBy}{r.lastError ? <span className="block text-xs text-red-800">{r.lastError}</span> : null}</span>,
          ])} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="All versions of this page">
          <ul className="flex flex-wrap gap-2">
            {v.versions.map((o) => <li key={o.version}><Link href={`/admin/versions/${o.revisionId}`} aria-current={o.version === v.version ? "page" : undefined} className={`inline-flex items-center gap-2 rounded-sm border px-2 py-1 text-sm ${o.version === v.version ? "border-ink" : "border-line"}`}>v{o.version} <Status value={o.status} /></Link></li>)}
          </ul>
        </Panel>
        <Panel title="Activity log for this page" flush>
          <div className="max-h-72 overflow-y-auto">
            <Table head={["When", "Action", "By"]} rows={v.activity.map((a) => [fmtDateTime(a.at), a.action.replaceAll("_", " ").toLowerCase(), a.userName])} />
          </div>
        </Panel>
      </div>

      <Panel title={`Preview of version ${v.version}`} flush>
        <div inert data-site className="max-h-[40rem] overflow-auto"><Blocks content={v.preview} settings={settings} /></div>
      </Panel>
    </>
  );
}
