import { MapFrame } from "./map-frame";
import Link from "./site-link";
import { ArrowRight, ArrowUpRight, BookOpen, Cctv, FileText, GraduationCap, Play, Trees, Users } from "lucide-react";
import { fmtDate } from "../lib/format";
import type { Block, FeedItem, LiveBlock, LiveContent, SiteSettings } from "../lib/types";
import { ElementTree } from "./elements";
import { ANIMATION_CSS, FONT_STACKS } from "../builder";
import { Gallery } from "./gallery";
import { Img } from "./img";
import { youtubeId } from "../lib/youtube";
import { HeroSlides, VideoFrame, WatchButton } from "./media";
import { Mosaic } from "./mosaic";
import { Words } from "./words";
import { PublicForm } from "./public-form";
import { Carousel, EventBoard } from "./showcase";

const TONE = { paper: "bg-paper", white: "bg-white", ink: "bg-ink-deep text-white on-dark", accent: "bg-brand-soft" };
const ACROSS: Record<number, string> = { 1: "grid-cols-1", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4", 5: "sm:grid-cols-3 lg:grid-cols-5", 6: "sm:grid-cols-3 lg:grid-cols-6" };
/** The editor's own number of columns, or the design's. */
const across = (columns: number | undefined, design: string) => (columns ? ACROSS[columns] : design);
/** True when white text reads better than dark text on this colour. */
export const isDark = (hex: string) => [0.299, 0.587, 0.114].reduce((sum, weight, n) => sum + weight * parseInt(hex.slice(1 + n * 2, 3 + n * 2), 16), 0) < 150;
const Paras = ({ text, className = "" }: { text: string; className?: string }) => (
  <>{text.split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i} data-move="text" className={`mt-5 whitespace-pre-line leading-[1.8] ${className}`}>{p}</p>)}</>
);
const isFile = (href: string) => /\.pdf($|\?)/i.test(href);
/** Documents open as files; pages navigate inside the site. */
const Go = ({ href, className, children }: { href: string; className: string; children: React.ReactNode }) =>
  isFile(href) ? <a href={href} target="_blank" rel="noreferrer" className={className}>{children}</a> : <Link href={href} className={className}>{children}</Link>;
const More = ({ href, label }: { href: string; label: string }) =>
  href && label ? <Go href={href} className="link-more mt-8">{label}<ArrowRight size={16} aria-hidden /></Go> : null;

function Head({ b, level = "h2", center }: { b: Block; level?: "h1" | "h2"; center?: boolean }) {
  const H = level;
  const rule = <span aria-hidden data-move={b.eyebrow ? "eyebrow" : "heading"} className={`mt-3 block h-[3px] w-20 bg-brand ${center ? "mx-auto" : ""}`} />;
  return (
    <div className={center ? "text-center" : ""}>
      {b.eyebrow && <><p data-move="eyebrow" className="text-xs font-semibold uppercase tracking-[0.2em] opacity-70">{b.eyebrow}</p>{rule}</>}
      {b.heading && <H data-move="heading" className="display mt-5 text-4xl uppercase leading-[1.1] sm:text-5xl"><Words text={b.heading} /></H>}
      {!b.eyebrow && b.heading && rule}
    </div>
  );
}

/** A centred section opening: label, rule, heading, a line of introduction and a link. */
function Intro({ b, level }: { b: Block; level: "h1" | "h2" }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <Head b={b} level={level} center />
      <Paras text={b.body} className="opacity-75" />
      <More href={b.href} label={b.cta} />
    </div>
  );
}

const date = (v: Date, options: Intl.DateTimeFormatOptions) => v.toLocaleDateString("en-IN", { ...options, timeZone: "Asia/Kolkata" });

function Feed({ source, items: all, columns, limit }: { source: string; items: FeedItem[]; columns?: number; limit?: number }) {
  const items = limit ? all.slice(0, limit) : all;
  if (!items.length) return <p className="mt-8 text-sm opacity-70">Nothing has been published here yet.</p>;
  if (source === "news" || source === "announcements")
    return (
      <ul className={`mt-12 grid gap-x-8 gap-y-12 ${across(columns, "md:grid-cols-3")}`}>
        {items.slice(0, limit ?? 3).map((p, n) => (
          <li key={p.id ?? p.slug}>
            <article className="group relative text-center">
              <div className="overflow-hidden bg-ink/10"><Img src={p.image || `/school/${["assembly", "little-readers", "kindergarten-room"][n % 3]}.webp`} alt={p.imageAlt ?? ""} sizes="(min-width: 768px) 33vw, 100vw" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-105" /></div>
              <div className="relative mx-6 -mt-8 bg-white px-4 pt-6 text-ink">
                <p className="text-xs uppercase tracking-[0.18em] text-muted">{fmtDate(p.publishAt ?? p.updatedAt)}</p>
                <h3 className="display mt-2 text-2xl leading-snug">{p.title}</h3>
                <Link href={`/news/${p.slug}`} className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] after:absolute after:inset-0 hover:text-brand-dark">Read story<Play size={10} aria-hidden /></Link>
              </div>
            </article>
          </li>
        ))}
      </ul>
    );
  if (source === "events") return <EventBoard events={items} />;
  if (source === "faculty" || source === "leadership")
    return (
      <ul className={`mt-12 grid gap-8 ${across(columns, "sm:grid-cols-2 lg:grid-cols-4")}`}>
        {items.map((p) => (
          <li key={p.id}>
            {p.photo && <Img src={p.photo} alt={p.name!} sizes="(min-width: 1024px) 25vw, 50vw" className="aspect-[4/5] w-full object-cover" />}
            <h3 className="display mt-4 text-2xl">{p.name}</h3>
            <p className="eyebrow mt-1">{p.role}</p>
            <p className="mt-2 text-sm opacity-80">{p.bio}</p>
          </li>
        ))}
      </ul>
    );
  if (source === "achievements")
    return (
      <ol className="mt-12 border-t border-current/15">
        {items.map((a) => (
          <li key={a.id} className="grid gap-2 border-b border-current/15 py-8 md:grid-cols-[8rem_1fr_1fr] md:gap-8">
            <span className="display text-3xl text-brand">{a.year}</span><h3 className="display text-2xl leading-snug">{a.title}</h3><p className="opacity-75">{a.description}</p>
          </li>
        ))}
      </ol>
    );
  if (source === "testimonials")
    return (
      <div className={`mt-12 grid gap-10 ${across(columns, "md:grid-cols-2")}`}>
        {items.map((t) => (
          <figure key={t.id} className="border-t-2 border-brand pt-6">
            <blockquote className="display text-2xl leading-snug">“{t.quote}”</blockquote>
            <figcaption className="mt-4 text-sm opacity-70">{t.author}{t.context && `, ${t.context}`}</figcaption>
          </figure>
        ))}
      </div>
    );
  if (source === "videos")
    return (
      <ul className={`mt-12 grid gap-8 ${across(columns, "md:grid-cols-2 lg:grid-cols-3")}`}>
        {items.map((v) => <li key={v.id}><VideoFrame url={v.url!} title={v.caption!} /><p className="display mt-3 text-lg">{v.caption}</p></li>)}
      </ul>
    );
  return <Gallery layout={items.length <= 8 ? "grid" : "masonry"} items={items.map((g) => ({ id: g.id!, url: g.url!, caption: g.caption!, album: g.album! }))} />;
}

function Contact({ b, s }: { b: Block; s: SiteSettings }) {
  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-5">
        <Head b={b} />
        <Paras text={b.body} className="opacity-80" />
        <dl className="mt-8 divide-y divide-current/15 border-y border-current/15">
          {[["Address", s.address], ["Phone", s.phone], ["Email", s.email], ["Office hours", s.officeHours]].filter(([, v]) => v).map(([k, v]) => (
            <div key={k} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-4 py-4"><dt className="eyebrow pt-1">{k}</dt><dd className="break-words">{v}</dd></div>
          ))}
        </dl>
      </div>
      {s.mapQuery && <MapFrame query={s.mapQuery} className="min-h-96 w-full border border-line lg:col-span-7" />}
    </div>
  );
}

function Hero({ b, first, level }: { b: LiveBlock; first: boolean; level: "h1" | "h2" }) {
  const slides = [{ src: b.image, alt: b.imageAlt }, ...b.items.filter((i) => i.image).map((i) => ({ src: i.image, alt: i.title }))].filter((s) => s.src);
  const film = b.items.find((i) => youtubeId(i.text))?.text;
  const H = level;
  const light = b.color ? !isDark(b.color) : false;
  return (
    <section style={{ "--shade": b.color || "var(--color-ink-deep)" } as React.CSSProperties} className={`relative isolate flex min-h-[min(46rem,calc(100svh-7rem))] items-end overflow-hidden bg-(--shade) ${light ? "text-ink" : "text-white"}`}>
      <HeroSlides slides={slides} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-(--shade)/70 via-(--shade)/10 to-transparent" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-(--shade)/70 via-(--shade)/30 via-45% to-transparent to-75%" />
      <div className="shell rise pb-20 pt-32 sm:pb-24">
        {b.eyebrow && <p data-move="eyebrow" className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.28em]"><span aria-hidden className="h-px w-10 bg-brand" />{b.eyebrow}</p>}
        <H data-move="heading" className="display mt-5 max-w-4xl text-5xl leading-[1.02] sm:text-7xl lg:text-[5.5rem]"><Words text={b.heading} /></H>
        <p data-move="text" className="mt-6 max-w-xl text-lg opacity-85">{b.body}</p>
        <div className="mt-9 flex flex-wrap gap-3">
          {b.cta && b.href && <Link href={b.href} className="btn-primary px-7 py-3.5">{b.cta}<ArrowRight size={16} aria-hidden /></Link>}
          {first && <Link href="/admission-enquiry" className="btn border-current/60 px-7 py-3.5 hover:bg-white hover:text-ink">Admission enquiry</Link>}
          {film && <WatchButton url={film} label="Watch the school tour" className="btn px-3 py-3.5 underline-offset-4 hover:underline" />}
        </div>
      </div>
    </section>
  );
}

function Render({ b, first, settings }: { b: LiveBlock; first: boolean; settings: SiteSettings }) {
  const H = first ? "h1" : "h2";
  if (b.type === "canvas") return <><style dangerouslySetInnerHTML={{ __html: ANIMATION_CSS }} /><ElementTree nodes={b.tree ?? []} /></>;
  if (b.type === "hero") return <Hero b={b} first={first} level={H} />;
  // A teaser with a "see all" link says nothing when there is nothing to show.
  if (b.type === "feed" && b.href && !b.feed?.length) return null;
  const dark = b.color ? isDark(b.color) : b.tone === "ink";
  const paint = b.color ? { backgroundColor: b.color } : undefined;
  const tone = b.color ? (dark ? TONE.ink : "text-ink") : TONE[b.tone];
  // Sections drawn on dark blue unless a colour says otherwise.
  const ground = b.color && !dark ? "text-ink" : "text-white on-dark";
  const tint = b.color ? { backgroundColor: b.color, opacity: 0.88 } : undefined;

  if (b.type === "stats")
    return (
      <section style={paint} className={`relative isolate overflow-hidden bg-ink ${ground}`}>
        {b.image && <Img src={b.image} alt="" className="focus-photo absolute inset-0 -z-20 h-full w-full object-cover" />}
        <div style={tint} className="absolute inset-0 -z-10 bg-ink/90" />
        <div className="shell reveal py-20 sm:py-24">
          <Head b={b} level={H} center />
          <dl className={`mt-14 grid gap-y-12 lg:divide-x lg:divide-current/20 ${across(b.columns, "grid-cols-2 lg:grid-cols-4")}`}>
            {b.items.map((i, n) => {
              const Icon = [Trees, Users, Cctv, GraduationCap, BookOpen][n % 5];
              return (
                <div key={n} className="flex flex-col items-center px-4 text-center">
                  <span aria-hidden className="grid size-24 place-items-center rounded-full bg-white text-ink"><Icon size={36} strokeWidth={1.3} /></span>
                  <dt className="order-2 mt-3 max-w-52 opacity-85">{i.text}</dt>
                  <dd className="display mt-6 text-6xl font-light sm:text-7xl">{i.title}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </section>
    );
  if (b.type === "links" && b.source === "bar")
    return (
      <nav aria-label={b.heading || "Quick links"} style={paint} className={`bg-ink ${ground}`}>
        <ul className="shell grid grid-cols-2 gap-y-1 py-3 md:grid-cols-3 lg:flex lg:justify-center lg:divide-x lg:divide-current/25 lg:py-5">
          {b.items.map((i, n) => <li key={n}><Go href={i.href} className="block px-3 py-3 text-center text-xs font-semibold uppercase tracking-[0.16em] hover:text-brand lg:px-9 lg:py-1">{i.title}</Go></li>)}
        </ul>
      </nav>
    );
  // A carousel runs to the edges of the window, so it sits outside the page column.
  if (b.type === "cards" && b.source === "carousel")
    return (
      <section style={paint} className={`${tone} overflow-hidden py-20 sm:py-24`}>
        <div className="shell"><Intro b={b} level={H} /></div>
        <Carousel items={b.items} label={b.heading} />
      </section>
    );
  if (b.type === "cta")
    return (
      <section style={paint} className={`relative isolate overflow-hidden bg-ink ${ground}`}>
        {b.image && <Img src={b.image} alt="" className="focus-photo absolute inset-0 -z-20 h-full w-full object-cover" />}
        <div style={tint} className="absolute inset-0 -z-10 bg-ink-deep/80" />
        <div className="shell reveal py-20 text-center sm:py-28">
          <Head b={b} level={H} center />
          <p className="mx-auto mt-5 max-w-xl opacity-85">{b.body}</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            {b.cta && b.href && <Link href={b.href} className="btn-primary px-7 py-3.5">{b.cta}<ArrowRight size={16} aria-hidden /></Link>}
            <Link href="/school-visit" className="btn border-current/60 px-7 py-3.5 hover:bg-white hover:text-ink">Visit the campus</Link>
          </div>
        </div>
      </section>
    );
  if (b.type === "quote")
    return (
      <section style={paint} className={tone}>
        <div className={`shell grid items-center gap-12 py-20 sm:py-28 lg:grid-cols-12 ${first ? "" : "reveal"}`}>
          <figure data-part={b.image ? "text" : undefined} className={b.image ? `lg:col-span-7 ${b.flip ? "lg:order-2" : ""}` : "mx-auto max-w-4xl text-center lg:col-span-12"}>
            {b.eyebrow && <figcaption data-move="eyebrow" className="eyebrow mb-6">{b.eyebrow}</figcaption>}
            <blockquote data-move="text" className="display text-3xl leading-[1.25] sm:text-[2.6rem]"><span aria-hidden className="text-brand">“</span>{b.body}<span aria-hidden className="text-brand">”</span></blockquote>
            <More href={b.href} label={b.cta} />
          </figure>
          {b.image && <div data-part="photo" className="lg:col-span-5"><Img src={b.image} alt={b.imageAlt} sizes="(min-width: 1024px) 40vw, 100vw" className="focus-photo aspect-[4/5] w-full rounded-t-full object-cover" /></div>}
        </div>
      </section>
    );
  // Two films are equals: the heading in the middle and the pair side by side, as on parents' feedback.
  if (b.type === "video" && b.items.length === 1) {
    const films = [{ href: b.href, title: b.heading, poster: b.image }, { href: b.items[0].href, title: b.items[0].title, poster: b.items[0].image }];
    return (
      <section style={paint} className={tone}>
        <div className={`shell py-20 sm:py-28 ${first ? "" : "reveal"}`}>
          <div className="mx-auto max-w-3xl text-center"><Head b={b} level={H} center /><Paras text={b.body} className="opacity-80" /></div>
          <ul className="mt-10 grid gap-5 md:grid-cols-2">
            {(b.flip ? [films[1], films[0]] : films).map((f, n) => <li key={n}><VideoFrame url={f.href} title={f.title} poster={f.poster || undefined} className="shadow-lg" /></li>)}
          </ul>
        </div>
      </section>
    );
  }
  if (b.type === "video")
    return (
      <section style={paint} className={tone}>
        <div className={`shell py-20 sm:py-28 ${first ? "" : "reveal"}`}>
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div data-part="text" className={`lg:col-span-5 ${b.flip ? "lg:order-2" : ""}`}><Head b={b} level={H} /><Paras text={b.body} className="opacity-80" /></div>
            <div data-part="photo" className="lg:col-span-7"><VideoFrame url={b.href} title={b.heading} poster={b.image} className="shadow-2xl" /></div>
          </div>
          {b.items.length > 0 && (
            <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {b.items.map((i, n) => <li key={n}><VideoFrame url={i.href} title={i.title} /><p className="display mt-3 text-lg">{i.title}</p></li>)}
            </ul>
          )}
        </div>
      </section>
    );

  const pictured = b.type === "cards" && b.items.some((i) => i.image);
  return (
    <section style={paint} className={`${tone} py-20 sm:py-28`}>
      <div className={first ? "shell" : "shell reveal"}>
        {b.type === "split" ? (
          <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-12">
            {/* Photographs swap sides with the background, so long pages keep a rhythm. */}
            <div data-part="photo" className={`relative lg:col-span-6 ${(b.tone === "paper") !== !!b.flip ? "lg:order-2" : ""}`}>
              <Img src={b.image || "/school/classroom-writing.webp"} alt={b.imageAlt || "A classroom at Neoteric World School"} eager={first} sizes="(min-width: 1024px) 50vw, 100vw" className="focus-photo aspect-[4/5] w-full object-cover sm:aspect-[5/4] lg:aspect-[4/5]" />
              {b.items[0]?.image && <Img src={b.items[0].image} alt={b.items[0].title} sizes="(min-width: 1024px) 24vw, 45vw" className="absolute -bottom-8 right-0 aspect-[4/3] w-1/2 border-8 border-white object-cover shadow-xl lg:-right-6" />}
              <span aria-hidden className="absolute -left-3 -top-3 h-24 w-24 border-l-2 border-t-2 border-brand" />
            </div>
            <div data-part="text" className="lg:col-span-6"><Head b={b} level={H} /><Paras text={b.body} className="opacity-80" /><More href={b.href} label={b.cta} /></div>
          </div>
        ) : b.type === "cards" ? (
          <>
            <Intro b={b} level={H} />
            {pictured ? (
              <ul className={`mt-14 grid gap-x-6 gap-y-12 ${across(b.columns, `sm:grid-cols-2 ${b.items.length % 4 === 0 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`)}`}>
                {b.items.map((i, n) => {
                  const body = (
                    <>
                      <div className="overflow-hidden">{i.image && <Img src={i.image} alt="" sizes="(min-width: 1024px) 33vw, 50vw" className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105" />}</div>
                      <h3 className="display mt-5 flex items-start justify-between gap-3 text-2xl leading-tight">{i.title}{i.href && <ArrowUpRight size={20} className="mt-1 shrink-0 text-brand transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden />}</h3>
                      <p className="mt-2 text-sm leading-relaxed opacity-75">{i.text}</p>
                    </>
                  );
                  return <li key={n}>{i.href ? <Go href={i.href} className="group block">{body}</Go> : <div className="group">{body}</div>}</li>;
                })}
              </ul>
            ) : (
              <ul className={`mt-14 grid gap-px border border-current/10 bg-current/10 ${across(b.columns, "sm:grid-cols-2 lg:grid-cols-3")}`}>
                {b.items.map((i, n) => (
                  <li key={n} style={paint} className={`${dark ? "bg-ink-deep" : b.tone === "paper" ? "bg-paper" : "bg-white"} relative p-7`}>
                    <h3 className="display text-2xl leading-tight">{i.href ? <Go href={i.href} className="underline-grow after:absolute after:inset-0">{i.title}</Go> : i.title}</h3>
                    {i.text && <p className="mt-3 text-sm leading-relaxed opacity-75">{i.text}</p>}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : b.type === "mosaic" ? (
          <><Intro b={b} level={H} /><Mosaic columns={b.columns ? ACROSS[b.columns] : undefined} grid={b.source === "grid"} pictures={b.items.filter((i) => i.image).map((i) => ({ url: i.image, caption: i.title }))} /></>
        ) : b.type === "steps" ? (
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4"><div className="lg:sticky lg:top-28"><Head b={b} level={H} /><Paras text={b.body} className="opacity-80" /></div></div>
            <ol className="border-t border-current/15 lg:col-span-8">
              {b.items.map((i, n) => (
                <li key={n} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-4 break-words border-b border-current/15 py-8 sm:grid-cols-[5rem_minmax(0,1fr)]">
                  <span aria-hidden className="display text-3xl text-brand sm:text-4xl">{String(n + 1).padStart(2, "0")}</span>
                  <div><h3 className="display text-2xl leading-snug">{i.title}</h3><p className="mt-3 leading-relaxed opacity-75">{i.text}</p></div>
                </li>
              ))}
            </ol>
          </div>
        ) : b.type === "table" ? (
          <div className="mx-auto max-w-5xl">
            <Head b={b} level={H} />
            <div className="mt-8 overflow-x-auto" tabIndex={0} role="region" aria-label={b.heading || "Table"}>
              <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                <thead><tr>{b.body.split("\n")[0]?.split("|").map((c, n) => <th key={n} scope="col" className="bg-ink px-4 py-3 font-semibold text-white">{c.trim()}</th>)}</tr></thead>
                <tbody>{b.body.split("\n").slice(1).filter(Boolean).map((row, r) => <tr key={r} className="border-b border-line odd:bg-ink/[0.025]">{row.split("|").map((c, n) => <td key={n} className="px-4 py-3 align-top">{c.trim()}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </div>
        ) : b.type === "links" ? (
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4"><Head b={b} level={H} /><Paras text={b.body} className="opacity-80" /></div>
            <ul className="border-t border-current/15 lg:col-span-8">
              {b.items.map((i, n) => (
                <li key={n} className="border-b border-current/15">
                  <Go href={i.href || "#"} className="group flex items-center gap-4 py-5">
                    {isFile(i.href) && <FileText size={22} className="shrink-0 text-brand" aria-hidden />}
                    <span className="min-w-0 flex-1"><span className="display block text-xl">{i.title}</span>{i.text && <span className="text-sm opacity-65">{i.text}</span>}</span>
                    <ArrowUpRight size={20} className="shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" aria-hidden />
                  </Go>
                </li>
              ))}
            </ul>
          </div>
        ) : b.type === "feed" ? (
          <>
            {/* News and events open from the left; galleries and people are centred. */}
            {["news", "events"].includes(b.source)
              ? <Head b={b} level={H} />
              : <Intro b={{ ...b, href: "", cta: "" }} level={H} />}
            <Feed source={b.source} items={b.feed ?? []} columns={b.columns} limit={b.limit} />
            {b.href && b.cta && <div className="mt-12 text-center"><Go href={b.href} className="btn-ink px-8 py-4 text-xs uppercase tracking-[0.18em]">{b.cta}</Go></div>}
          </>
        ) : b.type === "contact" ? (
          <Contact b={b} s={settings} />
        ) : b.type === "form" ? (
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5"><Head b={b} level={H} /><Paras text={b.body} className="opacity-80" /></div>
            <div data-move="form" id={b.source === "admission" ? "ask" : undefined} className="scroll-mt-28 border-t-4 border-brand bg-white p-6 text-ink shadow-[0_30px_60px_-30px_rgb(22_38_90/0.35)] sm:p-10 lg:col-span-7"><PublicForm kind={b.source as "admission" | "contact" | "career"} /></div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl"><Head b={b} level={H} /><Paras text={b.body} className="text-lg opacity-85" /><More href={b.href} label={b.cta} /></div>
        )}
      </div>
    </section>
  );
}

/** Hands a section's own lettering to the stylesheet without adding a box around it. */
export function Lettered({ look: { heading: h, body: p, align }, children }: { look: NonNullable<Block["look"]>; children: React.ReactNode }) {
  return (
    <div className="contents" data-hf={h?.font || undefined} data-hs={h?.size || undefined} data-hb={h?.bold || undefined} data-hi={h?.italic || undefined}
      data-pf={p?.font || undefined} data-ps={p?.size || undefined} data-pb={p?.bold || undefined} data-pi={p?.italic || undefined} data-align={align || undefined}
      style={{ ...(h?.font && { "--hf": FONT_STACKS[h.font] }), ...(p?.font && { "--pf": FONT_STACKS[p.font] }) } as React.CSSProperties}>
      {children}
    </div>
  );
}

/** Puts dragged lettering where the editor left it; the stylesheet does it on wide screens only. */
export function Moved({ moved, children }: { moved: Partial<Record<string, { x: number; y: number }>>; children: React.ReactNode }) {
  const parts = Object.entries(moved).flatMap(([part, at]) => (at ? [[part, at] as const] : []));
  return (
    <div className="contents" data-moved={parts.map(([part]) => part).join(" ")} style={Object.fromEntries(parts.map(([part, at]) => [`--mv-${part}`, `${at.x}px ${at.y}px`])) as React.CSSProperties}>
      {children}
    </div>
  );
}

export function Blocks({ content, settings, offset = 0 }: { content: LiveContent; settings: SiteSettings; offset?: number }) {
  return <>{content.blocks.map((b, i) => {
    const section = <Render key={i} b={b} first={i + offset === 0} settings={settings} />;
    const framed = b.focus
      ? <div key={i} className="contents" data-focus style={{ "--fx": `${b.focus.x}%`, "--fy": `${b.focus.y}%`, "--fz": b.focus.zoom / 100, "--cut": 1 - 100 / b.focus.zoom } as React.CSSProperties}>{section}</div>
      : section;
    const placed = b.moved ? <Moved key={i} moved={b.moved}>{framed}</Moved> : framed;
    return b.look ? <Lettered key={i} look={b.look}>{placed}</Lettered> : placed;
  })}</>;
}
