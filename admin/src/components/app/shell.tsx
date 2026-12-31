import Link from "next/link";
import { Bell, ChevronDown, ShieldCheck, KeyRound, LogOut } from "lucide-react";
import { ApiButton } from "@nws/shared/components/form";
import type { Me, User } from "@nws/shared/lib/types";
import { DemoSwitcher } from "./demo-switcher";
import { Frame } from "./frame";
import type { NavGroup } from "./nav-links";
import type { Command } from "./palette";

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export function AppShell({ user, demo, title, groups, commands, names, children }: { user: User; demo: Me["demo"]; title: string; groups: NavGroup[]; commands: Command[]; names: Record<string, string>; children: React.ReactNode }) {
  const actions = (
    <>
      <details data-menu className="relative">
        <summary className="relative grid size-9 cursor-pointer list-none place-items-center rounded-lg hover:bg-paper" aria-label={`${user.unread} unread notifications`}>
          <Bell size={17} aria-hidden />{user.unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-brand-dark px-1 text-center text-[0.6rem] font-bold leading-4 text-white">{user.unread}</span>}
        </summary>
        <div className="menu w-80 max-sm:fixed max-sm:inset-x-3 max-sm:top-18 max-sm:w-auto">
          <p className="border-b border-line px-3 py-2 font-semibold">Notifications</p>
          {!user.notifications.length && <p className="p-6 text-center text-muted">You have no notifications.</p>}
          <ul className="max-h-80 divide-y divide-line overflow-y-auto">{user.notifications.map((n) => <li key={n.id} className={`px-3 py-2.5 ${n.readAt ? "opacity-60" : "bg-brand-soft/40"}`}><p className="text-sm font-semibold">{n.title}</p><p className="text-xs text-ink-soft">{n.body}</p></li>)}</ul>
          {user.unread > 0 && <div className="border-t border-line px-3 py-2"><ApiButton path="/auth/notifications/read" label="Mark all as read" className="cursor-pointer text-xs font-semibold underline" /></div>}
        </div>
      </details>
      <details data-menu className="relative">
        <summary aria-label={`Account: ${user.name}`} className="flex cursor-pointer list-none items-center gap-2 rounded-lg p-1 hover:bg-paper">
          <span aria-hidden className="grid size-8 place-items-center rounded-full bg-brand-dark text-xs font-bold text-white">{initials(user.name)}</span>
          <span className="hidden text-left leading-tight md:block"><span className="block text-xs font-semibold">{user.name}</span><span className="block text-[0.7rem] text-muted">{user.roleNames.join(", ")}</span></span>
          <ChevronDown size={14} aria-hidden className="hidden text-muted md:block" />
        </summary>
        <div className="menu w-64 [&>span]:block [&_div>span]:block">
          <p className="border-b border-line px-3 py-2"><span className="block font-semibold">{user.name}</span><span className="block break-all text-xs text-muted">{user.email}</span></p>
          <DemoSwitcher accounts={demo} />
          <Link href="/account/password" className="menu-item"><KeyRound size={15} aria-hidden />Change password</Link>
          <Link href="/account/security" className="menu-item"><ShieldCheck size={15} aria-hidden />Security & devices</Link>
          <ApiButton path="/auth/logout" reload="login" label={<><LogOut size={15} aria-hidden />Sign out</>} className="menu-item" />
        </div>
      </details>
    </>
  );
  return <Frame title={title} groups={groups} commands={commands} names={names} canSearchRecords={user.permissions.includes("pages.view")} siteUrl={process.env.SITE_URL!} actions={actions}>{children}</Frame>;
}
