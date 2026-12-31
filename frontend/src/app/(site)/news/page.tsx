import { Breadcrumbs } from "@/lib/breadcrumbs";
import Link from "next/link";
import { Img } from "@nws/shared/components/img";
import { fmtDate } from "@nws/shared/lib/format";
import { publicApi } from "@nws/shared/lib/server-api";
import type { PostCard } from "@nws/shared/lib/types";

export const metadata = { description: "News and blog posts from Neoteric World School, Gwalior.", title: "Blog & News", alternates: { canonical: "/news" } };

export default async function News({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const wanted = Math.max(1, Math.floor(Number((await searchParams).page)) || 1);
  const { posts, page, hasMore } = await publicApi<{ posts: PostCard[]; page: number; hasMore: boolean }>(`/public/news?page=${wanted}`);
  const [lead, ...rest] = posts;
  return (
    <>
      <Breadcrumbs title="Blog & News" path="/news" />
      <header data-header="plain" className="border-b border-line bg-paper">
        <div className="shell py-16 sm:py-20">
          <p className="eyebrow">From the school</p>
          <h1 className="display mt-4 text-5xl sm:text-7xl">Blog &amp; News</h1>
        </div>
      </header>
      <div className="shell py-16 sm:py-20">
        {!lead && <p className="text-muted">Nothing has been published yet.</p>}
        {lead && (
          <article className="group grid items-center gap-10 border-b border-line pb-14 lg:grid-cols-12">
            {lead.image && <div className="overflow-hidden lg:col-span-7"><Img src={lead.image} alt={lead.imageAlt ?? ""} eager className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>}
            <div className="lg:col-span-5">
              <p className="eyebrow">{lead.kind === "NEWS" ? "Article" : "Announcement"} · {fmtDate(lead.publishAt ?? lead.updatedAt)}</p>
              <h2 className="display mt-4 text-4xl leading-tight"><Link className="underline-grow" href={`/news/${lead.slug}`}>{lead.title}</Link></h2>
              <p className="mt-4 text-ink-soft">{lead.excerpt}</p>
            </div>
          </article>
        )}
        <ul className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <li key={p.slug}>
              <article className="group">
                {p.image && <div className="overflow-hidden"><Img src={p.image} alt={p.imageAlt ?? ""} sizes="(min-width: 1024px) 33vw, 50vw" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>}
                <p className="mt-5 text-xs uppercase tracking-[0.18em] text-muted">{fmtDate(p.publishAt ?? p.updatedAt)}</p>
                <h2 className="display mt-2 text-2xl leading-snug"><Link className="underline-grow" href={`/news/${p.slug}`}>{p.title}</Link></h2>
              </article>
            </li>
          ))}
        </ul>
        <div className="mt-14 flex gap-3">
          {page > 1 && <Link className="btn-outline" href={`/news?page=${page - 1}`}>Newer</Link>}
          {hasMore && <Link className="btn-outline" href={`/news?page=${page + 1}`}>Older</Link>}
        </div>
      </div>
    </>
  );
}
