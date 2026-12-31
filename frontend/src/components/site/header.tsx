"use client";
import Link from "@nws/shared/components/site-link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Mail, Menu, Phone, Plus, Search, X } from "lucide-react";
import type { Nav, SiteSettings } from "@nws/shared/lib/types";
import { SiteSearch } from "./search";

/** Photograph shown beside each mega menu. */
const FEATURE: Record<string, string> = {
  "/about": "neoteric-formation", "/academics": "group-study", "/facilities": "multipurpose-hall",
  "/beyond-academics": "annual-bollywood", "/admissions": "little-readers", "/news": "anchoring",
};
const Out = ({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) =>
  /\.pdf$/i.test(href) ? <a href={href} target="_blank" rel="noreferrer" className={className}>{children}</a> : <Link href={href} className={className}>{children}</Link>;

export function Header({ nav, s }: { nav: Nav; s: SiteSettings }) {
  const [open, setOpen] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  // On the homepage the header floats over the hero until the page is scrolled; opening a menu keeps it so.
  const home = path === "/" || path === "/welcome";
  const clear = home && !scrolled;
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setOpen(null); drawer.current?.close(); search.current?.close(); }, [path]); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const columns = (children: Nav["main"][number]["children"]) => [...new Set(children.map((c) => c.column ?? ""))];
  const phone = s.phone.split("·")[0].trim();
  const current = (href: string) => path === href || (href !== "/" && path.startsWith(`${href}/`));

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:bg-white focus:p-3">Skip to content</a>
      <aside aria-label="Announcement and contacts" className="bg-ink-deep text-xs text-white">
        <div className="shell flex h-10 items-center justify-between gap-6 whitespace-nowrap">
          <p className="flex min-w-0 items-center gap-2 font-semibold"><span aria-hidden className="size-1.5 shrink-0 rounded-full bg-brand" /><span className="truncate">{s.announcementBar || s.tagline}</span></p>
          <ul className="flex items-center gap-5 text-white/80">
            {phone && <li className="max-md:hidden"><a href={`tel:${phone.replace(/\s/g, "")}`} className="flex items-center gap-1.5 hover:text-white"><Phone size={12} aria-hidden />{phone}</a></li>}
            {s.email && <li className="max-lg:hidden"><a href={`mailto:${s.email}`} className="flex items-center gap-1.5 hover:text-white"><Mail size={12} aria-hidden />{s.email}</a></li>}
            {nav.utility.map((i) => <li key={i.id} className="max-sm:hidden"><Out href={i.href} className="hover:text-white">{i.label}</Out></li>)}
          </ul>
        </div>
      </aside>

      <header data-clear={clear} className={`sticky top-0 z-40 border-b transition-colors duration-300 ${home ? "-mb-[81px]" : ""} ${clear ? "border-white/20 bg-gradient-to-b from-ink-deep/75 to-transparent text-white" : "border-line bg-white/97"}`} onMouseLeave={() => setOpen(null)}>
        <div className="shell flex h-20 items-center justify-between gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-3 xl:shrink-0">
            <span className={`grid size-14 shrink-0 place-items-center rounded-full ${clear ? "bg-white" : ""}`}><Image src="/logo.png" alt="" width={clear ? 44 : 56} height={clear ? 44 : 56} priority /></span>
            <span className="min-w-0">
              <span className="display block text-base font-semibold leading-tight sm:truncate sm:text-nowrap! sm:text-xl sm:leading-none">{s.schoolName}</span>
              <span className="mt-1 block truncate text-[0.6rem] uppercase tracking-[0.16em] opacity-80 sm:text-[0.68rem] sm:tracking-[0.2em]">Gwalior · ICSE &amp; ISC</span>
            </span>
          </Link>
          <nav aria-label="Main" className="hidden h-full items-stretch xl:flex">
            {nav.main.map((item) => {
              const active = current(item.href) || item.children.some((c) => current(c.href));
              const look = `flex cursor-pointer items-center gap-1 whitespace-nowrap border-b-[3px] px-2 text-[0.76rem] font-medium transition-colors ${open === item.id || active ? "border-brand" : "border-transparent opacity-80 hover:opacity-100"}`;
              return item.children.length ? (
                <button key={item.id} type="button" aria-expanded={open === item.id} onMouseEnter={() => setOpen(item.id)} onClick={() => setOpen(open === item.id ? null : item.id)} className={look}>
                  {item.label}<ChevronDown size={13} aria-hidden className={open === item.id ? "rotate-180" : ""} />
                </button>
              ) : <Link key={item.id} href={item.href} onMouseEnter={() => setOpen(null)} className={look}>{item.label}</Link>;
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" className={`grid size-11 cursor-pointer place-items-center border ${clear ? "border-white/40" : "border-line"}`} aria-label="Search the site" aria-haspopup="dialog" onClick={() => search.current?.showModal()}><Search size={18} /></button>
            <Link href="/apply" className="btn-primary px-5 py-3 max-sm:hidden">Apply now</Link>
            <button type="button" className="grid size-11 cursor-pointer place-items-center border border-current/25 xl:hidden" aria-label="Menu" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}><Menu size={20} /></button>
          </div>
        </div>

        {nav.main.filter((i) => i.id === open && i.children.length).map((item) => (
          <div key={item.id} className="absolute left-1/2 top-full hidden -translate-x-1/2 xl:block">
            <div className="page-enter flex w-max overflow-hidden rounded-b-2xl border-t-[3px] border-brand bg-ink-deep/65 text-white backdrop-blur-xl shadow-[0_30px_60px_-20px_rgb(12_20_56/0.35)]">
              <Link href={item.href} className="group relative block min-h-60 w-60 overflow-hidden bg-ink">
                <Image src={`/school/${FEATURE[item.href] ?? "students-panda"}.webp`} alt="" fill sizes="15rem" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink-deep/95 via-ink-deep/25 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <span className="display block text-2xl">{item.label}</span>
                  <span className="mt-2 flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.18em]">Overview<ArrowRight size={13} aria-hidden className="transition-transform group-hover:translate-x-1" /></span>
                </span>
              </Link>
              <div className="flex gap-4 p-5">
                {columns(item.children).map((col) => (
                  <div key={col} className="w-60">
                    {col && <p className="mb-2 px-3 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-white/70">{col}</p>}
                    <ul>
                      {item.children.filter((c) => (c.column ?? "") === col).map((c) => (
                        <li key={c.id}>
                          <Link href={c.href} aria-current={current(c.href) ? "page" : undefined} className="group/link flex min-h-11 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm hover:bg-white/15 aria-[current=page]:bg-white/20">
                            {c.label}<ArrowRight size={14} aria-hidden className="shrink-0 -translate-x-1 opacity-0 transition group-hover/link:translate-x-0 group-hover/link:opacity-100" />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </header>

      <SiteSearch ref={search} nav={nav} />

      <dialog ref={drawer} aria-label="Menu" onClick={(e) => e.target === e.currentTarget && drawer.current?.close()}
        className="drawer m-0 ml-auto h-dvh max-h-none w-[min(26rem,100vw)] bg-ink-deep p-0 text-white backdrop:bg-ink-deep/60">
        <div className="flex min-h-full flex-col">
          <div className="flex items-center justify-between border-b border-white/15 px-6 py-4">
            <p className="display text-2xl">Menu</p>
            <button type="button" onClick={() => drawer.current?.close()} aria-label="Close menu" className="grid size-11 cursor-pointer place-items-center border border-white/25"><X size={20} /></button>
          </div>
          <nav aria-label="Mobile" className="flex-1 px-6">
            {nav.main.map((item) => item.children.length ? (
              <details key={item.id} name="mobile-menu" className="group border-b border-white/15">
                <summary className="display flex cursor-pointer list-none items-center justify-between py-4 text-2xl [&::-webkit-details-marker]:hidden">{item.label}<Plus size={18} aria-hidden className="text-brand transition-transform group-open:rotate-45" /></summary>
                <ul className="space-y-1 pb-6 text-sm text-white/80">
                  {!item.children.some((c) => c.href === item.href) && <li><Link href={item.href} onClick={() => drawer.current?.close()} className="inline-flex min-h-11 items-center">Overview</Link></li>}
                  {item.children.map((c) => <li key={c.id}><Link href={c.href} onClick={() => drawer.current?.close()} className="inline-flex min-h-11 items-center">{c.label}</Link></li>)}
                </ul>
              </details>
            ) : <Link key={item.id} href={item.href} onClick={() => drawer.current?.close()} className="display block border-b border-white/15 py-4 text-2xl">{item.label}</Link>)}
          </nav>
          <div className="space-y-4 p-6">
            <Link href="/apply" className="btn-primary w-full py-3.5">Apply for admission</Link>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/70">{nav.utility.map((i) => <li key={i.id}><Out href={i.href}>{i.label}</Out></li>)}</ul>
          </div>
        </div>
      </dialog>
    </>
  );
}
