import type { MetadataRoute } from "next";
import { isStaging } from "@nws/shared/staging";

// Read at run time, so that a staging copy is never offered to search engines.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  if (isStaging()) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", disallow: ["/api", "/admin", "/preview"] }, sitemap: `${process.env.SITE_URL ?? "http://localhost:3000"}/sitemap.xml` };
}
