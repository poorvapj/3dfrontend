import { Fragment } from "react";
import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { Badge, PageHeader, Table } from "@/components/ui";
import { GUIDE } from "@/lib/guide";
import { statusName } from "@/lib/names";
import { fmtDate, fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { Field, Options, ResourceMeta, Row } from "@nws/shared/lib/types";

type List = { meta: ResourceMeta; options: Options; rows: Row[]; total: number; page: number; pages: number };

function show(f: Field, v: unknown, options: Options) {
  if (v === null || v === undefined || v === "") return "—";
  if (f.type === "date") return fmtDate(v as string);
  if (f.type === "datetime") return fmtDateTime(v as string);
  if (f.type === "checkbox") return <Badge value={v ? "ACTIVE" : "HIDDEN"} text={v ? "Yes" : "No"} />;
  if (f.type === "relation") return options[f.name]?.find((o) => o.id === v)?.label ?? "—";
  if (f.type === "select") return <Badge value={String(v)} />;
  return String(v).slice(0, 120);
}

export default async function ResourceList({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const [{ resource }, query] = await Promise.all([params, searchParams]);
  const clean = Object.fromEntries(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])));
  const base = `/admin/r/${encodeURIComponent(resource)}`;
  const { meta, options, rows, total, page, pages } = await api<List>(`/admin/resources/${encodeURIComponent(resource)}?${new URLSearchParams(clean)}`);
  const columns = meta.fields.filter((f) => f.list);
  const filters = meta.fields.filter((f) => f.filter);
  const link = (p: number) => `${base}?${new URLSearchParams({ ...clean, page: String(p) })}`;
  const status = filters.find((f) => f.name === "status" && f.options);
  const byStatus = (value: string) => `${base}?${new URLSearchParams(Object.entries({ ...clean, status: value, page: "" }).filter((e) => e[1]))}`;
  const filtered = Object.keys(clean).some((k) => k !== "page");

  return (
    <>
      <PageHeader title={meta.title} description={GUIDE[resource]?.about}
        actions={<>
          {GUIDE[resource] && <a className="btn-outline" href={`${process.env.SITE_URL}${GUIDE[resource].view}`} target="_blank" rel="noreferrer">See it on the website</a>}
          {meta.exportable && <a className="btn-outline" href={`/api/v1/admin/resources/${encodeURIComponent(resource)}/export?${new URLSearchParams(clean)}`} download>Download CSV</a>}
          {meta.canCreate && <Link className="btn-primary" href={`${base}/new`}>+ Add {meta.singular}</Link>}
        </>} />
      {status && (
        <div className="tabs mb-3" role="group" aria-label="Quick status filter">
          {["", ...status.options!].map((o) => <Link key={o} href={byStatus(o)} aria-current={(query.status ?? "") === o ? "true" : undefined} className="chip">{o ? statusName(o) : "All"}</Link>)}
        </div>
      )}
      {(meta.searchable || meta.dated || filters.length > 0) && (
        <form className="panel mb-4 flex flex-wrap items-end gap-3 p-4" role="search">
          {meta.searchable && <label><span className="label">Search</span><input className="input w-56" name="q" defaultValue={query.q} /></label>}
          {filters.map((f) => (
            <label key={f.name}><span className="label">{f.label}</span>
              <select className="input w-44" name={f.name} defaultValue={query[f.name] ?? ""}>
                <option value="">All</option>
                {f.type === "relation" ? options[f.name].map((o) => <option key={o.id} value={o.id}>{o.label}</option>) : f.options!.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          ))}
          {meta.dated && (["from", "to"] as const).map((name) => (
            <label key={name}><span className="label">{name === "from" ? "From date" : "To date"}</span><input className="input" type="date" name={name} defaultValue={query[name]} /></label>
          ))}
          <button className="btn-outline">Apply</button>
          <Link href={base} className="px-2 py-2 text-sm underline">Clear</Link>
        </form>
      )}
      <p className="mb-2 text-sm text-muted">{total} {total === 1 ? "item" : "items"}</p>
      <div className="panel overflow-hidden">
        <Table head={[...columns.map((c) => c.label), ""]} empty={filtered ? "Nothing matches these filters." : `No ${meta.title.toLowerCase()} yet.`}
          rows={rows.map((row) => [
            ...columns.map((c) => show(c, row[c.name], options)),
            <span key="a" className="flex justify-end gap-2">
              {resource === "news" && row.status === "PUBLISHED" && <a className="row-action" href={`${process.env.SITE_URL}/news/${row.slug}`} target="_blank" rel="noreferrer" title="View" aria-label="View"><Eye size={16} aria-hidden /></a>}
              <Link className="row-action" href={`${base}/${encodeURIComponent(row.id)}`} title={meta.canEdit ? "Edit" : "Open"} aria-label={meta.canEdit ? "Edit" : "Open"}>{meta.canEdit ? <Pencil size={16} aria-hidden /> : <Eye size={16} aria-hidden />}</Link>
            </span>,
          ])} />
        {pages > 1 && (
          <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm">
            <span className="text-muted">Page {page} of {pages} · {total} items</span>
            <span className="flex flex-wrap items-center gap-1">
              {page > 1 && <Link className="btn-outline px-3 py-1.5 text-xs" href={link(page - 1)}>Previous</Link>}
              {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1).map((n, i, shown) => (
                <Fragment key={n}>
                  {i > 0 && n - shown[i - 1] > 1 && <span aria-hidden className="px-1 text-muted">…</span>}
                  <Link href={link(n)} aria-current={n === page ? "page" : undefined} aria-label={`Page ${n}`} className="grid size-8 place-items-center rounded-md border border-line text-xs font-medium aria-[current=page]:border-brand-dark aria-[current=page]:bg-brand-dark aria-[current=page]:text-white">{n}</Link>
                </Fragment>
              ))}
              {page < pages && <Link className="btn-outline px-3 py-1.5 text-xs" href={link(page + 1)}>Next</Link>}
            </span>
          </nav>
        )}
      </div>
    </>
  );
}
