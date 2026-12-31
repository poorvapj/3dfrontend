import Link from "next/link";
import { PageHeader, Table } from "@/components/ui";
import { fmtDateTime } from "@nws/shared/lib/format";
import { api, requireUser } from "@nws/shared/lib/server-api";

type Entry = { id: string; at: string; userName: string; action: string; entity: string; entityId: string | null; detail: unknown };

export default async function Audit({ searchParams }: { searchParams: Promise<{ entity?: string; page?: string }> }) {
  await requireUser("audit.view");
  const sp = await searchParams;
  const entity = sp.entity ?? "";
  const { rows, page, hasMore } = await api<{ rows: Entry[]; page: number; hasMore: boolean }>(`/admin/audit?${new URLSearchParams({ entity, page: sp.page ?? "1" })}`);
  const link = (p: number) => `?${new URLSearchParams({ entity, page: String(p) })}`;
  return (
    <>
      <PageHeader title="Audit log" description="Who did what, and when. Entries cannot be edited." />
      <form className="mb-3 flex items-end gap-2"><label><span className="label">Record type</span><input className="input" name="entity" defaultValue={entity} list="entities" /><datalist id="entities">{["Page", "Post", "Event", "Enquiry", "User", "MediaAsset", "SiteSetting"].map((e) => <option key={e}>{e}</option>)}</datalist></label><button className="btn-outline">Filter</button></form>
      <div className="panel"><Table head={["When", "Who", "Action", "Record", "Detail"]} rows={rows.map((a) => [fmtDateTime(a.at), a.userName, a.action, `${a.entity} ${a.entityId ?? ""}`, a.detail ? <code key="d" className="text-xs">{JSON.stringify(a.detail).slice(0, 160)}</code> : "—"])} /></div>
      <div className="mt-3 flex gap-3">
        {page > 1 && <Link className="btn-outline" href={link(page - 1)}>Newer</Link>}
        {hasMore && <Link className="btn-outline" href={link(page + 1)}>Older</Link>}
      </div>
    </>
  );
}
