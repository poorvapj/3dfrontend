// Server-side reads from the API. The visitor's cookie is passed on, so the API decides what they may see.
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { stagingHeaders } from "../staging";
import type { Layout, Me, User } from "./types";

const BASE = `${process.env.BACKEND_URL ?? "http://127.0.0.1:4100"}/api/v1`;

export const api = cache(async <T>(path: string): Promise<T> => {
  const res = await fetch(BASE + path, { cache: "no-store", headers: { cookie: (await cookies()).toString(), ...stagingHeaders() } });
  if (res.status === 401) redirect("/login");
  if (res.status === 403) redirect("/forbidden");
  if (res.status === 404) notFound();
  if (!res.ok) {
    const requestId = res.headers.get("x-request-id");
    throw new Error(`The API answered ${res.status}.${requestId ? ` (request ${requestId})` : ""}`);
  }
  return ((await res.json()) as { data: T }).data;
}) as <T>(path: string) => Promise<T>;

/**
 * For genuinely public content only (published pages/news/events/layout) — never for anything under
 * `/admin` or `/auth`, and never anything `requireUser`/`getMe` touch. Unlike `api()`, this does not
 * forward the visitor's cookie: the public endpoints it calls (`/public/*`) only ever return published
 * content (`liveWhere()` on the backend enforces this regardless of caller), so the response does not
 * vary by visitor — forwarding the cookie here would do nothing but widen the cache key for no reason.
 *
 * NOTE: as of this change, `(site)/layout.tsx` still sets `export const dynamic = "force-dynamic"`
 * (needed for its splash-cookie read), which makes Next.js skip its Data Cache for every fetch in the
 * whole `(site)` route tree regardless of this function's own cache/revalidate setting. So right now
 * this function behaves identically to `api()` in practice (always a fresh fetch) — the `revalidate`
 * value below only takes effect once that layout-level flag is resolved (tracked separately; the
 * splash-cookie handling itself was deliberately left untouched here, pending approval). This function
 * is still introduced now so that resolving the layout flag later is a one-line change, not a redesign.
 */
export const publicApi = cache(async <T>(path: string): Promise<T> => {
  const res = await fetch(BASE + path, { next: { revalidate: 60 }, headers: { ...stagingHeaders() } });
  if (res.status === 404) notFound();
  if (!res.ok) {
    const requestId = res.headers.get("x-request-id");
    throw new Error(`The API answered ${res.status}.${requestId ? ` (request ${requestId})` : ""}`);
  }
  return ((await res.json()) as { data: T }).data;
}) as <T>(path: string) => Promise<T>;

export const getLayout = () => publicApi<Layout>("/public/layout");
export const getMe = () => api<Me>("/auth/me");

/** For admin screens. The API enforces permissions again on every request. */
export async function requireUser(permission?: string): Promise<User> {
  const { user } = await getMe();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/account/password");
  if (user.mustEnrolMfa) redirect("/account/security");
  if (permission && !user.permissions.includes(permission)) redirect("/forbidden");
  return user;
}
