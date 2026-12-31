import Link from "next/link";
import { Badge, PageHeader, Table } from "@/components/ui";
import { fmtDate } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";

type List = {
  rows: { id: string; applicationNo: string; firstName: string; lastName: string; status: string; createdAt: string; guardianName: string; guardianPhone: string; schoolClass: { name: string }; session: { name: string } }[];
  total: number; page: number; pages: number;
};
const STATUSES = ["SUBMITTED", "VERIFIED", "INTERVIEW", "SELECTED", "WAITLISTED", "REJECTED", "ENROLLED"];

export default async function Applications({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireUser("applications.view");
  const { status = "", page: wanted = "1" } = await searchParams;
  const { rows, total, page, pages } = await api<List>(`/admin/applications?${new URLSearchParams({ status, page: wanted })}`);
  const link = (p: number) => `?${new URLSearchParams({ status, page: String(p) })}`;
  return (
    <>
      <PageHeader title="Admission applications" description={`${total} record${total === 1 ? "" : "s"}`} />
      <form className="mb-4 flex items-end gap-2">
        <label><span className="label">Status</span><select className="input w-48" name="status" defaultValue={status}><option value="">All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <button className="btn-outline">Apply</button>
      </form>
      <div className="panel">
        <Table head={["Number", "Child", "Class", "Guardian", "Mobile", "Received", "Status"]} empty="No applications found." rows={rows.map((a) => [
          <Link key="l" className="font-semibold underline" href={`/admin/applications/${a.id}`}>{a.applicationNo}</Link>,
          `${a.firstName} ${a.lastName}`, `${a.schoolClass.name} · ${a.session.name}`, a.guardianName, a.guardianPhone, fmtDate(a.createdAt), <Badge key="s" value={a.status} />,
        ])} />
      </div>
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center gap-3 text-sm">
          {page > 1 && <Link className="btn-outline" href={link(page - 1)}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link className="btn-outline" href={link(page + 1)}>Next</Link>}
        </nav>
      )}
    </>
  );
}
