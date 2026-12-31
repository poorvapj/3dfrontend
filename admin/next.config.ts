import { readdirSync } from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";
import { securityHeaders } from "../shared/src/headers";

// Rewrites are fixed at build time: set BACKEND_URL and SITE_URL before `next build`.
const backend = process.env.BACKEND_URL ?? "http://127.0.0.1:4100";
const site = process.env.SITE_URL ?? "http://localhost:3000";

// The website's photographs, listed while building: a host that runs this app on its own (Vercel) does not
// have the website's folder at run time.
const photos = readdirSync(path.join(process.cwd(), "../frontend/public/school")).filter((n) => /\.(webp|jpe?g|png)$/i.test(n)).sort();

const config: NextConfig = {
  poweredByHeader: false,
  // Keeps this app's scripts and styles apart from the website's when both share one address.
  assetPrefix: "/admin-static",
  transpilePackages: ["@nws/shared"],
  env: { SITE_URL: site, PREVIEW_SITE: site, WEBSITE_PHOTOS: photos.join("|") },
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
      { source: "/media/:name", destination: `${backend}/media/:name` },
      // The school's photographs live with the website; page previews show them from there.
      { source: "/school/:path*", destination: `${site}/school/:path*` },
    ];
  },
  async redirects() {
    return [{ source: "/", destination: "/admin", permanent: false }];
  },
  async headers() {
    return securityHeaders;
  },
};
export default config;
