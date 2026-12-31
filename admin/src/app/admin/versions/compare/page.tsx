import Link from "next/link";
import { Blocks } from "@nws/shared/components/blocks";
import { PageHeader, Panel, Table } from "@/components/ui";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, getLayout, requireUser } from "@nws/shared/lib/server-api";
import type { VersionDetail } from "@nws/shared/lib/types";
import { Status } from "../shared";

export const metadata = { title: "Compare versions" };

/** Every piece of text and picture address in the content, in page order. */
function words(value: unknown, out: string[] = [], key = ""): string[] {
  if (typeof value === "string") { if (value.trim() && !["id", "type", "tone", "source"].includes(key)) out.push(value.trim()); }
  else if (Array.isArray(value)) value.forEach((v) => words(v, out, key));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) if (!["feed", "style"].includes(k)) words(v, out, k);
  return out;
}
/** What `list` holds that `other` does not, counting repeats. */
function only(list: string[], other: string[]) {
  const spare = new Map<string, number>();
  for (const w of other) spare.set(w, (spare.get(w) ?? 0) + 1);
  return list.filter((w) => { const n = spare.get(w) ?? 0; spare.set(w, n - 1); return n <= 0; });
}

export default async function Compare({ searchParams }: { searchParams: Promise<{ a?: string; b?: string }> }) {
  await requireUser("versions.view");
  const { a = "", b = "" } = await searchParams;
  const get = (id: string) => api<VersionDetail>(`/admin/versions/${encodeURIComponent(id)}`);
  const [one, two, { settings }] = await Promise.all([get(a), get(b), getLayout()]);
  // Older on the left, whichever way they were chosen.
  const [left, right] = one.version <= two.version ? [one, two] : [two, one];
  if (left.pageId !== right.pageId) return <p className="panel p-6 text-sm">Choose two versions of the same page.</p>;
  const before = words(left.preview), after = words(right.preview);
  const removed = only(before, after), added = only(after, before);
  const link = (x: string, y: string) => `/admin/versions/compare?a=${x}&b=${y}`;

  return (
    <>
      <PageHeader title={`${left.title} — version ${left.version} and ${right.version}`} description="Words and pictures that differ are listed first; both versions are shown below."
        actions={<Link className="btn-outline" href={`/admin/versions/${right.revisionId}`}>Back to version {right.version}</Link>} />
      <div className="panel mb-6 flex flex-wrap items-center gap-2 p-3 text-sm">
        <span className="text-xs font-semibold text-muted">Compare version {right.version} with</span>
        {right.versions.filter((v) => v.version !== right.version).map((v) => <Link key={v.version} className="chip" aria-current={v.version === left.version ? "true" : undefined} href={link(v.revisionId, right.revisionId)}>v{v.version}</Link>)}
      </div>
      <div className="grid gap-x-6 lg:grid-cols-2">
        <Panel title={`Only in version ${left.version} (removed)`} flush><Table head={["Text or picture"]} empty="Nothing was removed." rows={removed.map((w) => [<span key="w" className="block break-all rounded bg-red-50 px-2 py-1 text-red-900">{w}</span>])} /></Panel>
        <Panel title={`Only in version ${right.version} (added)`} flush><Table head={["Text or picture"]} empty="Nothing was added." rows={added.map((w) => [<span key="w" className="block break-all rounded bg-emerald-50 px-2 py-1 text-emerald-900">{w}</span>])} /></Panel>
      </div>
      {!removed.length && !added.length && <p className="mb-6 text-sm text-muted">The words and pictures are the same. Any difference is in the order, layout or style.</p>}
      <div className="grid gap-x-6 xl:grid-cols-2">
        {[left, right].map((v) => (
          <Panel key={v.version} title={`Version ${v.version} · ${fmtDateTime(v.modifiedAt)}`} actions={<Status value={v.status} />} flush>
            <div inert data-site className="max-h-[36rem] overflow-auto [zoom:0.6]"><Blocks content={v.preview} settings={settings} /></div>
          </Panel>
        ))}
      </div>
    </>
  );
}
