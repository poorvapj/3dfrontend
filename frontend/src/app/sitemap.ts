import type { MetadataRoute } from "next";
import { api } from "@nws/shared/lib/server-api";

export const dynamic = "force-dynamic";
type Entry = { slug: string; updatedAt: string };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const { pages, posts } = await api<{ pages: Entry[]; posts: Entry[] }>("/public/sitemap");
  return [
    ...pages.map((p) => ({ url: `${base}/${p.slug === "home" ? "" : p.slug}`, lastModified: p.updatedAt })),
    ...["news", "events", "apply"].map((s) => ({ url: `${base}/${s}` })),
    ...posts.map((p) => ({ url: `${base}/news/${p.slug}`, lastModified: p.updatedAt })),
  ];
}
