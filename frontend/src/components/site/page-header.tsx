// Inner page headers. Each section of the school has its own composition; the words and the photograph
// come from the page editor ("header and sharing image").
import Link from "next/link";
import { Img } from "@nws/shared/components/img";
import { isDark, Lettered, Moved } from "@nws/shared/components/blocks";
import { Words } from "@nws/shared/components/words";
import type { PublicPage } from "@nws/shared/lib/types";

function Crumbs({ page, light }: { page: PublicPage; light?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className={`text-xs uppercase tracking-[0.2em] ${light ? "text-white/80" : "text-ink-soft"}`}>
      <Link href="/" className="inline-flex min-h-[45px] min-w-[45px] items-center justify-center hover:underline">Home</Link>{page.section && page.section !== page.title && ` / ${page.section}`} / {page.title}
    </nav>
  );
}

/** The other pages of this section, as a quiet strip under the header. */
function Siblings({ page }: { page: PublicPage }) {
  if (page.siblings.length < 2) return null;
  return (
    <nav aria-label={`${page.section} pages`} className="border-b border-line bg-white">
      <ul className="shell no-scrollbar flex gap-x-4 overflow-x-auto lg:flex-wrap">
        {page.siblings.map((s) => <li key={s.slug} className="shrink-0"><Link href={`/${s.slug}`} aria-current={s.slug === page.slug ? "page" : undefined} className="block border-b-2 border-transparent py-4 text-sm font-semibold text-ink-soft hover:text-ink aria-[current=page]:border-brand aria-[current=page]:text-ink">{s.title}</Link></li>)}
      </ul>
    </nav>
  );
}

function Header({ page }: { page: PublicPage }) {
  const summary = page.content.summary;
  const photo = page.ogImage;
  const title = <h1 data-move="heading" className="display mt-5 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl"><Words text={page.title} /></h1>;
  const lead = (className: string) => summary && <p data-move="text" className={`mt-5 max-w-xl text-lg leading-relaxed ${className}`}>{summary}</p>;

  // Campus and student life are best shown: a large photograph beside the title, kept close to its own
  // proportions so that people are not cut off.
  if (photo && (page.section === "Campus" || page.section === "Student Life"))
    return (
      <header data-header="cinematic" className="on-dark bg-ink-deep text-white">
        <div className="shell grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-12">
          <div className="rise lg:col-span-5"><Crumbs page={page} light />{title}<span aria-hidden className="mt-7 block h-px w-24 bg-brand" />{lead("text-white/85")}</div>
          <Img src={photo} alt="" eager sizes="(min-width: 1024px) 58vw, 100vw" className="aspect-[4/3] w-full rounded-lg object-cover object-[center_20%] lg:col-span-7" />
        </div>
      </header>
    );

  // About: editorial, a wide title column with a portrait-shaped photograph beside it.
  if (photo && page.section === "About")
    return (
      <header data-header="editorial" className="bg-paper">
        <div className="shell grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-12">
          <div className="rise lg:col-span-6"><Crumbs page={page} />{title}<span aria-hidden className="mt-7 block h-px w-24 bg-brand" />{lead("text-ink-soft")}</div>
          <Img src={photo} alt="" eager sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[4/3] w-full rounded-tl-[7rem] object-cover object-[center_25%] lg:col-span-6" />
        </div>
      </header>
    );

  // Academics: a navy half and a photograph half, edge to edge.
  if (photo && page.section === "Academics")
    return (
      <header data-header="split" className="on-dark grid bg-ink-deep text-white lg:grid-cols-2">
        <div className="rise flex flex-col justify-center px-5 py-16 sm:px-12 lg:py-24 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))]"><Crumbs page={page} light />{title}<span aria-hidden className="mt-7 block h-px w-24 bg-brand" />{lead("text-white/80")}</div>
        <div className="relative min-h-72"><Img src={photo} alt="" eager sizes="(min-width: 1024px) 50vw, 100vw" className="absolute inset-0 h-full w-full object-cover object-[center_25%]" /></div>
      </header>
    );

  // Admissions: the next step is the point of the page.
  if (page.section === "Admissions")
    return (
      <header data-header="action" className="bg-brand-soft">
        <div className="shell grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-12">
          <div className="rise lg:col-span-7">
            <Crumbs page={page} />{title}{lead("text-ink-soft")}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/apply" className="btn-primary px-7 py-3.5">Apply online</Link>
              <Link href="/admission-enquiry#ask" className="btn-outline px-7 py-3.5">Ask a question</Link>
            </div>
          </div>
          {photo && <Img src={photo} alt="" eager sizes="(min-width: 1024px) 40vw, 100vw" className="aspect-square w-full max-w-md justify-self-end rounded-full object-cover lg:col-span-5" />}
        </div>
      </header>
    );

  // Contact, policies and other reference pages stay quiet.
  return (
    <header data-header="plain" className="border-b border-line bg-paper">
      <div className="shell py-16 sm:py-20"><Crumbs page={page} />{title}{lead("text-ink-soft")}</div>
    </header>
  );
}

export function PageHeader({ page }: { page: PublicPage }) {
  const { look, color, moved } = page.content;
  let header = <Header page={page} />;
  if (moved) header = <Moved moved={moved}>{header}</Moved>;
  if (look) header = <Lettered look={look}>{header}</Lettered>;
  if (color) header = <div className="contents" data-page-colour={isDark(color) ? "dark" : "light"} style={{ "--page-shade": color } as React.CSSProperties}>{header}</div>;
  return <>{header}<Siblings page={page} /></>;
}
