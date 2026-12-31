// A link in website content. When it leads into the other app it is a plain link, because Next cannot
// navigate or prefetch across apps.
import Link from "next/link";

const ADMIN_PATHS = /^\/(admin|login|account|forgot-password|reset-password|preview|forbidden)(\/|\?|#|$)/;

export default function SiteLink({ href, ...props }: Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string }) {
  // Set only in the admin app, where page previews must point back at the website.
  const website = process.env.PREVIEW_SITE;
  if (website && href.startsWith("/") && !ADMIN_PATHS.test(href)) return <a {...props} href={website + href} target="_blank" rel="noreferrer" />;
  if (!website && ADMIN_PATHS.test(href)) return <a {...props} href={href} />;
  return <Link {...props} href={href} />;
}
