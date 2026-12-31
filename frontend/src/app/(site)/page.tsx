import type { Metadata } from "next";
import { Blocks } from "@nws/shared/components/blocks";
import { getLayout, publicApi } from "@nws/shared/lib/server-api";
import type { PublicPage } from "@nws/shared/lib/types";

const load = () => publicApi<PublicPage>("/public/pages/home");

export async function generateMetadata(): Promise<Metadata> {
  const p = await load();
  return {
    alternates: { canonical: "/" },
    ...(p.seoTitle && { title: { absolute: p.seoTitle } }),
    ...(p.seoDescription && { description: p.seoDescription }),
    ...(p.ogImage && { openGraph: { images: [p.ogImage] } }),
  };
}

export default async function Home() {
  const [{ content }, { settings }] = await Promise.all([load(), getLayout()]);
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  // Only facts the school has entered under "School details" are told to search engines.
  const school = {
    "@context": "https://schema.org", "@type": "School", name: settings.schoolName, url: base, logo: `${base}/logo.png`,
    address: settings.address || undefined, telephone: settings.phone || undefined, email: settings.email || undefined,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(school).replace(/</g, "\\u003c") }} />
      <Blocks content={content} settings={settings} />
    </>
  );
}
