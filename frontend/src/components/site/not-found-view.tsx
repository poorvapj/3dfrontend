import Link from "next/link";
import Image from "next/image";

const LINKS = [["/", "Home"], ["/admissions", "Admissions"], ["/academics", "Academics"], ["/news", "Blog & news"], ["/contact", "Contact"]];

/** Inside the site layout there is already a <main>, so the caller says which element to use. */
export function NotFoundView({ as: Tag }: { as: "main" | "div" }) {
  return (
    <Tag className="on-dark relative isolate grid min-h-dvh place-items-center overflow-hidden bg-ink-deep px-5 py-20 text-center text-white">
      <Image src="/school/neoteric-formation.webp" alt="" fill sizes="100vw" className="-z-20 object-cover" />
      <div className="absolute inset-0 -z-10 bg-ink-deep/85" />
      <div>
        <span className="mx-auto grid size-24 place-items-center rounded-full bg-white"><Image src="/logo.png" alt="" width={72} height={72} /></span>
        <p className="eyebrow mt-8">Error 404</p>
        <h1 className="display mt-3 text-6xl sm:text-7xl">This page has moved</h1>
        <p className="mt-5 text-white/75">We could not find what you were looking for. These might help:</p>
        <ul className="mt-9 flex flex-wrap justify-center gap-3">
          {LINKS.map(([href, label]) => <li key={href}><Link href={href} className="btn border-white/50 px-5 py-3 text-white hover:bg-white hover:text-ink">{label}</Link></li>)}
        </ul>
      </div>
    </Tag>
  );
}
