import Link from "next/link";
import { ApiButton, ApiForm, Submit } from "@nws/shared/components/form";
import { Badge, PageHeader, Panel, Table } from "@/components/ui";
import { AccessMatrix } from "@/components/app/access-matrix";
import { RolePicker } from "@/components/app/role-picker";
import { day, isWebsiteRole, permissionLabel, state, type Catalogue, type Grant, type HistoryRow, type Role, type Rule } from "@/lib/access";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";
import { History } from "../history";

type Detail = {
  user: { id: string; name: string; email: string; active: boolean; suspendedUntil: string | null; department: string | null; lastLoginAt: string | null; createdAt: string; superAdmin: boolean; self: boolean; mfaEnabled: boolean };
  roles: { key: string; name: string; expiresAt: string | null }[];
  grants: Grant[];
  rules: Rule[];
  effective: { permissions: string[]; sources: Record<string, string[]>; scopes: Record<string, string[]>; fields: Record<string, Record<string, string>> };
  sessions: { id: string; ip: string | null; userAgent: string | null; createdAt: string; lastSeenAt: string | null }[];
};

export default async function Account({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser("users.view");
  const can = (p: string) => me.permissions.includes(p);
  const id = encodeURIComponent((await params).id);
  const [detail, catalogue, roles, history] = await Promise.all([
    api<Detail>(`/admin/users/${id}`), api<Catalogue>("/admin/access/catalogue"), api<Role[]>("/admin/roles"),
    can("audit.view") ? api<{ rows: HistoryRow[] }>(`/admin/permission-audit?target=${id}`) : null,
  ]);
  const { user, effective } = detail;
  const locked = user.self || !can("roles.assign");
  const status = state(user);

  return (
    <>
      <PageHeader title={user.name} description={`${user.email} · last sign-in ${user.lastLoginAt ? fmtDateTime(user.lastLoginAt) : "never"}`}
        actions={<><Badge value={status} /><Link className="btn-outline" href="/admin/users">Back to list</Link></>} />

      <Panel title="Account">
        <ApiForm path={`/admin/users/${user.id}`} success="Saved." className="grid gap-3 sm:grid-cols-3">
          <label><span className="label">Name</span><input className="input" name="name" defaultValue={user.name} required disabled={!can("users.edit")} /></label>
          <label><span className="label">Department</span><input className="input" name="department" defaultValue={user.department ?? ""} maxLength={60} disabled={!can("users.edit")} /></label>
          {can("users.edit") && <div className="self-end"><Submit>Save</Submit></div>}
        </ApiForm>
        {!user.self && can("users.disable") && (
          <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-line pt-4">
            {status !== "ACTIVE" && <ApiButton path={`/admin/users/${user.id}/status`} body={{ action: "activate" }} label="Activate" confirm={`Let ${user.name} sign in again?`} />}
            {user.active && <ApiButton path={`/admin/users/${user.id}/status`} body={{ action: "deactivate" }} label="Deactivate" confirm={`Deactivate ${user.name}? They are signed out at once.`} className="btn-danger" />}
            {user.active && (
              <ApiForm path={`/admin/users/${user.id}/status`} success="Account suspended." className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="action" value="suspend" />
                <label><span className="label">Suspend until</span><input className="input" type="date" name="until" required defaultValue={day(user.suspendedUntil)} /></label>
                <Submit className="btn-outline" confirm={`Suspend ${user.name}? They are signed out at once.`}>Suspend</Submit>
              </ApiForm>
            )}
          </div>
        )}
        {!user.self && can("users.password") && (
          <ApiForm path={`/admin/users/${user.id}/password`} success="Password changed. They are signed out and must change it at next sign-in." resetOnOk className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
            <label><span className="label">New temporary password</span><input className="input w-64" type="password" name="password" required autoComplete="new-password" /></label>
            <Submit className="btn-outline" confirm={`Reset the password of ${user.name}?`}>Reset password</Submit>
          </ApiForm>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
          <span>Two-step sign-in: <b>{user.mfaEnabled ? "on" : "off"}</b></span>
          {!user.self && user.mfaEnabled && can("users.password") && <ApiButton path={`/admin/users/${user.id}/mfa-reset`} label="Reset it (lost phone)" confirm={`Remove two-step sign-in for ${user.name}? Do this only after checking it is really them. They are signed out.`} />}
        </div>
      </Panel>

      <Panel title="Roles">
        <RolePicker userId={user.id} readOnly={locked} roles={roles.filter((r) => isWebsiteRole(r) || detail.roles.some((x) => x.key === r.key)).map(({ key, name }) => ({ key, name }))}
          held={Object.fromEntries(detail.roles.map((r) => [r.key, day(r.expiresAt)]))} />
      </Panel>

      <Panel title={`What ${user.name} can do now (${effective.permissions.length})`} flush>
        <details>
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold underline">Show every permission and where it comes from</summary>
          <Table head={["Permission", "From", "Records"]} empty="No access to the admin panel."
            rows={[...effective.permissions].sort().map((key) => [
              permissionLabel(catalogue, key), (effective.sources[key] ?? []).join(", "),
              (effective.scopes[key.split(".")[0]] ?? ["ALL"]).map((s) => catalogue.scopes[s]).join(", "),
            ])} />
        </details>
      </Panel>

      {!user.superAdmin && (
        <details className="mb-6">
          <summary className="panel cursor-pointer p-4 text-sm font-semibold">Change access for this person only <span className="font-normal text-muted">(usually a role is enough)</span></summary>
          <div className="mt-3">
            <AccessMatrix key={JSON.stringify([detail.grants, detail.rules])} mode="user" userId={user.id} catalogue={catalogue} grants={detail.grants} rules={detail.rules} effective={effective.permissions} readOnly={locked} />
          </div>
        </details>
      )}

      {can("users.sessions") && (
        <Panel title="Signed in on" flush actions={detail.sessions.length > 0 && <ApiButton path={`/admin/users/${user.id}/logout`} label="Sign out everywhere" confirm={`Sign ${user.name} out on every device?`} />}>
          <Table head={["Since", "Last active", "Address", "Device", ""]} empty="Not signed in anywhere." rows={detail.sessions.map((s) => [
            fmtDateTime(s.createdAt), s.lastSeenAt ? fmtDateTime(s.lastSeenAt) : "—", s.ip ?? "—", <span key="d" className="block max-w-sm truncate" title={s.userAgent ?? ""}>{s.userAgent ?? "—"}</span>,
            <ApiButton key="e" method="DELETE" path={`/admin/sessions/${s.id}`} label="Sign out" />,
          ])} />
        </Panel>
      )}

      {history && <Panel title="Change history" flush><History rows={history.rows} /></Panel>}
    </>
  );
}
