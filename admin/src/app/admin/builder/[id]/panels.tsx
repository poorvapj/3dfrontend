"use client";
// The left-hand panels: templates and saved pieces, the media library and the site-wide design.
import { confirmed } from "@nws/shared/components/form";
import { useRef, useState } from "react";
import { useGetPuck } from "@puckeditor/core";
import { cloneNode, DESIGN_COLOURS, designSchema, nodeSchema, type Design, type ElementItem, type ElementType, type LibraryItem, type Node, type Styles, FONT_CHOICES } from "@nws/shared/builder";
import { contentSchema } from "@nws/shared/content";
import { send } from "@nws/shared/lib/client-api";
import type { LiveBlock } from "@nws/shared/lib/types";
import { toCanvas, toContent, toNode, type CanvasItem } from "./data";
import type { Top } from "./top";
import { usePuckStore, useStudio } from "./fields";
import { PHOTO_DRAG } from "./drag";

const uid = () => `n${Math.random().toString(36).slice(2, 10)}`;
const n = (type: ElementType, props: Omit<Node["props"], "id"> = {}): Node => ({ type, props: { id: uid(), ...props } });
const item = (title: string, text = ""): ElementItem => ({ title, text, href: "", image: "" });
const desktop = (s: NonNullable<Styles["desktop"]>, mobile?: Styles["mobile"]): Styles => ({ desktop: s, ...(mobile && { mobile }) });
const grid = (columns: string, content: Node[]) => n("Container", { style: { desktop: { columns, gap: "24px" }, ...(Number(columns) > 2 && { tablet: { columns: "2" } }), mobile: { columns: "1" } }, content });
const section = (...content: Node[]) => n("Section", { content });
const heading = (text: string) => n("Heading", { text, level: "h2", style: desktop({ textAlign: "center" }) });

const TEMPLATES: [string, () => Node][] = [
  ["Hero banner", () => n("Section", { style: desktop({ background: "var(--color-ink-deep)", color: "#ffffff", minHeight: "480px", textAlign: "center" }, { minHeight: "360px" }), content: [n("Heading", { text: "Your headline", level: "h1", style: desktop({ fontSize: "56px" }, { fontSize: "36px" }) }), n("Text", { text: "A short introduction." }), n("Button", { text: "Admission enquiry", href: "/admission-enquiry", sub: "" })] })],
  ["Photo and text", () => section(grid("2", [n("Image"), n("Container", { content: [n("Heading", { text: "Heading", level: "h2" }), n("Text", { text: "Write your text here." })] })]))],
  ["Three cards", () => section(heading("Heading"), grid("3", [1, 2, 3].map((i) => n("Card", { title: `Card ${i}`, text: "" }))))],
  ["Four statistics", () => section(grid("4", [1, 2, 3, 4].map(() => n("Counter", { title: "0", text: "Label" }))))],
  ["Questions and answers", () => section(heading("Questions"), n("Accordion", { items: [item("Question", "Answer"), item("Question", "Answer")] }))],
  ["Testimonials", () => section(grid("2", [1, 2].map(() => n("Testimonial", { text: "Their words.", title: "Name", sub: "Parent" }))))],
  ["Photo gallery", () => section(heading("Gallery"), n("Gallery", { items: [] }))],
  ["Call to action", () => n("Section", { style: desktop({ background: "var(--color-brand-soft)", textAlign: "center" }), content: [heading("Come and visit"), n("Button", { text: "Plan a visit", href: "/school-visit", sub: "" })] })],
  ["Contact form", () => section(heading("Write to us"), n("Form", { form: "contact", style: desktop({ maxWidth: "720px", margin: "0 auto", width: "100%" }) }))],
  ["Footer links", () => n("Section", { style: desktop({ background: "var(--color-ink)", color: "#ffffff" }), content: [n("Nav", { items: [{ ...item("About"), href: "/about" }, { ...item("Admissions"), href: "/admissions" }, { ...item("Contact"), href: "/contact" }] })] })],
];

/** What each ready section is for, and a small drawing of how it is laid out: rows of blocks, each a share of the width. */
const LOOKS: Record<string, [string, number[][]]> = {
  "Hero banner": ["Big headline on dark blue", [[1]]],
  "Photo and text": ["A picture beside some words", [[1, 1]]],
  "Three cards": ["Three boxes side by side", [[1], [1, 1, 1]]],
  "Four statistics": ["Four big numbers", [[1, 1, 1, 1]]],
  "Questions and answers": ["Questions that open on click", [[1], [1], [1]]],
  "Testimonials": ["What two people say", [[1, 1]]],
  "Photo gallery": ["A grid of photos", [[1, 1, 1], [1, 1, 1]]],
  "Call to action": ["A heading with a button", [[2], [1]]],
  "Contact form": ["Visitors write to you", [[1], [1], [1]]],
  "Footer links": ["A row of links on blue", [[1, 1, 1]]],
};
function Drawing({ rows }: { rows: number[][] }) {
  return (
    <span aria-hidden className="flex h-11 w-14 shrink-0 flex-col justify-center gap-1 rounded-md bg-brand-soft p-1.5">
      {rows.map((row, r) => (
        <span key={r} className={`flex justify-center gap-1 ${rows.length === 1 ? "h-full" : "h-full max-h-3"}`}>
          {row.map((share, c) => <span key={c} className="rounded-sm bg-brand-dark/60" style={{ width: `${(share / (row.length === 1 && share === 1 && rows.some((x) => x[0] === 2) ? 2.5 : row.reduce((a, b) => a + b, 0))) * 100}%` }} />)}
        </span>
      ))}
    </span>
  );
}

const button = "w-full cursor-pointer rounded border border-line bg-white px-3 py-2 text-left text-xs font-semibold hover:border-ink";
const Title = ({ children }: { children: React.ReactNode }) => <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wider first:mt-0">{children}</h3>;

/** Something added straight to the page is given a section, so it lines up with the rest of the site. */
const onPage = (node: Node) => toCanvas({ summary: "", blocks: [{ type: "canvas", tree: [node.type === "Section" ? node : section(node)] } as unknown as LiveBlock] })[0];

/** Adds items to the end of the page. */
function useAppend() {
  const getPuck = useGetPuck();
  return (items: CanvasItem[]) => {
    const { dispatch, appState } = getPuck();
    dispatch({ type: "setData", data: { content: [...appState.data.content, ...items] as typeof appState.data.content } });
    // Bring what was added into view, so it is plain that something happened.
    window.setTimeout(() => document.querySelector<HTMLIFrameElement>("iframe#preview-frame")?.contentDocument
      ?.querySelector(`[data-puck-component="${items[0]?.props.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 200);
  };
}

export function TemplatesPanel() {
  const { library, setLibrary, canEdit, canPublish } = useStudio();
  const getPuck = useGetPuck();
  const append = useAppend();
  const selected = usePuckStore((s) => s.selectedItem);
  const [message, setMessage] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const attempt = async (work: () => Promise<void>) => { setMessage(""); try { await work(); } catch (e) { setMessage((e as Error).message); } };
  const canKeep = selected && selected.type !== "School" && selected.type !== "Component";

  const keep = (kind: LibraryItem["kind"]) => attempt(async () => {
    const name = window.prompt(kind === "component" ? "Name for the reusable component" : "Name for the saved section")?.trim();
    if (!name) return;
    const node = cloneNode(toNode(selected as unknown as CanvasItem));
    const id = uid();
    setLibrary(await send<LibraryItem[]>("POST", "/admin/builder/library", { id, name, kind, node }));
    if (kind !== "component" || !(await confirmed("Replace the selected element with the reusable component, so later changes reach it too?"))) return;
    const puck = getPuck();
    const at = puck.getSelectorForId(selected!.props.id);
    if (!at) return;
    const data = { type: "Component", props: { id: selected!.props.id, ref: id } };
    puck.dispatch({ type: "replace", destinationIndex: at.index, destinationZone: at.zone, data });
  });

  const download = () => {
    const { data } = getPuck().appState;
    const top = (data.root.props ?? {}) as Partial<Top>;
    const blob = new Blob([JSON.stringify({ format: "nws-page", version: 1, content: toContent(data.content as CanvasItem[], top.summary ?? "", top.look, top.color, top.moved) }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: "page.json" }).click();
    URL.revokeObjectURL(url);
  };
  const load = (chosen: File) => attempt(async () => {
    const parsed = JSON.parse(await chosen.text());
    if (parsed?.format !== "nws-page" || parsed.version !== 1) throw new Error("This is not a page file made by this builder.");
    const content = contentSchema.safeParse(parsed.content);
    if (!content.success) throw new Error(`The file has a problem: ${content.error.issues[0].message}`);
    if (!(await confirmed("Replace everything on this page with the file? Nothing is published until you press Publish."))) return;
    getPuck().dispatch({ type: "setData", data: {
      content: toCanvas({ summary: content.data.summary, blocks: content.data.blocks as LiveBlock[] }) as never,
      root: { props: { summary: content.data.summary, look: content.data.look, color: content.data.color, moved: content.data.moved } as never },
    } });
  });

  return (
    <div className="p-4">
      {message && <p role="alert" className="mb-2 rounded border border-red-200 bg-red-50 p-2 text-xs text-red-800">{message}</p>}
      <Title>Ready sections</Title>
      <p className="mb-2 text-xs text-muted">Click one. It is added at the bottom of the page.</p>
      <div className="grid gap-2">{TEMPLATES.map(([name, make]) => (
        <button key={name} type="button" disabled={!canEdit} onClick={() => append([onPage(make())])}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-white p-2 text-left hover:border-brand hover:bg-brand-soft">
          <Drawing rows={LOOKS[name][1]} />
          <span className="min-w-0"><span className="block text-sm font-bold text-ink">{name}</span><span className="block text-xs text-muted">{LOOKS[name][0]}</span></span>
        </button>
      ))}</div>
      {!!library.length && <Title>Saved by your team</Title>}
      <ul className="space-y-1.5">
        {library.map((entry) => (
          <li key={entry.id} className="rounded border border-line bg-white p-2 text-xs">
            <p className="font-semibold">{entry.name} <span className="font-normal text-muted">({entry.kind})</span></p>
            <div className="mt-1 flex flex-wrap gap-2">
              <button type="button" className="underline" onClick={() => append([onPage(entry.kind === "component" ? n("Component", { ref: entry.id }) : cloneNode(entry.node))])}>Add</button>
              {canKeep && (entry.kind === "section" ? canEdit : canPublish) && (
                <button type="button" className="underline" onClick={async () => await confirmed(entry.kind === "component" ? `Update “${entry.name}” everywhere it is used? Visitors see this at once.` : `Replace “${entry.name}” with the selected element?`)
                  && attempt(async () => setLibrary(await send<LibraryItem[]>("POST", "/admin/builder/library", { ...entry, node: cloneNode(toNode(selected as unknown as CanvasItem)) })))}>Update from selected</button>
              )}
              {(entry.kind === "section" ? canEdit : canPublish) && <button type="button" className="text-red-800 underline" onClick={async () => await confirmed(`Remove “${entry.name}” from the library?`) && attempt(async () => setLibrary(await send<LibraryItem[]>("DELETE", `/admin/builder/library/${entry.id}`)))}>Remove</button>}
            </div>
          </li>
        ))}
      </ul>
      {canEdit && (
        <details key={String(Boolean(canKeep))} open={Boolean(canKeep)} className="mt-4 rounded-lg border border-line p-2">
          <summary className="cursor-pointer text-xs font-bold">Save something to use again</summary>
          <div className="mt-2 grid gap-1.5">
            <button type="button" className={button} disabled={!canKeep} onClick={() => keep("section")}>Save as section</button>
            <button type="button" className={button} disabled={!canKeep} onClick={() => keep("component")}>Save as component</button>
          </div>
          <p className="mt-1 text-xs text-muted">{canKeep ? "A component stays the same everywhere: change it once and every copy changes." : "First click something you added to the page."}</p>
        </details>
      )}
      <details className="mt-2 rounded-lg border border-line p-2">
        <summary className="cursor-pointer text-xs font-bold">Backup of this page</summary>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <button type="button" className={button} onClick={download}>Export</button>
          <button type="button" className={button} disabled={!canEdit} onClick={() => file.current?.click()}>Import</button>
        </div>
        <p className="mt-1 text-xs text-muted">Export saves the page as a file. Import puts such a file back.</p>
      </details>
      <input ref={file} type="file" accept="application/json" className="hidden" aria-label="Import page file" onChange={(e) => { const chosen = e.target.files?.[0]; if (chosen) load(chosen); e.target.value = ""; }} />
    </div>
  );
}

export function MediaPanel() {
  const { photos } = useStudio();
  const getPuck = useGetPuck();
  const append = useAppend();
  const selected = usePuckStore((s) => s.selectedItem);
  const takes = selected && ["Image", "Card", "Video", "Testimonial"].includes(selected.type);
  const use = (url: string, alt: string) => {
    if (!takes) return append([onPage(n("Image", { image: url, alt }))]);
    const puck = getPuck();
    const at = puck.getSelectorForId(selected.props.id);
    if (at) puck.dispatch({ type: "replace", destinationIndex: at.index, destinationZone: at.zone, data: { ...selected, props: { ...selected.props, image: url, alt } } });
  };
  return (
    <div className="p-4">
      <p className="mb-3 text-xs text-muted">Drag a photo onto a photo on the page to replace it. {takes ? "Or click one to put it in the selected element." : "Or click one to add it at the end of the page."} Upload new photos under “Photos” in the admin menu.</p>
      <div className="grid grid-cols-2 gap-2">
        {photos.map((p) => (
          <button key={p.url} type="button" draggable onDragStart={(e) => e.dataTransfer.setData(PHOTO_DRAG, JSON.stringify({ url: p.url, alt: p.alt ?? "" }))} className="cursor-grab overflow-hidden rounded border border-line hover:border-ink" title={p.alt} aria-label={p.alt || p.url} onClick={() => use(p.url, p.alt ?? "")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" loading="lazy" className="aspect-square w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function DesignPanel() {
  const { design, setDesign: onSaved, canPublish } = useStudio();
  const [draft, setDraft] = useState(design);
  const [message, setMessage] = useState("");
  const save = async (next: Design, question: string) => {
    if (!(await confirmed(question))) return;
    try {
      const saved = await send<Design>("POST", "/admin/builder/design", next);
      setDraft(saved);
      onSaved(saved);
      setMessage("Saved. The website now uses it.");
    } catch (e) {
      setMessage((e as Error).message);
    }
  };
  const font = (key: "headingFont" | "bodyFont", label: string) => (
    <label className="mt-3 block"><span className="label">{label}</span>
      <select className="input" value={draft[key]} disabled={!canPublish} onChange={(e) => setDraft({ ...draft, [key]: e.target.value as Design["headingFont"] })}>
        <option value="">School default</option>{FONT_CHOICES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>
  );
  return (
    <div className="p-4">
      <p className="mb-3 text-xs text-muted">These apply to <strong>every page</strong> of the website. Anything left unset keeps the school’s own design.</p>
      {DESIGN_COLOURS.map(([key, label]) => (
        <div key={key} className="mb-2 flex items-center gap-2 text-xs">
          <input type="color" aria-label={label} disabled={!canPublish} value={draft.colours[key] || `#${{ brand: "f06135", "brand-dark": "b83f18", "brand-soft": "fdeee8", ink: "16265a", "ink-deep": "0c1438", paper: "faf8f4" }[key]}`}
            onChange={(e) => setDraft({ ...draft, colours: { ...draft.colours, [key]: e.target.value } })} className="h-7 w-9 border border-line" />
          <span className="flex-1">{label}</span>
          {draft.colours[key] && canPublish && <button type="button" className="underline" onClick={() => setDraft({ ...draft, colours: { ...draft.colours, [key]: "" } })}>Default</button>}
        </div>
      ))}
      {font("headingFont", "Heading font")}
      {font("bodyFont", "Body font")}
      <label className="mt-3 block"><span className="label">Base text size</span>
        <select className="input" value={draft.baseSize} disabled={!canPublish} onChange={(e) => setDraft({ ...draft, baseSize: e.target.value })}>
          <option value="">Default (16px)</option>{["14", "15", "16", "17", "18", "19", "20"].map((s) => <option key={s} value={s}>{s}px</option>)}
        </select>
      </label>
      {canPublish ? (
        <div className="mt-4 grid gap-2">
          <button type="button" className="btn-primary justify-center" onClick={() => save(draft, "Change the colours and fonts on every page of the website?")}>Save design</button>
          <button type="button" className="btn-outline justify-center" onClick={() => save(designSchema.parse({}), "Go back to the school’s own design on every page?")}>Restore school design</button>
        </div>
      ) : <p className="mt-3 text-xs">Only someone who can publish may change the design.</p>}
      {message && <p role="status" className="mt-2 text-xs">{message}</p>}
    </div>
  );
}
export const validNode = (value: unknown) => nodeSchema.safeParse(value);
