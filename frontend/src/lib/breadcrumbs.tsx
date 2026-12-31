/** Structured data that tells search engines where a page sits: Home, then this page. */
export function Breadcrumbs({ title, path }: { title: string; path: string }) {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  const trail = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Home", "/"], [title, path]].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: new URL(p, base).href })) };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(trail).replace(/</g, "\\u003c") }} />;
}
