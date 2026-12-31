import Link from "next/link";
import { ApiForm, Submit } from "@nws/shared/components/form";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { fmtDate } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";

type Application = {
  id: string; applicationNo: string; firstName: string; lastName: string; dob: string; gender: string; previousSchool: string | null;
  guardianName: string; guardianPhone: string; guardianEmail: string | null; address: string | null; status: string;
  interviewAt: string | null; score: number | null; remarks: string | null; createdAt: string;
  schoolClass: { name: string }; session: { name: string }; next: string[];
  assignees?: { id: string; name: string }[]; assignedToId?: string;
};
const ist = (v: string | null) => (v ? new Date(new Date(v).getTime() + 330 * 60_000).toISOString().slice(0, 16) : "");

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("applications.view");
  const a = await api<Application>(`/admin/applications/${encodeURIComponent((await params).id)}`);
  const details: [string, string | null][] = [
    ["Date of birth", fmtDate(a.dob)], ["Gender", a.gender], ["Class", `${a.schoolClass.name} · ${a.session.name}`], ["Previous school", a.previousSchool],
    ["Parent / guardian", a.guardianName], ["Mobile", a.guardianPhone], ["Email", a.guardianEmail], ["Address", a.address], ["Received", fmtDate(a.createdAt)],
  ];
  return (
    <>
      <PageHeader title={`${a.firstName} ${a.lastName}`} description={a.applicationNo} actions={<><Badge value={a.status} /><Link className="btn-outline" href="/admin/applications">Back to list</Link></>} />
      <Panel title="Details">
        <dl className="grid gap-4 sm:grid-cols-3">{details.filter(([, v]) => v !== undefined).map(([k, v]) => <div key={k}><dt className="label">{k}</dt><dd>{v || "—"}</dd></div>)}</dl>
      </Panel>
      {user.permissions.includes("applications.edit") && (
        <Panel title="Decision">
          <ApiForm path={`/admin/applications/${a.id}`} success="Application updated." className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Status</span><select className="input" name="status" defaultValue={a.status}>{[a.status, ...a.next].map((s) => <option key={s}>{s}</option>)}</select></label>
            <label><span className="label">Interview (IST)</span><input className="input" type="datetime-local" name="interviewAt" defaultValue={ist(a.interviewAt)} /></label>
            <label><span className="label">Score (0 to 100)</span><input className="input" type="number" min={0} max={100} name="score" defaultValue={a.score ?? ""} /></label>
            {a.remarks !== undefined && <label><span className="label">Remarks</span><input className="input" name="remarks" maxLength={500} defaultValue={a.remarks ?? ""} /></label>}
            {a.assignees && <label><span className="label">Given to</span><select className="input" name="assignedToId" defaultValue={a.assignedToId}><option value="">Nobody</option>{a.assignees.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
            <div><Submit>Update</Submit></div>
          </ApiForm>
        </Panel>
      )}
    </>
  );
}
