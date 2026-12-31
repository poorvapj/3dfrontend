"use client";
// Find a page by name. It searches the menus, so whatever the admin panel adds there is found here.
import Link from "@nws/shared/components/site-link";
import { useState, type RefObject } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import type { Nav } from "@nws/shared/lib/types";

const POPULAR = ["/apply", "/fee-structure", "/school-calendar", "/books-and-uniforms", "/cafeteria", "/contact"];

export function SiteSearch({ ref, nav }: { ref: RefObject<HTMLDialogElement | null>; nav: Nav }) {
  const [query, setQuery] = useState("");
  const all = [...nav.main.flatMap((m) => [...m.children.map((c) => ({ ...c, section: m.label })), { ...m, section: "" }]), ...nav.utility.map((u) => ({ ...u, section: "" }))];
  const pages = all.filter((p, i) => !/\.pdf$|^\/login/.test(p.href) && all.findIndex((q) => q.href === p.href) === i);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = words.length ? pages.filter((p) => words.every((w) => `${p.label} ${p.section}`.toLowerCase().includes(w))).slice(0, 8) : [];
  const popular = POPULAR.map((href) => pages.find((p) => p.href === href) ?? (href === "/apply" ? { id: href, href, label: "Apply Online", section: "Admissions" } : undefined)).filter((p) => !!p);
  const close = () => ref.current?.close();

  return (
    <dialog ref={ref} aria-label="Search the site" onClose={() => setQuery("")} onClick={(e) => e.target === e.currentTarget && close()}
      className="page-enter mx-auto mt-[8vh] w-[min(46rem,94vw)] bg-white p-0 text-ink shadow-2xl backdrop:bg-ink-deep/80">
      <div className="flex items-center gap-4 border-b-2 border-brand px-6 py-4">
        <Search size={22} aria-hidden className="shrink-0 text-muted" />
        <input autoFocus type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="What are you looking for?" aria-label="Search pages" className="display min-w-0 flex-1 bg-transparent text-2xl outline-none" />
        <button type="button" onClick={close} aria-label="Close search" className="grid size-10 shrink-0 cursor-pointer place-items-center"><X size={20} /></button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-6" aria-live="polite">
        <p className="eyebrow mb-3">{words.length ? `${results.length} ${results.length === 1 ? "page" : "pages"}` : "Popular"}</p>
        {words.length > 0 && !results.length && <p className="text-sm text-muted">No page matches that. Try another word, or <Link href="/contact" onClick={close} className="underline">contact the school</Link>.</p>}
        <ul className="divide-y divide-line">
          {(words.length ? results : popular).map((p) => (
            <li key={p.href}>
              <Link href={p.href} onClick={close} className="group flex items-center justify-between gap-4 py-3">
                <span className="display text-xl">{p.label}</span>
                <span className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-muted">{p.section}<ArrowUpRight size={16} aria-hidden className="text-brand" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
