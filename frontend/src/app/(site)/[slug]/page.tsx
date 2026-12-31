import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { PageHeader } from "@/components/site/page-header";
import { Blocks } from "@nws/shared/components/blocks";
import { getLayout, publicApi } from "@nws/shared/lib/server-api";
import type { PublicPage } from "@nws/shared/lib/types";

type Props = { params: Promise<{ slug: string }> };
// Page addresses are lower case. Someone who types or links "/ABC" is sent to "/abc" instead of an error.
const load = async (params: Props["params"]) => {
  const { slug } = await params;
  if (slug !== slug.toLowerCase()) permanentRedirect(`/${encodeURIComponent(slug.toLowerCase())}`);
  return publicApi<PublicPage>(`/public/pages/${encodeURIComponent(slug)}`);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await load(params);
  // Each page describes itself: what was written for search, the line under its title, or its own first words.
  const words = page.content.blocks.map((b) => b.body || b.items.map((i) => i.text).find(Boolean)).find(Boolean)?.replace(/\s+/g, " ").trim();
  const description = page.seoDescription || page.content.summary
    || (words && words.length > 40 ? (words.length > 155 ? `${words.slice(0, 155).replace(/\s+\S*$/, "")}…` : words) : `${page.title} at Neoteric World School, Gwalior.`);
  return {
    title: page.seoTitle || page.title,
    alternates: { canonical: `/${page.slug}` },
    description,
    ...(page.ogImage && { openGraph: { images: [page.ogImage] } }),
  };
}

export default async function CmsPage({ params }: Props) {
  const [page, { settings }] = await Promise.all([load(params), getLayout()]);
  const { content } = page;
  const hasHero = content.blocks[0]?.type === "hero";
  // Tells search engines where the page sits in the site.
  const trail = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Home", "/"], [page.title, `/${page.slug}`]].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: new URL(path, process.env.SITE_URL ?? "http://localhost:3000").href })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(trail).replace(/</g, "\\u003c") }} />
      {!hasHero && <PageHeader page={page} />}
      <Blocks content={content} settings={settings} offset={hasHero ? 0 : 1} />
    </>
  );
}
