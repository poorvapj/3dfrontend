import Link from "next/link";
import { redirect } from "next/navigation";
import { ApiButton, ApiForm, Submit } from "@nws/shared/components/form";
import { Badge, PageHeader, Panel, Table } from "@/components/ui";
import { isWebsiteRole, permissionLabel, state, type Catalogue, type Group, type HistoryRow, type Person, type Role } from "@/lib/access";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";
import { History } from "./history";

const TABS = [
  ["users", "Users", "users.view"], ["roles", "Roles", "roles.view"], ["permissions", "Permissions", "roles.view"], ["groups", "Permission groups", "roles.view"],
  ["policies", "Access policies", "roles.view"], ["sessions", "Login sessions", "users.sessions"], ["history", "Permission audit log", "audit.view"],
] as const;
/** The two everyday screens. The others sit under "Advanced". */
const MAIN: string[] = ["users", "roles"];

export default async function Users({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; p?: string; a?: string; b?: string }> }) {
  const me = await requireUser();
  const can = (p: string) => me.permissions.includes(p);
  const tabs = TABS.filter(([, , needs]) => can(needs));
  if (!tabs.length) redirect("/forbidden");
  const query = await searchParams;
  const tab = tabs.find(([key]) => key === query.tab)?.[0] ?? tabs[0][0];

  return (
    <>
      <PageHeader title="Users & permissions" description="Who can sign in, and what each person may see and change."
        actions={can("users.view") && <a className="btn-outline" href="/api/v1/admin/access/report" download>Download access report</a>} />
      <nav aria-label="Sections" className="mb-5 flex flex-wrap items-center gap-1 border-b border-line">
        {tabs.filter(([key]) => MAIN.includes(key) || key === tab).map(([key, label]) => <Link key={key} href={`/admin/users?tab=${key}`} aria-current={tab === key ? "page" : undefined}
          className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-3 py-2 text-sm font-semibold ${tab === key ? "border-brand-dark" : "border-transparent text-muted"}`}>{label}</Link>)}
        {tabs.some(([key]) => !MAIN.includes(key)) && (
          <details data-menu className="relative ml-auto">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center px-3 py-2 text-sm font-semibold text-muted">Advanced ▾</summary>
            <div className="menu absolute right-0 z-20 w-56">
              {tabs.filter(([key]) => !MAIN.includes(key)).map(([key, label]) => <Link key={key} className="menu-item" href={`/admin/users?tab=${key}`}>{label}</Link>)}
            </div>
          </details>
        )}
      </nav>
      {tab === "users" && <People can={can} q={query.q ?? ""} />}
      {tab === "roles" && <Roles canEdit={can("roles.edit")} a={query.a} b={query.b} />}
      {tab === "permissions" && <Permissions />}
      {tab === "groups" && <Groups canEdit={can("roles.edit")} />}
      {tab === "policies" && <Policies />}
      {tab === "sessions" && <Sessions />}
      {tab === "history" && <HistoryTab page={query.p ?? "1"} />}
    </>
  );
}

async function People({ can, q }: { can: (p: string) => boolean; q: string }) {
  const data = await api<{ users: Person[]; roles: Role[] }>(`/admin/users?${new URLSearchParams({ q })}`);
  const users = data.users, roles = data.roles.filter(isWebsiteRole);
  const rows = users.map((u) => [
    ...(can("roles.assign") ? [<input key="c" type="checkbox" name="userIds" value={u.id} aria-label={`Select ${u.name}`} />] : []),
    <Link key="n" className="font-semibold underline" href={`/admin/users/${u.id}`}>{u.name}</Link>, u.email,
    u.roles.map((r) => r.role.name + (r.expiresAt ? " (temporary)" : "")).join(", "), u.department ?? "—",
    u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "Never", u.overrides || "—", <Badge key="s" value={state(u)} />,
  ]);
  const table = <Table head={[...(can("roles.assign") ? [""] : []), "Name", "Email", "Roles", "Department", "Last sign-in", "Own permissions", "State"]} rows={rows} empty="Nobody matches." />;
  return (
    <>
      {can("users.create") && (
        <details className="panel mb-4 p-4">
          <summary className="cursor-pointer text-sm font-semibold">Create account</summary>
          <ApiForm path="/admin/users" success="Account created. The user must change the password at first sign-in." resetOnOk className="mt-3 grid gap-3 sm:grid-cols-3">
            <label><span className="label">Name</span><input className="input" name="name" required /></label>
            <label><span className="label">Email</span><input className="input" name="email" type="email" required /></label>
            <label><span className="label">Temporary password</span><input className="input" name="password" type="password" required autoComplete="new-password" /></label>
            <label><span className="label">Role</span><select className="input" name="role">{roles.map((r) => <option key={r.id} value={r.key}>{r.name}</option>)}</select></label>
            <label><span className="label">Department</span><input className="input" name="department" maxLength={60} /></label>
            <div className="self-end"><Submit>Create account</Submit></div>
          </ApiForm>
        </details>
      )}
      <form className="mb-3 flex items-end gap-2"><input type="hidden" name="tab" value="users" /><label><span className="label">Search accounts</span><input className="input" name="q" defaultValue={q} placeholder="Name, email or department" /></label><button className="btn-outline">Search</button></form>
      {can("roles.assign") ? (
        <ApiForm path="/admin/users/bulk-role" lists={["userIds"]} success="Role added." resetOnOk>
          <Panel flush>{table}</Panel>
          <div className="panel flex flex-wrap items-end gap-3 p-4">
            <label><span className="label">Add a role to the ticked people</span><select className="input w-56" name="role">{roles.map((r) => <option key={r.id} value={r.key}>{r.name}</option>)}</select></label>
            <label><span className="label">Until (optional)</span><input className="input" type="date" name="expiresAt" /></label>
            <Submit confirm="Add this role to everyone ticked?">Add role</Submit>
          </div>
        </ApiForm>
      ) : <Panel flush>{table}</Panel>}
    </>
  );
}

async function Roles({ canEdit, a, b }: { canEdit: boolean; a?: string; b?: string }) {
  const [all, catalogue] = await Promise.all([api<Role[]>("/admin/roles"), api<Catalogue>("/admin/access/catalogue")]);
  const roles = all.filter((r) => isWebsiteRole(r) || r.users > 0);
  const first = roles.find((r) => r.id === a), second = roles.find((r) => r.id === b);
  const only = (x: Role, y: Role) => x.permissions.filter((p) => !y.permissions.includes(p));
  return (
    <>
      {canEdit && (
        <Panel title="New role">
          <ApiForm path="/admin/roles" redirectTo="/admin/users/roles/:id" success="Role created." className="flex flex-wrap items-end gap-3">
            <label><span className="label">Name</span><input className="input w-56" name="name" required minLength={2} maxLength={60} /></label>
            <label><span className="label">Start from</span><select className="input w-56" name="copyFrom"><option value="">Empty (no access)</option>{roles.filter((r) => r.key !== "SUPER_ADMIN").map((r) => <option key={r.id} value={r.id}>Copy of {r.name}</option>)}</select></label>
            <Submit>Create role</Submit>
          </ApiForm>
        </Panel>
      )}
      <Panel flush>
        <Table head={["Role", "People", "Permissions", "Kind", ""]} rows={roles.map((r) => [
          r.key === "SUPER_ADMIN" ? r.name : <Link key="n" className="font-semibold underline" href={`/admin/users/roles/${r.id}`}>{r.name}</Link>,
          r.users, r.key === "SUPER_ADMIN" ? "Everything" : r.permissions.length, r.custom ? "Custom" : "Built in",
          canEdit && r.custom && !r.users ? <ApiButton key="d" method="DELETE" path={`/admin/roles/${r.id}`} label="Delete" confirm={`Delete the role ${r.name}?`} /> : "",
        ])} />
      </Panel>
      <Panel title="Compare two roles">
        <form className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="tab" value="roles" />
          {(["a", "b"] as const).map((name) => <label key={name}><span className="label">{name === "a" ? "First role" : "Second role"}</span><select className="input w-56" name={name} defaultValue={name === "a" ? a : b}>{roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>)}
          <button className="btn-outline">Compare</button>
        </form>
        {first && second && (
          <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            {[[first, second], [second, first]].map(([x, y]) => (
              <div key={x.id + y.id}><h3 className="mb-1 font-semibold">Only {x.name} ({only(x, y).length})</h3>
                <ul className="list-disc pl-5">{only(x, y).map((p) => <li key={p}>{permissionLabel(catalogue, p)}</li>)}</ul></div>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
}

/** Which roles hold each permission. */
async function Permissions() {
  const [roles, catalogue] = await Promise.all([api<Role[]>("/admin/roles"), api<Catalogue>("/admin/access/catalogue")]);
  return (
    <Panel flush>
      <Table head={["Category", "Module", "Action", "Roles that have it"]} rows={catalogue.modules.flatMap((m) => m.actions.map((a) => [
        m.category, m.label, catalogue.actions[a], roles.filter((r) => r.permissions.includes(`${m.key}.${a}`)).map((r) => r.name).join(", ") || "—",
      ]))} />
    </Panel>
  );
}

async function Groups({ canEdit }: { canEdit: boolean }) {
  const [groups, catalogue] = await Promise.all([api<Group[]>("/admin/permission-groups"), api<Catalogue>("/admin/access/catalogue")]);
  const form = (group?: Group) => (
    <ApiForm path={group ? `/admin/permission-groups/${group.id}` : "/admin/permission-groups"} lists={["permissions"]} success="Group saved." resetOnOk={!group} className="mt-3 grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label><span className="label">Name</span><input className="input" name="name" defaultValue={group?.name} required /></label>
        <label><span className="label">Description</span><input className="input" name="description" defaultValue={group?.description} maxLength={200} /></label>
      </div>
      {catalogue.modules.map((m) => (
        <fieldset key={m.key} className="flex flex-wrap items-center gap-3 text-sm">
          <legend className="float-left w-56 font-semibold">{m.label}</legend>
          {m.actions.map((a) => <label key={a} className="flex gap-1.5"><input type="checkbox" name="permissions" value={`${m.key}.${a}`} defaultChecked={group?.permissions.includes(`${m.key}.${a}`)} />{catalogue.actions[a]}</label>)}
        </fieldset>
      ))}
      <div><Submit>Save group</Submit></div>
    </ApiForm>
  );
  return (
    <>
      <p className="mb-3 text-sm text-muted">A group is a bundle of permissions you can give to several roles at once. Add it to a role from that role’s page.</p>
      {canEdit && <details className="panel mb-3 p-4"><summary className="cursor-pointer text-sm font-semibold">New group</summary>{form()}</details>}
      {!groups.length && <p className="panel p-6 text-center text-sm text-muted">No groups yet.</p>}
      {groups.map((g) => (
        <details key={g.id} className="panel mb-2 p-4">
          <summary className="cursor-pointer text-sm font-semibold">{g.name} <span className="font-normal text-muted">· {g.permissions.length} permissions · used by {g.roles.map((r) => r.role.name).join(", ") || "no role"}</span></summary>
          {canEdit && form(g)}
          {canEdit && !g.roles.length && <div className="mt-2"><ApiButton method="DELETE" path={`/admin/permission-groups/${g.id}`} label="Delete group" confirm={`Delete the group ${g.name}?`} /></div>}
        </details>
      ))}
    </>
  );
}

async function Policies() {
  const [policies, me] = await Promise.all([api<{ key: string; label: string; enabled: boolean }[]>("/admin/access-policies"), requireUser()]);
  const superAdmin = me.roleNames.includes("Super Admin");
  return (
    <Panel flush>
      <Table head={["Rule", "State", ""]} rows={policies.map((p) => [
        p.label, p.enabled ? "On" : "Off",
        superAdmin ? <ApiButton key="t" path="/admin/access-policies" body={{ key: p.key, enabled: !p.enabled }} label={p.enabled ? "Turn off" : "Turn on"} confirm={`${p.enabled ? "Turn off" : "Turn on"}: ${p.label}?`} /> : "Only a Super Admin can change this",
      ])} />
    </Panel>
  );
}

async function Sessions() {
  const sessions = await api<{ id: string; ip: string | null; userAgent: string | null; createdAt: string; lastSeenAt: string | null; user: { id: string; name: string; email: string } }[]>("/admin/sessions");
  return (
    <Panel flush>
      <Table head={["Person", "Signed in", "Last active", "Address", "Device", ""]} empty="Nobody is signed in." rows={sessions.map((s) => [
        <Link key="n" className="font-semibold underline" href={`/admin/users/${s.user.id}`}>{s.user.name}</Link>, fmtDateTime(s.createdAt), s.lastSeenAt ? fmtDateTime(s.lastSeenAt) : "—", s.ip ?? "—",
        <span key="d" className="block max-w-xs truncate" title={s.userAgent ?? ""}>{s.userAgent ?? "—"}</span>,
        <ApiButton key="e" method="DELETE" path={`/admin/sessions/${s.id}`} label="Sign out" confirm={`Sign ${s.user.name} out on this device?`} />,
      ])} />
    </Panel>
  );
}

async function HistoryTab({ page }: { page: string }) {
  const data = await api<{ rows: HistoryRow[]; page: number; hasMore: boolean }>(`/admin/permission-audit?${new URLSearchParams({ p: page })}`);
  return (
    <>
      <Panel flush><History rows={data.rows} /></Panel>
      <div className="flex gap-2">
        {data.page > 1 && <Link className="btn-outline" href={`/admin/users?tab=history&p=${data.page - 1}`}>Newer</Link>}
        {data.hasMore && <Link className="btn-outline" href={`/admin/users?tab=history&p=${data.page + 1}`}>Older</Link>}
      </div>
    </>
  );
}
