import { Badge, PageHeader, Table } from "@/components/ui";
import { api, requireUser } from "@nws/shared/lib/server-api";

export default async function System() {
  await requireUser("system.view");
  const checks = await api<{ name: string; ok: boolean; detail: string }[]>("/admin/system");
  return (
    <>
      <PageHeader title="System health" description="Checked each time this page is opened. Uptime monitors can use /api/v1/health." />
      <div className="panel">
        <Table head={["Check", "State", "Detail"]} rows={checks.map((c) => [c.name, <Badge key="s" value={c.ok ? "OK" : "CHECK"} />, c.detail])} />
      </div>
    </>
  );
}
