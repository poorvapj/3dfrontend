import Link from "next/link";
import { Badge, PageHeader, Stat, Table } from "@/components/ui";
import { api, requireUser } from "@nws/shared/lib/server-api";

type Entry = { href: string; kind: string; title: string; description: string | null; problems: string[] };

export default async function Seo() {
  await requireUser("seo.view");
  const rows = await api<Entry[]>("/admin/seo");
  const bad = rows.filter((r) => r.problems.length);
  return (
    <>
      <PageHeader title="SEO" description="What search engines see for every live page and article. Open one to edit its title and description." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Live pages and articles" value={rows.length} />
        <Stat label="With something to fix" value={bad.length} />
        <Stat label="Sitemap" value="XML" href={`${process.env.SITE_URL}/sitemap.xml`} />
      </div>
      <div className="panel">
        <Table head={["Type", "Title", "Description", "Check"]} rows={[...bad, ...rows.filter((r) => !r.problems.length)].map((r) => [
          r.kind, <Link key="l" href={r.href} className="font-semibold underline">{r.title}</Link>, r.description ?? "—",
          r.problems.length ? <span key="p" className="text-amber-700">{r.problems.join(". ")}</span> : <Badge key="ok" value="OK" />,
        ])} />
      </div>
    </>
  );
}
