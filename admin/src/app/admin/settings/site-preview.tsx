"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { GripVertical, Mail, Phone } from "lucide-react";
import { send } from "@nws/shared/lib/client-api";
import type { Nav, SiteSettings } from "@nws/shared/lib/types";

type Key = "announcementBar" | "schoolName" | "tagline" | "address" | "phone" | "email" | "officeHours" | "mapQuery" | "footerNote";

const BOX = "w-full min-w-0 rounded-md border border-dashed border-current/30 bg-transparent px-2 py-1.5 placeholder:text-current/50 hover:border-brand focus:border-solid focus:border-brand focus:outline-2 focus:outline-brand/40";
const Title = ({ children }: { children: string }) => (
  <>
    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">{children}</p>
    <span aria-hidden className="mx-auto mt-3 mb-5 block h-[3px] w-20 bg-brand" />
  </>
);
const MenuLink = () => <Link href="/admin/r/navigation" className="text-xs font-semibold text-brand-dark underline">Change menu links</Link>;

const toast = (text: string) => window.dispatchEvent(new CustomEvent("nws:toast", { detail: text }));
const COLUMNS = ["contact", "logo", "links"];

/** Drag with a mouse or a finger, or use the arrow keys. The new order is saved when let go. */
function Sortable({ group, items, save, className, enabled = true }: {
  group: string; items: { id: string; name: string; node: React.ReactNode }[]; save: (ids: string[]) => Promise<unknown>; className: string; enabled?: boolean;
}) {
  const [order, setOrder] = useState(() => items.map((i) => i.id));
  const drag = useRef<{ id: string; was: string[]; now: string[] } | null>(null);
  const move = (list: string[], id: string, to: number) => {
    const next = list.filter((x) => x !== id);
    next.splice(Math.max(0, Math.min(to, next.length)), 0, id);
    return next;
  };
  const commit = (next: string[], was: string[]) => {
    if (next.join() === was.join()) return;
    save(next).then(() => toast("New order saved.")).catch((e: Error) => { setOrder(was); toast(e.message); });
  };
  const grip = (id: string, name: string) => (
    <button type="button" aria-label={`Move ${name}`} title="Drag to move" className="grid size-6 shrink-0 cursor-grab touch-none place-items-center rounded text-muted hover:bg-paper hover:text-brand active:cursor-grabbing"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id, was: order, now: order }; }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(`[data-sort="${group}"]`)?.dataset.id;
        if (!over || over === d.id) return;
        d.now = move(d.now, d.id, d.now.indexOf(over));
        setOrder(d.now);
      }}
      onPointerUp={() => { const d = drag.current; drag.current = null; if (d) commit(d.now, d.was); }}
      onPointerCancel={() => { if (drag.current) setOrder(drag.current.was); drag.current = null; }}
      onKeyDown={(e) => {
        const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 0;
        if (!step) return;
        e.preventDefault();
        const next = move(order, id, order.indexOf(id) + step);
        setOrder(next);
        commit(next, order);
      }}><GripVertical size={14} aria-hidden /></button>
  );
  return (
    <div className={className}>
      {order.map((id) => {
        const item = items.find((i) => i.id === id);
        return item && (
          <div key={id} data-sort={group} data-id={id} className={enabled ? "flex min-w-0 items-start justify-center gap-1" : "min-w-0"}>
            {enabled && grip(id, item.name)}{item.node}
          </div>
        );
      })}
    </div>
  );
}

/** The top and bottom of the website, drawn as they look there. Every dashed box is typed in directly. */
export function SitePreview({ s, nav, menus }: { s: SiteSettings; nav: Nav; menus: boolean }) {
  const [v, setV] = useState(s);
  const box = (name: Key, label: string, className = "", placeholder = label) => (
    <input name={name} aria-label={label} title={label} placeholder={placeholder} value={v[name]} onChange={(e) => setV({ ...v, [name]: e.target.value })} className={`${BOX} ${className}`} />
  );
  const social = nav.footer.filter((i) => i.column === "Follow");
  const useful = nav.footer.filter((i) => i.column !== "Follow");
  const saved = v.footerOrder.split(",").filter((c) => COLUMNS.includes(c));
  const links = (list: Nav["utility"]) => list.map((i) => ({ id: i.id, name: i.label, node: <span className="py-0.5">{i.label}</span> }));
  const reorder = (ids: string[]) => send("POST", "/admin/settings/menu-order", { ids });

  return (
    // data-site keeps the website's own colours here, in light and dark admin alike.
    <div data-site className="space-y-6 text-ink">
      <section aria-label="Header" className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="flex flex-wrap items-center gap-3 bg-ink-deep px-4 py-2 text-xs text-white">
          {box("announcementBar", "Top strip message", "flex-1 basis-60 font-semibold", v.tagline || "Top strip message")}
          <span className="flex items-center gap-1.5 text-white/80"><Phone size={12} aria-hidden />{v.phone.split("·")[0].trim()}</span>
          <span className="flex min-w-0 items-center gap-1.5 break-all text-white/80"><Mail size={12} aria-hidden />{v.email}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 px-4 py-4">
          <Image src="/logo.png" alt="" width={52} height={52} />
          {box("schoolName", "School name", "flex-1 basis-56 text-lg font-semibold")}
          <span className="btn-primary pointer-events-none px-4 py-2 text-sm">Apply now</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-4 py-3 text-xs">
          <Sortable group="main" enabled={menus} save={reorder} className="flex flex-wrap items-center gap-x-4 gap-y-2" items={links(nav.main)} />
          <MenuLink />
        </div>
      </section>

      <section aria-label="Footer" className="rounded-xl border border-line bg-white px-4 py-6">
        <Sortable group="columns" className="grid gap-8 text-center text-sm lg:grid-cols-3"
          save={async (ids) => { await send("POST", "/admin/settings", { footerOrder: ids.join(",") }); }}
          items={[...saved, ...COLUMNS.filter((c) => !saved.includes(c))].map((id) => ({
            contact: { id, name: "contact details column", node: (
                <div className="min-w-0 flex-1 space-y-2">
                  <Title>Contact details</Title>
                  <p className="font-semibold">{v.schoolName}</p>
                  <textarea name="address" aria-label="Address" title="Address" rows={2} value={v.address} onChange={(e) => setV({ ...v, address: e.target.value })} className={`${BOX} resize-none text-center`} />
                  {box("phone", "Phone", "text-center")}
                  {box("email", "Email", "text-center")}
                  {box("officeHours", "School hours", "text-center")}
                  <label className="block text-xs text-muted">Google Maps search words{box("mapQuery", "Map search text", "mt-1 text-center text-ink")}</label>
                </div>
            ) },
            logo: { id, name: "logo column", node: (
                <div className="min-w-0 flex-1 space-y-4">
                  <Image src="/logo.png" alt="" width={120} height={120} className="mx-auto" />
                  {box("tagline", "Tagline", "text-center")}
                  <Sortable group="social" enabled={menus} save={reorder} className="flex flex-wrap justify-center gap-3 text-xs text-muted" items={links(social)} />
                </div>
            ) },
            links: { id, name: "useful links column", node: (
                <div className="min-w-0 flex-1">
                  <Title>Useful links</Title>
                  <Sortable group="useful" enabled={menus} save={reorder} className="mb-3 space-y-2" items={links(useful)} />
                  <MenuLink />
                </div>
            ) },
          })[id]!)} />
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-xs">
          <span>© {new Date().getFullYear()} {v.schoolName}.</span>
          {box("footerNote", "Footer note", "flex-1 basis-60")}
        </div>
      </section>
    </div>
  );
}
