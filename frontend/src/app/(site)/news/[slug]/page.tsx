import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { fmtDate } from "@nws/shared/lib/format";
import { publicApi } from "@nws/shared/lib/server-api";
import type { PostCard } from "@nws/shared/lib/types";

type Props = { params: Promise<{ slug: string }> };
type Article = PostCard & { body: string; seoTitle: string | null; seoDescription: string | null };
const load = async (params: Props["params"]) => publicApi<Article>(`/public/news/${encodeURIComponent((await params).slug)}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load(params);
  return { alternates: { canonical: `/news/${p.slug}` }, title: p.seoTitle ?? p.title, description: p.seoDescription ?? p.excerpt, openGraph: p.image ? { images: [p.image] } : undefined };
}

export default async function Page({ params }: Props) {
  const p = await load(params);
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const about = { "@context": "https://schema.org", "@type": p.kind === "NEWS" ? "NewsArticle" : "Article", headline: p.title, description: p.excerpt, datePublished: p.publishAt ?? p.updatedAt, dateModified: p.updatedAt, ...(p.image && { image: new URL(p.image, site).href }), publisher: { "@type": "Organization", name: "Neoteric World School" } };
  return (
    <article className="mx-auto max-w-3xl px-5 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replace(/</g, "\\u003c") }} />
      <Link href="/news" className="text-sm underline">All news</Link>
      <p className="eyebrow mt-8">{p.kind === "NEWS" ? "Article" : "Announcement"} · {fmtDate(p.publishAt ?? p.updatedAt)}</p>
      <h1 className="display mt-2 text-4xl sm:text-5xl">{p.title}</h1>
      <p className="mt-4 text-xl text-ink-soft">{p.excerpt}</p>
      {/* Dimensions aren't known ahead of time (an editor can upload any size), so this uses `fill`
          against a sized, position-relative box instead — same visual box as before (same aspect
          ratio, same object-fit), just resized/format-negotiated by Next instead of served as-is. */}
      {p.image && (
        <div className="relative mt-10 aspect-[16/9] w-full overflow-hidden">
          <Image src={p.image} alt={p.imageAlt ?? ""} fill sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
        </div>
      )}
      {p.body.split(/\n{2,}/).map((para, i) => <p key={i} className="mt-5 whitespace-pre-line text-lg leading-relaxed">{para}</p>)}
    </article>
  );
}
