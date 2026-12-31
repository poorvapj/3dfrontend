import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/shell";
import type { IconName, NavGroup, NavLink } from "@/components/app/nav-links";
import type { Command } from "@/components/app/palette";
import { api, getMe, requireUser } from "@nws/shared/lib/server-api";
import { adminHome } from "@nws/shared/lib/home";

export const metadata = { title: "Website admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children, drawer }: { children: React.ReactNode; drawer: React.ReactNode }) {
  const user = await requireUser();
  const { demo } = await getMe();
  const can = (p: string) => user.permissions.includes(p);
  if (!adminHome(user.permissions)) redirect("/forbidden");
  const link = (needs: string, label: string, href: string, icon: IconName): NavLink[] => (can(needs) ? [{ label, href, icon }] : []);
  const groups: NavGroup[] = [
    { title: "Overview", links: [...link("dashboard.view", "Dashboard", "/admin", "home")] },
    { title: "Website", links: [
      ...link("pages.view", "Pages", "/admin/pages", "pages"), ...link("pages.view", "Homepage", "/admin/landing", "homepage"), ...link("builder.view", "Visual builder", "/admin/builder", "builder"),
      ...link("navigation.view", "Navigation & menus", "/admin/r/navigation", "menu"), ...link("design.edit", "Fonts", "/admin/fonts", "fonts"), ...link("settings.edit", "Header & footer", "/admin/settings", "settings"), ...link("settings.edit", "Popup & top strip", "/admin/banners", "popup"),
    ] },
    { title: "Content", links: [
      ...link("news.view", "News & announcements", "/admin/r/news", "news"), ...link("events.view", "Events", "/admin/r/events", "events"), ...link("media.view", "Media library", "/admin/media", "photos"),
      ...link("gallery.view", "Gallery & videos", "/admin/r/gallery", "gallery"), ...link("faculty.view", "Faculty & staff", "/admin/r/faculty", "faculty"), ...link("testimonials.view", "Testimonials", "/admin/r/testimonials", "testimonials"), ...link("achievements.view", "Achievements", "/admin/r/achievements", "achievements"),
    ] },
    { title: "Communication", links: [
      ...link("enquiries.view", "Enquiries", "/admin/r/enquiries", "enquiries"), ...link("contact.view", "Contact messages", "/admin/r/enquiries?type=CONTACT", "contact"), ...link("careers.view", "Career applications", "/admin/r/enquiries?type=CAREER", "careers"),
      ...link("applications.view", "Admission forms", "/admin/applications", "applications"),
    ] },
    { title: "Versions", links: [
      ...link("versions.view", "All pages status", "/admin/versions", "overview"), ...link("versions.view", "Version history", "/admin/versions?tab=timeline", "history"),
      ...link("versions.view", "Publishing schedule", "/admin/versions?tab=schedules", "schedule"), ...link("versions.view", "Publishing calendar", "/admin/versions/calendar", "calendar"),
    ] },
    { title: "Administration", links: [
      ...link("seo.view", "SEO", "/admin/seo", "seo"), ...(can("users.view") || can("roles.view") ? [{ label: "Users & permissions", href: "/admin/users", icon: "users" as IconName }] : []),
      { label: "Access requests", href: "/admin/access-requests", icon: "applications" },
      ...link("audit.view", "Audit log", "/admin/audit", "history"), ...link("system.view", "System health", "/admin/system", "health"),
    ] },
  ];

  // What the search box offers, and the names shown in the breadcrumbs.
  const pages = can("pages.view") ? await api<{ id: string; title: string }[]>("/admin/pages") : [];
  const commands: Command[] = [
    ...groups.flatMap((g) => g.links.map((l) => ({ group: "Go to", label: l.label, href: l.href }))),
    ...[["news", "Add news or a notice"], ["events", "Add an event"], ["achievements", "Add an achievement"]].filter(([m]) => can(`${m}.create`)).map(([m, label]) => ({ group: "Create", label, href: `/admin/r/${m}/new` })),
    ...pages.flatMap((p) => [{ group: "Edit", label: p.title, href: `/admin/pages/${p.id}` }, { group: "Design", label: p.title, href: `/admin/builder/${p.id}` }]),
  ];
  const names = Object.fromEntries(pages.map((p) => [p.id, p.title]));
  return <AppShell user={user} demo={demo} title="Website admin" groups={groups} commands={commands} names={names}>{children}{drawer}</AppShell>;
}
