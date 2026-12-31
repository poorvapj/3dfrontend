import { Search } from "lucide-react";
import { Empty, PageHeader } from "@/components/ui";
import { PageGrid } from "@/components/app/page-cards";
import { api, requireUser } from "@nws/shared/lib/server-api";
import type { PageCard } from "@nws/shared/lib/types";

export const metadata = { title: "Visual builder" };

export default async function Builders({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser("builder.view");
  const q = String((await searchParams).q ?? "").trim().toLowerCase();
  const pages = (await api<PageCard[]>("/admin/pages")).filter((p) => `${p.title} ${p.slug}`.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <>
      <PageHeader title="Visual builder" description="Design any page by drag and drop. Nothing reaches the website until you publish." />
      <form className="mb-4 flex max-w-md gap-2" role="search"><span className="relative flex-1"><Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" /><input className="input pl-10" name="q" defaultValue={q} placeholder="Find a page" aria-label="Find a page" /></span><button className="btn-outline">Search</button></form>
      {pages.length ? <PageGrid pages={pages} main="builder" canDelete={user.permissions.includes("pages.delete")} /> : <div className="panel"><Empty text="No page matches." /></div>}
    </>
  );
}
