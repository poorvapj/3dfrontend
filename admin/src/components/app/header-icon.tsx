"use client";
// The picture beside a page's title: the same one the sidebar uses for that screen.
import { usePathname } from "next/navigation";
import { NavIcon, type IconName } from "./nav-links";

const BY_PATH: [string, IconName][] = [
  ["/admin/pages", "pages"], ["/admin/landing", "homepage"], ["/admin/builder", "builder"], ["/admin/fonts", "fonts"], ["/admin/settings", "settings"], ["/admin/banners", "popup"],
  ["/admin/r/navigation", "menu"], ["/admin/r/news", "news"], ["/admin/r/events", "events"], ["/admin/media", "photos"], ["/admin/r/gallery", "gallery"], ["/admin/r/faculty", "faculty"],
  ["/admin/r/testimonials", "testimonials"], ["/admin/r/achievements", "achievements"], ["/admin/r/enquiries", "enquiries"], ["/admin/applications", "applications"],
  ["/admin/versions", "history"], ["/admin/seo", "seo"], ["/admin/users", "users"], ["/admin/access-requests", "applications"], ["/admin/audit", "history"], ["/admin/system", "health"],
];

export function HeaderIcon() {
  const path = usePathname();
  const name = BY_PATH.find(([start]) => path.startsWith(start))?.[1] ?? "home";
  return <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl border border-dashed border-orange-200 bg-white text-brand max-sm:hidden"><NavIcon name={name} size={22} /></span>;
}
