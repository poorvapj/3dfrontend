"use client";
// The frame around every admin screen: sidebar, top bar, breadcrumbs, search and keyboard shortcuts.
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronRight, ExternalLink, Keyboard, Menu, Moon, Sun, PanelLeftClose, PanelLeftOpen, Search, X } from "lucide-react";
import { Feedback } from "./feedback";
import { NavIcon, NavLinks, useCurrentLink, type NavGroup } from "./nav-links";
import { Palette, type Command } from "./palette";

const SHORTCUTS = [["Ctrl / ⌘ + K", "Search"], ["G then D", "Dashboard"], ["G then P", "Pages"], ["G then M", "Media library"], ["G then V", "Version history"], ["G then E", "Enquiries"], ["[", "Show or hide the sidebar"], ["?", "This list"]];
const GO: Record<string, string> = { d: "/admin", p: "/admin/pages", m: "/admin/media", v: "/admin/versions?tab=timeline", e: "/admin/r/enquiries" };

// Whether the sidebar is narrow is remembered in the browser.
const KEY = "nws-admin-narrow";
const watch = (tell: () => void) => { window.addEventListener(KEY, tell); return () => window.removeEventListener(KEY, tell); };
const isNarrow = () => localStorage.getItem(KEY) === "1";
const toggleNarrow = () => { localStorage.setItem(KEY, isNarrow() ? "0" : "1"); window.dispatchEvent(new Event(KEY)); };

const toggleTheme = () => localStorage.setItem("nws-admin-theme", document.documentElement.classList.toggle("dark") ? "dark" : "light");

/** The four screens used most, within reach of a thumb, and the full menu. */
const BOTTOM = ["/admin", "/admin/pages", "/admin/r/news", "/admin/r/enquiries"];
function BottomNav({ groups, more }: { groups: NavGroup[]; more: () => void }) {
  const links = groups.flatMap((g) => g.links);
  const current = useCurrentLink(links);
  const item = "flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2 text-[0.65rem] font-medium";
  return (
    <nav aria-label="Quick links" className="no-print fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      {BOTTOM.map((href) => links.find((l) => l.href === href)).filter((l) => l !== undefined).map((l) => (
        <Link key={l.href} href={l.href} aria-current={current === l ? "page" : undefined} className={`${item} text-muted aria-[current=page]:text-brand-dark`}>
          <NavIcon name={l.icon} size={20} /><span className="max-w-full truncate px-1">{l.label.split(" ")[0]}</span>
        </Link>
      ))}
      <button type="button" className={`${item} text-muted`} onClick={more}><Menu size={20} aria-hidden />More</button>
    </nav>
  );
}

function Crumbs({ groups, names }: { groups: NavGroup[]; names: Record<string, string> }) {
  const path = usePathname();
  const current = useCurrentLink(groups.flatMap((g) => g.links));
  const group = groups.find((g) => current && g.links.includes(current));
  const last = path.split("/").pop()!;
  const here = current && path !== current.href.split("?")[0] ? names[last] ?? (last === "new" ? "Add" : last === "compare" ? "Compare" : last === "calendar" ? "Calendar" : "Details") : null;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
      <ol className="flex items-center gap-1.5 truncate text-xs text-muted">
        {group && <li className="hidden sm:block">{group.title}</li>}
        {current && <><ChevronRight size={13} aria-hidden className="hidden sm:block" /><li>{here ? <Link href={current.href} className="hover:text-ink">{current.label}</Link> : <span aria-current="page" className="font-semibold text-ink">{current.label}</span>}</li></>}
        {here && <><ChevronRight size={13} aria-hidden /><li aria-current="page" className="truncate font-semibold text-ink">{here}</li></>}
      </ol>
    </nav>
  );
}

export function Frame({ title, groups, commands, names, canSearchRecords, siteUrl, actions, children }: {
  title: string; groups: NavGroup[]; commands: Command[]; names: Record<string, string>; canSearchRecords: boolean; siteUrl: string; actions: React.ReactNode; children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const narrow = useSyncExternalStore(watch, isNarrow, () => false);
  const [drawer, setDrawer] = useState<string>();
  const [searching, setSearching] = useState(false);
  const help = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLElement>(null);
  const goKey = useRef(0);
  // The page builder is a workspace of its own and covers the whole window.
  const workspace = /^\/admin\/builder\/[^/]+$/.test(path);
  const open = drawer === path; // moving to another screen closes it

  useEffect(() => {
    if (workspace) return;
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearching((s) => !s); return; }
      const t = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || document.querySelector("dialog[open]")) return;
      if (e.key === "?") help.current?.showModal();
      else if (e.key === "[") toggleNarrow();
      else if (e.key === "g") goKey.current = Date.now();
      else if (GO[e.key] && Date.now() - goKey.current < 1200) { goKey.current = 0; router.push(GO[e.key]); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [router, workspace]);

  // The menus in the top bar close on a click elsewhere or Escape; Escape closes the phone menu too.
  useEffect(() => {
    const shut = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof KeyboardEvent) setDrawer(undefined);
      for (const d of document.querySelectorAll<HTMLDetailsElement>("details[data-menu][open]"))
        if (e instanceof KeyboardEvent || !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener("click", shut);
    document.addEventListener("keydown", shut);
    return () => { document.removeEventListener("click", shut); document.removeEventListener("keydown", shut); };
  }, []);

  if (workspace) return <>{children}<Feedback /></>;

  const brand = (small: boolean) => (
    <Link href="/admin" className={`flex h-14 items-center gap-2.5 border-b border-dashed border-white/15 ${small ? "justify-center" : "px-4"}`}>
      <span className="grid size-9 place-items-center rounded-full border border-line bg-white"><Image src="/logo.png" alt="" width={28} height={28} /></span>
      {!small && <span className="leading-tight"><span className="block text-sm font-bold">Neoteric</span><span className="block text-[0.7rem] text-slate-300">{title}</span></span>}
    </Link>
  );
  const siteLink = (small: boolean) => (
    <a href={siteUrl} target="_blank" rel="noreferrer" title={small ? "View public website" : undefined} aria-label={small ? "View public website" : undefined}
      className={`mx-3 mb-3 flex items-center gap-2.5 rounded-lg border border-white/20 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 ${small ? "justify-center" : "px-3"}`}><ExternalLink size={15} aria-hidden />{!small && "View public website"}</a>
  );

  return (
    <div data-admin className={`min-h-screen bg-paper lg:grid ${narrow ? "lg:grid-cols-[4rem_minmax(0,1fr)]" : "lg:grid-cols-[14.5rem_minmax(0,1fr)]"}`}>
      <aside className="no-print sticky top-0 hidden h-screen flex-col bg-[#1f2a44] text-white lg:flex">
        {brand(narrow)}
        <div className="menu-scroll flex-1 overflow-y-auto pt-4"><Suspense><NavLinks groups={groups} narrow={narrow} /></Suspense></div>
        {siteLink(narrow)}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-ink-deep/40" onClick={() => setDrawer(undefined)} />
          <aside className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col bg-[#1f2a44] text-white shadow-2xl">
            <div className="relative">{brand(false)}<button type="button" aria-label="Close menu" className="absolute right-2 top-2.5 p-2" onClick={() => setDrawer(undefined)}><X size={18} /></button></div>
            <div className="menu-scroll flex-1 overflow-y-auto pt-4" onClick={(e) => (e.target as HTMLElement).closest("a") && setDrawer(undefined)}><Suspense><NavLinks groups={groups} /></Suspense></div>
            {siteLink(false)}
          </aside>
        </div>
      )}

      <div className="min-w-0">
        <header ref={top} className="no-print sticky top-0 z-30 flex h-16 items-center gap-2 bg-paper/90 px-3 text-sm backdrop-blur-md sm:gap-3 sm:px-6">
          <button type="button" className="p-2 lg:hidden" aria-label="Menu" onClick={() => setDrawer(path)}><Menu size={19} /></button>
          <button type="button" className="hidden p-1.5 text-muted hover:text-ink lg:block" aria-label={narrow ? "Show sidebar" : "Hide sidebar"} title={narrow ? "Show sidebar ([)" : "Hide sidebar ([)"} onClick={toggleNarrow}>{narrow ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
          <Suspense fallback={<span className="flex-1" />}><Crumbs groups={groups} names={names} /></Suspense>
          <button type="button" onClick={() => setSearching(true)} aria-label="Search" className="flex items-center gap-2 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-muted hover:border-muted md:w-64"><Search size={14} aria-hidden /><span className="hidden flex-1 text-left md:block">Search…</span><kbd className="hidden md:block">Ctrl K</kbd></button>
          <button type="button" className="hidden p-1.5 text-muted hover:text-ink sm:block" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" onClick={() => help.current?.showModal()}><Keyboard size={17} /></button>
          <button type="button" className="p-1.5 text-muted hover:text-ink" aria-label="Switch light or dark mode" title="Light / dark mode" onClick={toggleTheme}><Moon size={17} aria-hidden className="dark:hidden" /><Sun size={17} aria-hidden className="hidden dark:block" /></button>
          {actions}
        </header>
        <main className="mx-auto max-w-[90rem] p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8">{children}</main>
      </div>

      <Suspense><BottomNav groups={groups} more={() => setDrawer(path)} /></Suspense>

      <Palette open={searching} onClose={() => setSearching(false)} commands={commands} canSearchRecords={canSearchRecords} />
      <dialog ref={help} onClick={(e) => e.target === e.currentTarget && help.current?.close()} aria-label="Keyboard shortcuts" className="m-auto w-[min(24rem,92vw)] rounded-lg p-6 text-ink shadow-2xl backdrop:bg-ink-deep/50">
        <h2 className="mb-3 font-semibold">Keyboard shortcuts</h2>
        <dl className="space-y-2 text-sm">{SHORTCUTS.map(([k, what]) => <div key={k} className="flex justify-between gap-4"><dt className="text-ink-soft">{what}</dt><dd><kbd>{k}</kbd></dd></div>)}</dl>
        <button type="button" className="btn-outline mt-5 w-full" onClick={() => help.current?.close()}>Close</button>
      </dialog>
      <Feedback />
    </div>
  );
}
