import Link from "next/link";
import { LayoutGrid, List, Plus, Search } from "lucide-react";
import { ApiForm, Submit } from "@nws/shared/components/form";
import { Badge, Empty, PageHeader, Table } from "@/components/ui";
import { PageActions, PageGrid, Thumb } from "@/components/app/page-cards";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { PageCard } from "@nws/shared/lib/types";

export const metadata = { title: "Pages" };

type Query = { q?: string; status?: string; section?: string; sort?: string; view?: string; p?: string };
const STATUSES = [["", "All"], ["live", "On the website"], ["DRAFT", "Drafts"], ["SCHEDULED", "Scheduled"]] as const;
const SIZE = 24;

export default async function Pages({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await requireUser("pages.view");
  const query = await searchParams;
  const q = String(query.q ?? "").trim();
  const all = await api<PageCard[]>("/admin/pages");
  const matches = (p: PageCard, status: string | undefined) => !status || (status === "live" ? p.live : p.status === status);
  const searched = all.filter((p) => `${p.title} /${p.slug} ${p.section ?? ""}`.toLowerCase().includes(q.toLowerCase()) && (!query.section || (p.section ?? "Other") === query.section));
  const found = searched.filter((p) => matches(p, query.status))
    .sort((a, b) => (query.sort === "recent" ? b.updatedAt.localeCompare(a.updatedAt) : a.title.localeCompare(b.title)));
  const sections = [...new Set(all.map((p) => p.section ?? "Other"))].sort();
  const view = query.view === "list" ? "list" : "grid";
  const pages = Math.max(1, Math.ceil(found.length / SIZE));
  const current = Math.min(pages, Math.max(1, Math.floor(Number(query.p)) || 1));
  const shown = found.slice((current - 1) * SIZE, current * SIZE);
  const href = (change: Query) => {
    const next = Object.entries({ ...query, p: undefined, ...change }).filter((e): e is [string, string] => !!e[1]);
    return `/admin/pages${next.length ? `?${new URLSearchParams(next)}` : ""}`;
  };
  const canDelete = user.permissions.includes("pages.delete");
  const canEdit = user.permissions.includes("pages.edit") || user.permissions.includes("pages.create");

  return (
    <>
      <PageHeader title="Website pages" description="Every page of the website. Open one to change its words, photos and layout." />

      {canEdit && (
        <details className="panel mb-4 p-4">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold"><Plus size={15} aria-hidden />Make a new page</summary>
          <ApiForm path="/admin/pages" redirectTo="/admin/pages/:id" success="Page created." className="mt-4 grid gap-3 sm:grid-cols-4">
            <label><span className="label">Title</span><input className="input" name="title" required /></label>
            <label><span className="label">Web address (small letters and hyphens)</span><input className="input" name="slug" required pattern="[a-z0-9\-]+" /></label>
            <label><span className="label">Section</span><input className="input" name="section" list="sections" /><datalist id="sections">{sections.map((s) => <option key={s}>{s}</option>)}</datalist></label>
            <div className="self-end"><Submit>Create page</Submit></div>
          </ApiForm>
        </details>
      )}

      <div className="mb-3 flex flex-wrap gap-2">
        {STATUSES.map(([key, label]) => <Link key={key} href={href({ status: key })} aria-current={(query.status ?? "") === key ? "true" : undefined} className="chip">{label}<span>{searched.filter((p) => matches(p, key)).length}</span></Link>)}
      </div>
      <form className="mb-5 flex flex-wrap items-center gap-2" role="search">
        {query.status && <input type="hidden" name="status" value={query.status} />}
        {query.view && <input type="hidden" name="view" value={query.view} />}
        <span className="relative w-full sm:w-80"><Search size={14} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input pl-9" name="q" defaultValue={q} placeholder="Search by name or address" aria-label="Search pages" /></span>
        <select className="input w-44" name="section" defaultValue={query.section ?? ""} aria-label="Section"><option value="">All sections</option>{sections.map((s) => <option key={s}>{s}</option>)}</select>
        <select className="input w-44" name="sort" defaultValue={query.sort ?? ""} aria-label="Sort by"><option value="">Name, A to Z</option><option value="recent">Recently changed</option></select>
        <button className="btn-outline">Apply</button>
        {(q || query.section || query.sort || query.status) && <Link className="px-2 text-sm underline" href={view === "list" ? "/admin/pages?view=list" : "/admin/pages"}>Clear</Link>}
        <span className="ml-auto flex gap-1" role="group" aria-label="Layout">
          {([["grid", LayoutGrid], ["list", List]] as const).map(([key, Icon]) => <Link key={key} href={href({ view: key, p: String(current) })} aria-label={`${key === "grid" ? "Grid" : "List"} view`} aria-current={view === key ? "true" : undefined} className="chip rounded-lg p-2"><Icon size={15} aria-hidden /></Link>)}
        </span>
      </form>

      {!found.length ? <div className="panel"><Empty text="No page matches these filters."><Link className="btn-outline" href="/admin/pages">Show all pages</Link></Empty></div>
        : view === "grid" ? <PageGrid pages={shown} main="edit" canDelete={canDelete} />
        : (
          <div className="panel">
            <Table head={["Page", "Section", "Status", "Last changed", "By", ""]} rows={shown.map((p) => [
              <Link key="p" href={`/admin/pages/${p.id}`} className="flex items-center gap-3"><Thumb page={p} className="h-9 w-14 shrink-0 rounded-md" /><span><span className="block font-semibold">{p.title}</span><span className="block text-xs text-muted">/{p.slug === "home" ? "" : p.slug}</span></span></Link>,
              p.section ?? "Other", <Badge key="s" value={p.status} />, fmtDateTime(p.updatedAt), p.updatedBy ?? "—",
              <span key="a" className="flex justify-end"><PageActions page={p} canDelete={canDelete} /></span>,
            ])} />
          </div>
        )}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-5 flex items-center justify-center gap-3 text-sm">
          {current > 1 && <Link className="btn-outline" href={href({ p: String(current - 1) })}>Previous</Link>}
          <span className="text-muted">Page {current} of {pages}</span>
          {current < pages && <Link className="btn-outline" href={href({ p: String(current + 1) })}>Next</Link>}
        </nav>
      )}
    </>
  );
}
