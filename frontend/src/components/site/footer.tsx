import Image from "next/image";
import Link from "@nws/shared/components/site-link";
import type { Nav, SiteSettings } from "@nws/shared/lib/types";

/** Short marks for the social circles. */
const MARK: Record<string, string> = { Facebook: "f", Instagram: "ig", YouTube: "▶", LinkedIn: "in" };
const Title = ({ children }: { children: string }) => (
  <>
    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">{children}</p>
    <span aria-hidden className="mx-auto mt-3 mb-6 block h-[3px] w-20 bg-brand" />
  </>
);

const PLACE = ["lg:order-1", "lg:order-2", "lg:order-3"];

export function Footer({ nav, s }: { nav: Nav; s: SiteSettings }) {
  const social = nav.footer.filter((i) => i.column === "Follow");
  const useful = nav.footer.filter((i) => i.column !== "Follow");
  const phone = s.phone.split("·")[0].trim();
  const columns = (s.footerOrder || "").split(",");
  const place = (name: string) => PLACE[columns.indexOf(name)] ?? "";
  return (
    <footer className="border-t border-line bg-white text-ink-soft">
      <div className="shell grid gap-12 py-20 text-center lg:grid-cols-3">
        <address className={`not-italic ${place("contact")}`}>
          <Title>Contact details</Title>
          <ul className="space-y-3 text-sm">
            <li className="font-semibold">{s.schoolName}</li>
            <li className="mx-auto max-w-xs">{s.address}</li>
            <li><a href={`tel:${phone.replace(/\s/g, "")}`} className="underline-grow inline-flex min-h-11 items-center justify-center">{s.phone}</a></li>
            <li className="break-words"><a href={`mailto:${s.email}`} className="underline-grow inline-flex min-h-11 items-center justify-center">{s.email}</a></li>
            <li>{s.officeHours}</li>
            {s.mapQuery && <li><a href={`https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}`} target="_blank" rel="noreferrer" className="underline-grow inline-flex min-h-11 items-center justify-center">Find us on Google Maps</a></li>}
          </ul>
        </address>
        <div className={`max-lg:-order-1 ${place("logo")}`}>
          <Image src="/logo.png" alt={s.schoolName} width={180} height={180} className="mx-auto" />
          <p className="mt-4">{s.tagline}</p>
          <ul className="mt-6 flex justify-center gap-3">
            {social.map((i) => <li key={i.id}><a href={i.href} target="_blank" rel="noreferrer" aria-label={i.label} className="grid size-11 place-items-center rounded-full border border-ink/30 text-sm font-bold text-ink hover:bg-ink hover:text-white">{MARK[i.label] ?? i.label.slice(0, 2)}</a></li>)}
          </ul>
        </div>
        <nav aria-label="Useful links" className={place("links")}>
          <Title>Useful links</Title>
          <ul className="space-y-3 text-sm">
            {useful.map((i) => <li key={i.id}><Link className="underline-grow inline-flex min-h-11 items-center justify-center" href={i.href}>{i.label}</Link></li>)}
          </ul>
        </nav>
      </div>
      <div className="shell flex flex-wrap justify-between gap-4 border-t border-line py-7 text-xs">
        <p>© {new Date().getFullYear()} {s.schoolName}. {s.footerNote}</p>
        <p className="flex gap-6 font-semibold uppercase tracking-[0.18em]">
          <Link className="inline-flex min-h-11 items-center" href="/privacy-policy">Privacy policy</Link>
          <Link className="inline-flex min-h-11 items-center" href="/terms">Terms</Link>
          <Link className="inline-flex min-h-11 items-center" href="/login">Staff login</Link>
        </p>
      </div>
    </footer>
  );
}
