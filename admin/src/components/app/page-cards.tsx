import Link from "next/link";
import { Eye, ExternalLink, History, MoreHorizontal, PanelsTopLeft, PenLine, Trash2 } from "lucide-react";
import { ApiButton } from "@nws/shared/components/form";
import { Badge } from "@/components/ui";
import { fmtDateTime } from "@nws/shared/lib/format";
import type { PageCard } from "@nws/shared/lib/types";

const address = (p: PageCard) => `/${p.slug === "home" ? "" : p.slug}`;

export function Thumb({ page, className }: { page: PageCard; className: string }) {
  return page.thumb
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={page.thumb} alt="" loading="lazy" className={`object-cover ${className}`} />
    : <span aria-hidden className={`grid place-items-center bg-gradient-to-br from-paper to-line font-semibold text-muted ${className}`}>{page.title.charAt(0)}</span>;
}

export function PageActions({ page, canDelete }: { page: PageCard; canDelete?: boolean }) {
  return (
    <details data-menu className="relative">
      <summary className="grid size-8 cursor-pointer list-none place-items-center rounded-lg border border-line bg-white hover:bg-paper" aria-label={`More actions for ${page.title}`}><MoreHorizontal size={15} aria-hidden /></summary>
      <div className="menu w-52">
        <Link className="menu-item" href={`/admin/pages/${page.id}`}><PenLine size={14} aria-hidden />Edit words and photos</Link>
        <Link className="menu-item" href={`/admin/builder/${page.id}`}><PanelsTopLeft size={14} aria-hidden />Open visual builder</Link>
        <Link className="menu-item" href={`/preview/${page.id}`} target="_blank"><Eye size={14} aria-hidden />Preview draft</Link>
        <Link className="menu-item" href={`/admin/versions?tab=timeline&page=${page.id}`}><History size={14} aria-hidden />Version history</Link>
        {page.live && <a className="menu-item" href={`${process.env.SITE_URL}${address(page)}`} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden />View on website</a>}
        {canDelete && page.slug !== "home" && (
          <div className="mt-1 border-t border-line pt-1 [&>span]:block">
            <ApiButton path={`/admin/pages/${page.id}`} method="DELETE" className="menu-item text-red-700" label={<><Trash2 size={14} aria-hidden />Delete page</>}
              confirm={`Delete "${page.title}" for good? Its drafts and version history go too, and this cannot be undone.`} />
          </div>
        )}
      </div>
    </details>
  );
}

export function PageGrid({ pages, main, canDelete }: { pages: PageCard[]; main: "edit" | "builder"; canDelete?: boolean }) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {pages.map((p) => (
        <li key={p.id} className="panel group flex flex-col has-[details[open]]:relative has-[details[open]]:z-20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div className="relative">
            <Link href={main === "builder" ? `/admin/builder/${p.id}` : `/admin/pages/${p.id}`} tabIndex={-1} aria-hidden className="block overflow-hidden rounded-t-xl">
              <Thumb page={p} className="aspect-[2/1] w-full text-2xl" />
            </Link>
            <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-white shadow-sm"><Badge value={p.status} /></span>
          </div>
          <div className="min-w-0 flex-1 px-3 py-2.5">
            <h2 className="break-words text-sm font-bold" title={p.title}>{p.title}</h2>
            <p className="truncate text-xs text-muted">{address(p)}</p>
            <p className="mt-1 truncate text-xs text-muted" title={`Changed ${fmtDateTime(p.updatedAt)}${p.updatedBy ? ` by ${p.updatedBy}` : ""}`}>{p.section ?? "Other"} · {fmtDateTime(p.updatedAt)}</p>
          </div>
          <div className="flex items-center gap-2 border-t border-dashed border-line px-3 py-2">
            {main === "builder"
              ? <Link className="card-action" href={`/admin/builder/${p.id}`}><PanelsTopLeft size={14} aria-hidden />Open builder</Link>
              : <Link className="card-action" href={`/admin/pages/${p.id}`}><PenLine size={14} aria-hidden />Edit</Link>}
            <PageActions page={p} canDelete={canDelete} />
          </div>
        </li>
      ))}
    </ul>
  );
}
