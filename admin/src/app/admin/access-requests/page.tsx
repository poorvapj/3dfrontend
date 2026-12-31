import { ApiButton, ApiForm, Submit } from "@nws/shared/components/form";
import { Badge, PageHeader, Panel, Table } from "@/components/ui";
import { permissionLabel, type Catalogue } from "@/lib/access";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";

type Request = { id: string; permissionKeys: string[]; reason: string; days: number; status: string; decidedBy: string | null; createdAt: string; mine: boolean; user: { name: string; email: string } };

export default async function AccessRequests() {
  const me = await requireUser();
  const [requests, catalogue] = await Promise.all([api<Request[]>("/admin/access-requests"), api<Catalogue>("/admin/access/catalogue")]);
  const approver = me.permissions.includes("roles.assign");
  return (
    <>
      <PageHeader title="Access requests" description="Ask for access you do not have. It ends by itself after the days you choose." />
      <details className="panel mb-4 p-4">
        <summary className="cursor-pointer text-sm font-semibold">Ask for access</summary>
        <ApiForm path="/admin/access-requests" lists={["permissionKeys"]} success="Request sent." resetOnOk className="mt-3 grid gap-3">
          {catalogue.modules.map((m) => {
            const missing = m.actions.filter((a) => !me.permissions.includes(`${m.key}.${a}`));
            return missing.length > 0 && (
              <fieldset key={m.key} className="flex flex-wrap items-center gap-3 text-sm">
                <legend className="float-left w-56 font-semibold">{m.label}</legend>
                {missing.map((a) => <label key={a} className="flex gap-1.5"><input type="checkbox" name="permissionKeys" value={`${m.key}.${a}`} />{catalogue.actions[a]}</label>)}
              </fieldset>
            );
          })}
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
            <label><span className="label">Why do you need it?</span><input className="input" name="reason" required minLength={5} maxLength={300} /></label>
            <label><span className="label">For how many days</span><input className="input" name="days" type="number" min={1} max={90} defaultValue={7} required /></label>
          </div>
          <div><Submit>Send request</Submit></div>
        </ApiForm>
      </details>
      <Panel flush>
        <Table head={["Asked", "By", "For", "Why", "Days", "State", ""]} empty="No requests." rows={requests.map((r) => [
          fmtDateTime(r.createdAt), r.user.name, r.permissionKeys.map((k) => permissionLabel(catalogue, k)).join(", "), r.reason, r.days,
          <span key="s"><Badge value={r.status} />{r.decidedBy && <span className="mt-1 block text-xs text-muted">by {r.decidedBy}</span>}</span>,
          approver && !r.mine && r.status === "PENDING" ? (
            <span key="a" className="flex flex-wrap gap-2">
              <ApiButton path={`/admin/access-requests/${r.id}`} body={{ approve: true }} label="Approve" confirm={`Give ${r.user.name} this access for ${r.days} days?`} />
              <ApiButton path={`/admin/access-requests/${r.id}`} body={{ approve: false }} label="Decline" />
            </span>
          ) : "",
        ])} />
      </Panel>
    </>
  );
}
