"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Activity, Award, CalendarClock, CalendarDays, ChevronDown, ExternalLink, FileText, GalleryHorizontalEnd, GraduationCap, History, House, Images, Inbox, LayoutDashboard, LayoutGrid, Megaphone, MenuSquare, MessageSquareQuote, Newspaper, PanelBottom, PanelsTopLeft, Phone, Search, Type, UserCog, UserPlus, Users } from "lucide-react";

const ICONS = { fonts: Type, home: LayoutDashboard, pages: FileText, homepage: House, builder: PanelsTopLeft, menu: MenuSquare, settings: PanelBottom, popup: Megaphone, news: Newspaper, events: CalendarDays, photos: Images, gallery: GalleryHorizontalEnd, faculty: Users, testimonials: MessageSquareQuote, achievements: Award, enquiries: Inbox, contact: Phone, careers: UserPlus, applications: GraduationCap, seo: Search, history: History, schedule: CalendarClock, calendar: CalendarDays, overview: LayoutGrid, users: UserCog, health: Activity, site: ExternalLink };
export type IconName = keyof typeof ICONS;
export type NavLink = { label: string; href: string; icon: IconName };
export type NavGroup = { title: string; links: NavLink[] };

export const NavIcon = ({ name, size = 17 }: { name: IconName; size?: number }) => {
  const Icon = ICONS[name];
  return <Icon size={size} aria-hidden className="shrink-0" />;
};

/** The link for the screen being shown: same path (or below it), with every filter the link names. */
export function useCurrentLink(links: NavLink[]): NavLink | undefined {
  const path = usePathname();
  const query = useSearchParams();
  const score = (l: NavLink) => {
    const [to, search = ""] = l.href.split("?");
    if (to === "/admin" ? path !== to : path !== to && !path.startsWith(to + "/")) return -1;
    const wanted = [...new URLSearchParams(search)];
    return wanted.every(([k, v]) => query.get(k) === v) ? to.length * 10 + wanted.length : -1;
  };
  return links.filter((l) => score(l) >= 0).sort((a, b) => score(b) - score(a))[0];
}

/** Drawn on the navy sidebar. Groups are closed until opened; several can be open together. */
export function NavLinks({ groups, narrow }: { groups: NavGroup[]; narrow?: boolean }) {
  const shown = groups.filter((g) => g.links.length);
  const current = useCurrentLink(shown.flatMap((g) => g.links));
  const here = shown.find((g) => current && g.links.includes(current))?.title;
  // Groups start closed, and any number can be opened. The one holding the current screen shows itself until closed.
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  // People with only a handful of screens see them all; there is nothing to tidy away.
  const few = shown.reduce((n, g) => n + g.links.length, 0) <= 6;

  const item = (l: NavLink, child = false) => (
    <li key={l.href}>
      <Link href={l.href} aria-current={current === l ? "page" : undefined} title={narrow ? l.label : undefined} aria-label={narrow ? l.label : undefined}
        className={`flex items-center gap-2.5 rounded-lg py-2 text-[0.8125rem] font-medium text-slate-400 transition-colors hover:bg-white/10 hover:text-white aria-[current=page]:bg-brand-dark aria-[current=page]:font-semibold aria-[current=page]:text-white ${narrow ? "justify-center px-0" : "px-2.5"}`}>
        {child && !narrow ? <span aria-hidden className="mx-1.5 size-1.5 shrink-0 rounded-full bg-current opacity-60" /> : <NavIcon name={l.icon} />}{!narrow && <span className="leading-snug">{l.label}</span>}
      </Link>
    </li>
  );

  return (
    <nav aria-label="Application" className={`space-y-1 pb-6 ${narrow ? "px-2" : "px-3"}`}>
      {shown.map((g) => {
        if (narrow) return <div key={g.title}><hr className="my-2 border-white/10" /><ul className="space-y-0.5">{g.links.map((l) => item(l))}</ul></div>;
        // A group of one is just its link.
        if (few || g.links.length === 1) return <ul key={g.title} className="space-y-0.5">{g.links.map((l) => item(l))}</ul>;
        const open = chosen[g.title] ?? here === g.title;
        return (
          <div key={g.title}>
            <button type="button" aria-expanded={open} onClick={() => setChosen({ ...chosen, [g.title]: !open })}
              className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-[0.8125rem] font-semibold hover:bg-white/10 ${open || here === g.title ? "text-white" : "text-slate-300"}`}>
              <span aria-hidden className={here === g.title ? "text-brand" : "text-slate-300"}><NavIcon name={g.links[0].icon} /></span>
              <span className="flex-1 text-left">{g.title}</span>
              <ChevronDown size={15} aria-hidden className={`transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            <ul hidden={!open} className="space-y-0.5 pb-1">{g.links.map((l) => item(l, true))}</ul>
          </div>
        );
      })}
    </nav>
  );
}
