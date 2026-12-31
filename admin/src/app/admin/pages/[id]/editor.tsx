"use client";
// The page editor: plain boxes on the left, the page itself on the right, then review and publish.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Josefin_Sans, Poppins } from "next/font/google";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { Blocks, isDark, Lettered } from "@nws/shared/components/blocks";
import { PhotoAdjust } from "@/components/app/photo-adjust";
import { TextStyle } from "@/components/app/text-style";
import { ApiForm, Submit, confirmed } from "@nws/shared/components/form";
import type { Block, PageContent, SiteSettings } from "@nws/shared/lib/types";
import { PhotoField } from "@/components/app/photo-field";
import type { Photo } from "@/lib/photos";

// The website's own fonts, used only inside the preview.
const heading = Josefin_Sans({ subsets: ["latin"], display: "swap" });
const body = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], display: "swap" });
const WEBSITE_FONTS = { "--font-display": heading.style.fontFamily, "--font-sans": body.style.fontFamily, fontFamily: body.style.fontFamily } as React.CSSProperties;

const TYPES: Record<Block["type"], string> = { hero: "Big top banner", text: "Text", split: "Photo with text", cards: "Cards", stats: "Numbers", quote: "Quote", mosaic: "Photo collection", video: "Video", steps: "Numbered steps", table: "Table", links: "Links and documents", cta: "Button strip", feed: "Automatic list", form: "Enquiry form", contact: "Contact and map", canvas: "Visual builder elements" };
const WITH_IMAGE: Block["type"][] = ["split", "quote", "video", "stats"];
// What the boxes of one item are called, and which of them it has.
type ItemNames = { one: string; title: string; text?: string; href?: string; image?: string };
export const ITEMS: Partial<Record<Block["type"], ItemNames>> = {
  hero: { one: "Banner extra", title: "Name", text: "Video link (YouTube), shows “Watch the school tour”" },
  split: { one: "Point", title: "Title", text: "Short text", href: "Link", image: "Small photo" },
  cards: { one: "Card", title: "Title", text: "Description", href: "Link", image: "Photo" },
  stats: { one: "Number", title: "Value", text: "Label" },
  mosaic: { one: "Photo", title: "Caption", text: "Short text", image: "Photo" },
  video: { one: "Video", title: "Title", text: "Short text", href: "YouTube link", image: "Cover photo" },
  steps: { one: "Step", title: "Step name", text: "Description" },
  links: { one: "Link", title: "Name", text: "Short text", href: "Opens this address" },
};
const HINTS: Partial<Record<Block["type"], string>> = {
  hero: "The first thing families see. Its photos are changed in “Top banner photos” at the bottom.",
  split: "An item with a photo adds a second, smaller photo.",
  video: "Put the YouTube address in “Button link”. Items are more videos.",
  mosaic: "Each item is one photo with its caption.",
  canvas: "Made in the visual builder. Change these elements there.",
  table: "One row per line, with | between the columns. The first line is the heading.",
  feed: "This list fills itself from News, Events, Photos and so on. Change those there.",
};
export const SOURCES: Partial<Record<Block["type"], string[]>> = {
  feed: ["news", "announcements", "events", "faculty", "leadership", "achievements", "gallery", "videos", "testimonials"],
  form: ["admission", "contact", "career"],
  mosaic: ["whole photos", "grid"],
  cards: ["cards", "carousel"],
  links: ["list", "bar"],
};
const TONES: [Block["tone"], string][] = [["white", "White"], ["paper", "Light cream"], ["ink", "Dark blue"], ["accent", "Light orange"]];
const blank = (type: Block["type"]): Block => ({ type, eyebrow: "", heading: "", body: "", image: "", imageAlt: "", cta: "", href: "", tone: "white", source: SOURCES[type]?.[0] ?? "", items: [] });

const SHADES = { white: "#ffffff", paper: "#faf8f4", ink: "#0c1438", accent: "#fdeee8" };
const COLOURS: [string, string][] = [
  ["#16265a", "Blue"], ["#1d4ed8", "Bright blue"], ["#0f766e", "Teal"], ["#166534", "Green"], ["#7f1d1d", "Maroon"], ["#b91c1c", "Red"],
  ["#c2410c", "Orange"], ["#6b21a8", "Purple"], ["#9d174d", "Pink"], ["#1f2937", "Charcoal"], ["#fde68a", "Yellow"], ["#dbeafe", "Sky"],
  ["#dcfce7", "Mint"], ["#fce7f3", "Rose"], ["#e5e7eb", "Grey"],
];

/** Ready-made colours, then any colour at all. */
export function ColourField({ b, onChange, page }: { b: Pick<Block, "color" | "tone">; onChange: (patch: Partial<Block>) => void; page?: boolean }) {
  const swatch = (hex: string, name: string, on: boolean, patch: Partial<Block>) => (
    <button key={hex} type="button" title={name} aria-label={name} aria-pressed={on} onClick={() => onChange(patch)}
      className={`size-7 rounded-full border border-line ${on ? "ring-2 ring-brand ring-offset-2" : ""}`} style={{ backgroundColor: hex }} />
  );
  return (
    <fieldset>
      <legend className="label">Background colour</legend>
      <div className="flex flex-wrap items-center gap-2">
        {page
          ? <button type="button" aria-pressed={!b.color} onClick={() => onChange({ color: "" })} className="cursor-pointer rounded-lg border border-line bg-white px-3 py-1 text-xs font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">Usual</button>
          : TONES.map(([v, name]) => swatch(SHADES[v], name, !b.color && b.tone === v, { tone: v, color: "" }))}
        {page && TONES.map(([v, name]) => swatch(SHADES[v], name, b.color === SHADES[v], { color: SHADES[v] }))}
        {COLOURS.map(([hex, name]) => swatch(hex, name, b.color === hex, { color: hex }))}
        <label className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
          <input type="color" value={b.color || SHADES[b.tone]} onChange={(e) => onChange({ color: e.target.value })} className="h-7 w-9 cursor-pointer border border-line bg-white" />
          Any colour
        </label>
      </div>
    </fieldset>
  );
}
// Which sections can be arranged several across.
const inColumns = (b: Block) => b.type === "stats" || (b.type === "cards" && b.source !== "carousel") || (b.type === "mosaic" && b.source !== "grid")
  || (b.type === "feed" && ["news", "announcements", "faculty", "leadership", "testimonials", "videos"].includes(b.source));
const emptyItem = () => ({ title: "", text: "", href: "", image: "" });
const isEmpty = (i: Block["items"][number]) => !i.title && !i.text && !i.href && !i.image;

/** Ready-made sections: how many boxes, and how many in a row. The boxes start empty. */
const TEMPLATES: { name: string; type: Block["type"]; count: number; columns: number; source?: string }[] = [
  { name: "2 big cards", type: "cards", count: 2, columns: 2 },
  { name: "3 cards", type: "cards", count: 3, columns: 3 },
  { name: "4 cards", type: "cards", count: 4, columns: 4 },
  { name: "6 boxes", type: "cards", count: 6, columns: 3 },
  { name: "4 numbers", type: "stats", count: 4, columns: 4 },
  { name: "8 photos", type: "mosaic", count: 8, columns: 4 },
  { name: "3 steps", type: "steps", count: 3, columns: 1 },
  { name: "Quick links bar", type: "links", count: 5, columns: 5, source: "bar" },
];

/** A small drawing of the boxes a template makes. */
const Sketch = ({ count, columns }: { count: number; columns: number }) => (
  <span aria-hidden className="grid w-20 gap-1" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
    {Array.from({ length: count }, (_, n) => <i key={n} className="h-3 rounded-sm bg-ink/25" />)}
  </span>
);

/** How many boxes, and how many sit side by side. */
export function Arrange({ b, one, onChange }: { b: Block; one?: string; onChange: (patch: Partial<Block>) => void }) {
  const fewer = async () => {
    const at = b.items.findLastIndex(isEmpty);
    const drop = at >= 0 ? at : b.items.length - 1;
    if (at < 0 && !(await confirmed(`Remove the last ${one?.toLowerCase()}? It has something in it.`))) return;
    onChange({ items: b.items.filter((_, n) => n !== drop) });
  };
  return (
    <div className="col-span-full flex flex-wrap items-end gap-6 rounded border border-line bg-paper p-3">
      {one && (
        <div>
          <span className="label">How many ({one.toLowerCase()}s)</span>
          <span className="flex items-center gap-2">
            <button type="button" className="btn-outline px-3" aria-label={`One ${one.toLowerCase()} less`} disabled={!b.items.length} onClick={fewer}>−</button>
            <output className="w-8 text-center font-bold">{b.items.length}</output>
            <button type="button" className="btn-outline px-3" aria-label={`One ${one.toLowerCase()} more`} disabled={b.items.length >= 80} onClick={() => onChange({ items: [...b.items, emptyItem()] })}>+</button>
          </span>
        </div>
      )}
      {b.type === "feed" && (
        <label><span className="label">How many to show</span>
          <select className="input w-auto" value={b.limit ?? ""} onChange={(e) => onChange({ limit: e.target.value ? Number(e.target.value) : undefined })}>
            <option value="">Automatic</option>
            {[2, 3, 4, 6, 8, 9, 12, 16, 24, 40].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
      {inColumns(b) && (
        <div role="group" aria-label="In one row">
          <span className="label">In one row</span>
          <span className="flex flex-wrap gap-1">
            {[undefined, 1, 2, 3, 4, 5, 6].map((n) => (
              <button key={n ?? 0} type="button" aria-pressed={b.columns === n} onClick={() => onChange({ columns: n })}
                className="cursor-pointer rounded border border-line bg-white px-3 py-2 text-xs font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{n ?? "Auto"}</button>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}

type Keyed = Block & { key: number };
type Props = {
  path: string; initial: PageContent; settings: SiteSettings; photos: Photo[]; title: string; photo: string | null; version: string;
  canEdit: boolean; canPublish: boolean; inReview: boolean; published: boolean; canUnpublish: boolean;
  /** The page's own settings, rendered on the server and kept inside the form. */
  children: React.ReactNode;
};

const Step = ({ n, title, text, on }: { n: number; title: string; text: string; on: boolean }) => (
  <li className="flex items-center gap-2.5 px-4 py-2.5">
    <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${on ? "bg-brand-dark text-white" : "border border-line text-muted"}`}>{n}</span>
    <span className="min-w-0"><span className={`block text-sm font-semibold ${on ? "" : "text-muted"}`}>{title}</span><span className="block truncate text-xs text-muted max-lg:hidden">{text}</span></span>
  </li>
);

/** A phone-sized window of its own, so the website's small-screen layout really applies inside it. */
function Phone({ children }: { children: React.ReactNode }) {
  const [mount, setMount] = useState<HTMLElement | null>(null);
  return (
    <>
      <iframe title="Mobile preview" className="mx-auto block h-full w-[390px] max-w-full border-x border-line bg-white"
        srcDoc="<!doctype html><html lang='en'><head></head><body></body></html>"
        onLoad={(e) => {
          const page = e.currentTarget.contentDocument!;
          document.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => page.head.appendChild(node.cloneNode(true)));
          page.documentElement.className = document.documentElement.className;
          setMount(page.body);
        }} />
      {mount && createPortal(children, mount)}
    </>
  );
}

/** The page drawn at desktop width and shrunk to fit its box. Nothing in it can be clicked. */
function Preview({ content, settings, title, photo, tall }: { content: PageContent; settings: SiteSettings; title: string; photo: string | null; tall: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.4);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setZoom(Math.min(1, e.contentRect.width / 1280)));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);
  const page = (
    <>
      {content.blocks[0]?.type !== "hero" && (
        <Lettered look={content.look ?? {}}>
        <div style={content.color ? { backgroundColor: content.color, color: isDark(content.color) ? "#fff" : "#16265a" } : undefined} className="flex flex-col gap-6 bg-ink-deep px-5 py-10 text-white lg:flex-row lg:items-center lg:gap-10 lg:px-12 lg:py-12">
          <div className="flex-1">
            <h1 className="display text-4xl lg:text-6xl">{title}</h1>
            {content.summary && <p className="mt-4 text-lg opacity-80">{content.summary}</p>}
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo && <img src={photo} alt="" className="aspect-[4/3] w-full rounded-lg object-cover lg:w-[36rem]" />}
        </div>
        </Lettered>
      )}
      <div data-site><Blocks content={{ ...content, blocks: content.blocks.map((b) => ({ ...b, items: b.items.map((i, n) => (isEmpty(i) && b.type !== "hero" ? { ...i, title: `${ITEMS[b.type]?.one ?? "Box"} ${n + 1}` } : i)) })) }} settings={settings} /></div>
    </>
  );
  return (
    <section className="panel overflow-hidden" aria-label="Live preview">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <span className="text-sm font-semibold">Live preview</span>
        <span className="flex gap-1 rounded-lg bg-gray-100 p-1" role="group" aria-label="Preview size">
          {([[false, "Computer"], [true, "Mobile"]] as const).map(([value, label]) => (
            <button key={label} type="button" aria-pressed={mobile === value} onClick={() => setMobile(value)}
              className="cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium text-ink-soft aria-pressed:bg-white aria-pressed:text-brand-dark aria-pressed:shadow">{label}</button>
          ))}
        </span>
      </div>
      <div ref={box} tabIndex={0} role="region" aria-label="Page preview" className={`overflow-y-auto overflow-x-hidden bg-white ${tall ? "h-[75vh]" : "h-[calc(100vh-14rem)]"}`}>
        {mobile
          ? <Phone><div inert style={WEBSITE_FONTS} className="pointer-events-none">{page}</div></Phone>
          : <div inert style={{ ...WEBSITE_FONTS, zoom, width: 1280 }} className="pointer-events-none">{page}</div>}
      </div>
      <p className="border-t border-line px-4 py-3 text-xs text-muted">This preview changes as you type. Use “Check &amp; publish” before it goes on the website.</p>
    </section>
  );
}

type Item = Block["items"][number];

/** The sliding photos of the top banner: the first is the banner's own photo, the rest are items. */
function Slides({ block, photos, onChange }: { block: Block; photos: Photo[]; onChange: (patch: Partial<Block>) => void }) {
  const [photo, setPhoto] = useState("");
  const [about, setAbout] = useState("");
  const slides = [...(block.image ? [{ src: block.image, alt: block.imageAlt }] : []), ...block.items.filter((i) => i.image).map((i) => ({ src: i.image, alt: i.title }))];
  const save = (list: typeof slides) => {
    const [first, ...rest] = list;
    // An item keeps its video link and other words while its photo stays in the list.
    const old = (src: string) => block.items.find((i) => i.image === src);
    const extras = block.items.filter((i) => !i.image);
    const promoted = first && old(first.src)?.text ? [{ ...old(first.src)!, image: "" }] : [];
    onChange({ image: first?.src ?? "", imageAlt: first?.alt ?? "", items: [...rest.map((s): Item => ({ text: "", href: "", ...old(s.src), image: s.src, title: s.alt })), ...extras, ...promoted] });
  };
  const swap = (n: number, d: number) => {
    const list = [...slides];
    [list[n], list[n + d]] = [list[n + d], list[n]];
    save(list);
  };
  return (
    <section className="panel p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
        <div><h2 className="display text-xl">Top banner photos</h2><p className="text-xs text-muted">The photos slide in this order. Use wide photographs.</p></div>
        <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold">{slides.length} {slides.length === 1 ? "photo" : "photos"}</span>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-5">
        <ul className="space-y-2 lg:col-span-3">
          {!slides.length && <li className="text-sm text-muted">No photo yet. Add one.</li>}
          {slides.map((s, n) => (
            <li key={`${s.src}-${n}`} className="flex items-center gap-3 rounded border border-line p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.src} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-[0.65rem] font-bold uppercase tracking-wider text-muted">Photo {n + 1}</p>
                <input className="input mt-1" aria-label={`Photo ${n + 1} description`} value={s.alt} onChange={(e) => save(slides.map((x, m) => (m === n ? { ...x, alt: e.target.value } : x)))} />
              </div>
              <div className="flex flex-col gap-1">
                <button type="button" className="btn-outline p-1.5" aria-label={`Move photo ${n + 1} up`} disabled={n === 0} onClick={() => swap(n, -1)}><ArrowUp size={14} /></button>
                <button type="button" className="btn-outline p-1.5" aria-label={`Move photo ${n + 1} down`} disabled={n === slides.length - 1} onClick={() => swap(n, 1)}><ArrowDown size={14} /></button>
              </div>
              <button type="button" className="btn-danger px-2.5" aria-label={`Remove photo ${n + 1}`} onClick={async () => await confirmed("Remove this photo from the banner?") && save(slides.filter((_, m) => m !== n))}><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
        <div className="space-y-3 rounded border border-line bg-paper p-4 lg:col-span-2" onChange={(e) => e.stopPropagation()}>
          <h3 className="flex items-center gap-2 font-semibold"><ImagePlus size={16} aria-hidden />Add a banner photo</h3>
          <PhotoField key={photo} name="" label="Photo" photos={photos} defaultValue={photo}
            onPick={(url) => { setPhoto(url); setAbout((a) => a || photos.find((p) => p.url === url)?.alt || ""); }} />
          <label className="block"><span className="label">What is in the photo</span><input className="input" value={about} onChange={(e) => setAbout(e.target.value)} /></label>
          <button type="button" className="btn-primary w-full justify-center" disabled={!photo} onClick={() => { save([...slides, { src: photo, alt: about }]); setPhoto(""); setAbout(""); }}>Add to banner</button>
        </div>
      </div>
    </section>
  );
}

export function PageStudio({ path, initial, settings, photos, title, photo, version, canEdit, canPublish, inReview, published, canUnpublish, children }: Props) {
  const [content, setContent] = useState(() => ({ summary: initial.summary ?? "", look: initial.look, color: initial.color, moved: initial.moved, blocks: initial.blocks.map((b, i): Keyed => ({ ...b, key: i })) }));
  const [next, setNext] = useState(initial.blocks.length);
  const [review, setReview] = useState(false);
  const set = (i: number, patch: Partial<Block>) => setContent((c) => ({ ...c, blocks: c.blocks.map((b, n) => (n === i ? { ...b, ...patch } : b)) }));
  const move = (i: number, d: number) => setContent((c) => {
    const blocks = [...c.blocks];
    [blocks[i], blocks[i + d]] = [blocks[i + d], blocks[i]];
    return { ...c, blocks };
  });
  // What is sent to the server: the words and photos, without the preview's lists or the editor's keys.
  const json = useMemo(() => JSON.stringify({ summary: content.summary, look: content.look, color: content.color, moved: content.moved, blocks: content.blocks.map((b) => {
    const { key: _key, ...rest } = b as Keyed & { feed?: unknown };
    delete (rest as { feed?: unknown }).feed;
    rest.items = rest.items.filter((i) => !isEmpty(i));
    // Every photo needs a description to be saved; an empty one takes the library's, then the heading.
    if (rest.image && !rest.imageAlt) rest.imageAlt = photos.find((p) => p.url === rest.image)?.alt || rest.heading || "School photo";
    return rest;
  }) }), [content, photos]);

  // "Changed" means different from what was last saved; a save gives the page a new version.
  const [saved, setSaved] = useState({ json, version });
  const [touched, setTouched] = useState(false);
  if (saved.version !== version) {
    setSaved({ json, version });
    setTouched(false);
  }
  const changed = touched || saved.json !== json;

  const addItem = (i: number, b: Block) => set(i, { items: [...b.items, emptyItem()] });
  const moveItem = (i: number, b: Block, from: number, to: number) => {
    const items = [...b.items];
    [items[from], items[to]] = [items[to], items[from]];
    setTouched(true);
    set(i, { items });
  };
  const add = (block: Partial<Block> & { type: Block["type"] }) => {
    setContent((c) => ({ ...c, blocks: [...c.blocks, { ...blank(block.type), ...block, key: next }] }));
    setNext(next + 1);
  };
  const setItem = (i: number, b: Block, n: number, patch: Partial<Block["items"][number]>) => set(i, { items: b.items.map((x, m) => (m === n ? { ...x, ...patch } : x)) });
  const text = (i: number, b: Block, name: "eyebrow" | "heading" | "cta" | "href" | "imageAlt", label: string) => (
    <label><span className="label">{label}</span><input className="input" value={b[name]} onChange={(e) => set(i, { [name]: e.target.value })} /></label>
  );

  return (
    <>
      <ol className="panel mb-4 grid divide-line sm:grid-cols-3 sm:divide-x">
        <Step n={1} title="Edit" text="Change the words and photos" on={!review} />
        <Step n={2} title="Check" text="Look at the preview" on={review} />
        <Step n={3} title="Publish" text="Show it on the website" on={review} />
      </ol>
      <div className={`grid grid-cols-[minmax(0,1fr)] items-start gap-5 ${review ? "" : "xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"}`}>
        <div className={review ? "order-2" : ""} onChange={() => setTouched(true)}>
          <ApiForm path={path} className="space-y-3">
            <input type="hidden" name="content" value={json} />
            <div className={review ? "hidden" : "space-y-4"}>
              <section className="panel p-4 sm:p-5">
                <h2 className="border-b border-line pb-3 text-sm font-semibold">Page name and top of page</h2>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {children}
                  <label className="col-span-full"><span className="label">One line under the page title</span><textarea className="input" rows={2} value={content.summary} onChange={(e) => setContent({ ...content, summary: e.target.value })} /></label>
                  <TextStyle names={["Page title", "Line below"]} look={content.look} onChange={(look) => { setTouched(true); setContent((c) => ({ ...c, look })); }} />
                  <div className="col-span-full"><ColourField page b={{ color: content.color ?? "", tone: "white" }} onChange={({ color }) => { setTouched(true); setContent((c) => ({ ...c, color })); }} /></div>
                </div>
              </section>

              {content.blocks.map((b, i) => {
                const names = ITEMS[b.type];
                // The banner's photos have their own card below; only its other extras are listed here.
                const shown = b.items.map((item, n) => [item, n] as const).filter(([item]) => b.type !== "hero" || !item.image);
                return (
                  <section key={b.key} className="panel p-4 sm:p-5">
                    <div className="flex items-start gap-3 border-b border-line pb-3">
                      <div className="min-w-0 flex-1">
                        <h2 className="line-clamp-2 break-words text-sm font-semibold">{b.heading || TYPES[b.type]}</h2>
                        <p className="text-xs text-muted">{HINTS[b.type] ?? TYPES[b.type]}</p>
                      </div>
                      <button type="button" className="btn-outline p-2" aria-label="Move this section up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button>
                      <button type="button" className="btn-outline p-2" aria-label="Move this section down" disabled={i === content.blocks.length - 1} onClick={() => move(i, 1)}><ArrowDown size={14} /></button>
                      <button type="button" className="btn-danger px-2.5" aria-label="Remove this section" onClick={async () => await confirmed("Remove this section from the page?") && setContent({ ...content, blocks: content.blocks.filter((_, n) => n !== i) })}><Trash2 size={14} /></button>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {text(i, b, "heading", "Heading")}
                      {text(i, b, "eyebrow", "Small line above the heading")}
                      {b.type !== "feed" && <label className="col-span-full"><span className="label">Text</span><textarea className="input" rows={3} value={b.body} onChange={(e) => set(i, { body: e.target.value })} /></label>}
                      <TextStyle look={b.look} onChange={(look) => set(i, { look })} />
                      {text(i, b, "cta", "Button text")}
                      {text(i, b, "href", "Button link")}
                      {WITH_IMAGE.includes(b.type) && (
                        <PhotoField key={b.image} name={`photo-${b.key}`} label="Photo" photos={photos} defaultValue={b.image}
                          onPick={(url) => set(i, { image: url, focus: undefined, imageAlt: b.imageAlt || photos.find((p) => p.url === url)?.alt || "" })} />
                      )}
                      {["split", "quote", "stats", "hero", "cta"].includes(b.type) && b.image && <PhotoAdjust focus={b.focus} onChange={(focus) => { setTouched(true); set(i, { focus }); }} />}
                      <ColourField b={b} onChange={(patch) => set(i, patch)} />
                      {SOURCES[b.type] && <label><span className="label">Style or list shown</span><select className="input" value={b.source} onChange={(e) => set(i, { source: e.target.value, ...(b.type === "feed" ? { feed: [] } : {}) } as Partial<Block>)}>{SOURCES[b.type]!.map((v) => <option key={v}>{v}</option>)}</select></label>}
                      {(names && b.type !== "hero" || b.type === "feed") && <Arrange b={b} one={b.type === "feed" ? undefined : names?.one} onChange={(patch) => set(i, patch)} />}
                    </div>

                    {names && (
                      <div className="mt-4 grid items-start gap-3 sm:grid-cols-2">
                        {b.type !== "hero" && b.items.some(isEmpty) && <p className="col-span-full text-xs text-muted">Boxes you leave empty are not saved or shown on the website.</p>}
                        {shown.map(([item, n]) => (
                          <fieldset key={n} className="space-y-3 rounded border border-line bg-paper p-4">
                            <legend className="px-1 text-[0.65rem] font-bold uppercase tracking-wider text-muted">{names.one} {n + 1}</legend>
                            {(["title", "text", "href"] as const).map((f) => names[f] && (
                              <label key={f} className="block"><span className="label">{names[f]}</span><input className="input" value={item[f]} onChange={(e) => setItem(i, b, n, { [f]: e.target.value })} /></label>
                            ))}
                            {names.image && <PhotoField key={item.image} name={`item-${b.key}-${n}`} label={names.image} photos={photos} defaultValue={item.image} onPick={(url) => setItem(i, b, n, { image: url })} />}
                            <div className="flex items-center gap-2">
                              {b.type !== "hero" && <>
                                <button type="button" className="btn-outline p-1.5" aria-label={`Move ${names.one.toLowerCase()} ${n + 1} earlier`} disabled={n === 0} onClick={() => moveItem(i, b, n, n - 1)}><ArrowUp size={14} /></button>
                                <button type="button" className="btn-outline p-1.5" aria-label={`Move ${names.one.toLowerCase()} ${n + 1} later`} disabled={n === b.items.length - 1} onClick={() => moveItem(i, b, n, n + 1)}><ArrowDown size={14} /></button>
                              </>}
                              <button type="button" className="ml-auto text-xs text-red-800 underline" onClick={() => set(i, { items: b.items.filter((_, m) => m !== n) })}>Remove this {names.one.toLowerCase()}</button>
                            </div>
                          </fieldset>
                        ))}
                        <button type="button" className="btn-outline justify-self-start" onClick={() => addItem(i, b)}><Plus size={14} />Add {names.one.toLowerCase()}</button>
                      </div>
                    )}
                  </section>
                );
              })}

              <section className="panel p-4 sm:p-5">
                <h2 className="text-sm font-semibold">+ Add a new section</h2>
                <p className="text-xs text-muted">Pick a ready layout, then fill its boxes. You can change the number at any time.</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  {TEMPLATES.map((t) => (
                    <button key={t.name} type="button" className="flex cursor-pointer flex-col items-center gap-2 rounded border border-line bg-paper p-3 text-xs font-semibold hover:border-ink"
                      onClick={() => add({ type: t.type, columns: t.columns > 1 && t.source !== "bar" ? t.columns : undefined, source: t.source ?? SOURCES[t.type]?.[0] ?? "", items: Array.from({ length: t.count }, emptyItem) })}>
                      <Sketch count={t.count} columns={t.columns} />{t.name}
                    </button>
                  ))}
                </div>
                <label className="mt-4 flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold">Or another kind</span>
                  <select className="input w-auto" value="" onChange={(e) => add({ type: e.target.value as Block["type"] })}>
                    <option value="" disabled>Choose what to add…</option>
                    {(Object.keys(TYPES) as Block["type"][]).map((t) => <option key={t} value={t}>{TYPES[t]}</option>)}
                  </select>
                </label>
              </section>

              {content.blocks.map((b, i) => b.type === "hero" && <Slides key={b.key} block={b} photos={photos} onChange={(patch) => { setTouched(true); set(i, patch); }} />)}
            </div>

            {canEdit && (
              <div className="panel sticky bottom-16 z-20 lg:bottom-0 flex flex-wrap items-center gap-2 p-3 shadow-[0_-10px_30px_-20px_rgb(12_20_56/0.4)]">
                <span className="mr-auto w-full text-xs text-muted 2xl:w-auto">{changed ? "You have changes that are not saved yet." : "No unsaved changes."}</span>
                {!review ? (
                  <>
                    <button type="button" className="btn-outline" disabled={!changed} onClick={async () => await confirmed("Throw away your changes?") && window.location.reload()}>Discard changes</button>
                    <Submit className="btn-outline" name="intent" value="save">Save for later</Submit>
                    <button type="button" className="btn-primary" onClick={() => { setReview(true); window.scrollTo({ top: 0 }); }}>Check &amp; publish →</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn-outline" onClick={() => setReview(false)}>← Back to editing</button>
                    {!inReview && !canPublish && <Submit className="btn-primary" name="intent" value="review">Send for approval</Submit>}
                    {canPublish && (
                      <>
                        <Submit className="btn-primary" name="intent" value="publish">Publish now</Submit>
                        <details className="w-full">
                          <summary className="cursor-pointer text-right text-sm underline">More: publish later{published && canUnpublish ? " or take off the website" : ""}</summary>
                          <div className="mt-3 flex flex-wrap items-end justify-end gap-2">
                            <label><span className="label">Publish on (IST)</span><input className="input" type="datetime-local" name="publishAt" /></label>
                            <Submit className="btn-ink" name="intent" value="schedule">Schedule</Submit>
                            {published && canUnpublish && <Submit className="btn-danger" name="intent" value="unpublish" confirm="Take this page off the website?">Take off website</Submit>}
                          </div>
                        </details>
                      </>
                    )}
                  </>
                )}
              </div>
            )}
          </ApiForm>
        </div>
        <div className={review ? "order-1" : "xl:sticky xl:top-18"}>
          <Preview content={content} settings={settings} title={title} photo={photo} tall={review} />
        </div>
      </div>
    </>
  );
}
