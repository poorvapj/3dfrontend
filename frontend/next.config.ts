import type { NextConfig } from "next";
import { securityHeaders } from "../shared/src/headers";

// The API is reached through this site's own address, so the session cookie stays same-origin.
// Rewrites are fixed at build time: set BACKEND_URL before `next build`.
const backend = process.env.BACKEND_URL ?? "http://127.0.0.1:4100";

// The admin panel is a separate app, shown under this site's address (/admin, /login and so on).
const admin = process.env.ADMIN_APP_URL ?? "http://localhost:3002";
const ADMIN_ROUTES = ["/admin", "/admin/:path+", "/admin-static/:path+", "/login", "/account/:path+", "/forgot-password", "/reset-password", "/preview/:path+", "/forbidden"];

// Addresses of the previous website, so old links and search results keep working.
const MOVED: [string, string][] = [
  ["/contact-us", "/contact"], ["/from-the-principals-desk", "/principals-message"], ["/why-to-choose-neoteric-world-school", "/why-neoteric"],
  ["/calendar-26-27", "/school-calendar"], ["/blog", "/news"], ["/chief-guests-valuable-remarks", "/chief-guests"], ["/houses-society", "/houses-and-clubs"],
  ["/magazine-24-25", "/magazine"], ["/life-at-neoteric-world-school", "/student-life"], ["/terms-conditions", "/terms"], ["/career", "/careers"],
  ["/campus", "/facilities"], ["/our-unique-features", "/why-neoteric"], ["/gallery-2", "/gallery"], ["/parents-and-careers", "/career-guidance"],
  ["/school-prospectus", "/documents/prospectus-2026-27.pdf"], ["/fee-structure-2024-2025", "/fee-structure"],
];

const config: NextConfig = {
  async redirects() {
    return [
      ...MOVED.map(([source, destination]) => ({ source, destination, permanent: true })),
      // Blog articles used to live at the top level of the site.
      { source: "/:slug((?:best|most|safe|top|beyond|neoteric|secure|schools|choosing)-[a-z0-9-]*gwalior[a-z0-9-]*)", destination: "/news/:slug", permanent: true },
    ];
  },
  poweredByHeader: false,
  transpilePackages: ["@nws/shared"],
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
      { source: "/media/:name", destination: `${backend}/media/:name` },
      ...ADMIN_ROUTES.map((source) => ({ source, destination: `${admin}${source}` })),
    ];
  },
  async headers() {
    // The school's photographs and documents rarely change: browsers may keep them for a day, then reuse
    // them while fetching a fresh copy. Pages and API replies are not affected.
    const keep = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];
    return [...securityHeaders, ...["/school/:path*", "/documents/:path*"].map((source) => ({ source, headers: keep }))];
  },
};
export default config;
