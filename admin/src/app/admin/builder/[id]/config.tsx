"use client";
// What can be placed on the canvas, the boxes each element has, and how it is drawn while editing.
import { useEffect, useRef } from "react";
import { registerOverlayPortal, useGetPuck, type ComponentConfig, type Config, type Fields } from "@puckeditor/core";
import { ANIMATION_CSS, designCss, deviceForWidth, ELEMENT_TYPES, HOLDS, type Design, type ElementType, type Node, type Styles } from "@nws/shared/builder";
import { Blocks } from "@nws/shared/components/blocks";
import { ElementTree, ElementView } from "@nws/shared/components/elements";
import type { LiveBlock, SiteSettings } from "@nws/shared/lib/types";
import type { CanvasItem } from "./data";
import { FreeDrag, PageList, PanDrag, PANS, SwapDrag, SWAPS, TextDrag } from "./drag";
import { TopOfPage, TopSettings, type Top } from "./top";
import { ComponentField, ImageField, SectionField, StyleField, usePuckStore, useStudio } from "./fields";

/** Drag the corner to set the width and height for the device being edited. */
function Resize({ id }: { id: string }) {
  const selected = usePuckStore((s) => s.selectedItem?.props.id === id);
  const getPuck = useGetPuck();
  const handle = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = handle.current;
    if (!node) return;
    const release = registerOverlayPortal(node, { disableDrag: true });
    // Taken at the window, before the canvas's own listeners can swallow the press or start a drag.
    const view = node.ownerDocument.defaultView!;
    const down = (start: PointerEvent) => {
      if (start.target !== node) return;
      start.preventDefault();
      start.stopPropagation();
      const box = node.parentElement as HTMLElement;
      const page = node.ownerDocument;
      const from = { width: box.offsetWidth, height: box.offsetHeight };
      let next: { width: number; height: number } | null = null;
      const move = (e: PointerEvent) => {
        next = { width: Math.max(40, Math.round(from.width + e.clientX - start.clientX)), height: Math.max(24, Math.round(from.height + e.clientY - start.clientY)) };
        box.style.width = `${next.width}px`;
        box.style.height = `${next.height}px`;
      };
      const up = () => {
        page.removeEventListener("pointermove", move);
        page.removeEventListener("pointerup", up);
        box.style.width = box.style.height = "";
        const puck = getPuck();
        const at = puck.getSelectorForId(id);
        const item = puck.getItemById(id);
        if (!next || !at || !item) return;
        const device = deviceForWidth(Number(puck.appState.ui.viewports.current.width) || 1280);
        const style = (item.props.style ?? {}) as Styles;
        // Only the dimension that was actually dragged is fixed, so a text box does not get a stray height.
        const size = { ...(Math.abs(next.width - from.width) > 4 && { width: `${next.width}px`, maxWidth: "100%" }), ...(Math.abs(next.height - from.height) > 4 && { height: `${next.height}px` }) };
        puck.dispatch({ type: "replace", destinationIndex: at.index, destinationZone: at.zone, data: { ...item, props: { ...item.props, style: { ...style, [device]: { ...style[device], ...size } } } } });
      };
      page.addEventListener("pointermove", move);
      page.addEventListener("pointerup", up);
    };
    view.addEventListener("pointerdown", down, true);
    return () => { view.removeEventListener("pointerdown", down, true); release?.(); };
  }, [selected, id, getPuck]);
  if (!selected) return null;
  return <span ref={handle} title="Drag to resize" data-resize={id} style={{ position: "absolute", right: 0, bottom: 0, width: 16, height: 16, cursor: "nwse-resize", background: "#b83f18", border: "2px solid #fff", zIndex: 50 }} />;
}

/** A saved component is drawn as it is now; it is changed from the Templates panel. */
function Saved({ id, style, refId, dragRef }: { id: string; style?: Styles; refId?: string; dragRef: ((el: Element | null) => void) | null }) {
  const found = useStudio().library.find((i) => i.id === refId);
  return (
    <ElementView editing node={{ type: found ? "Container" : "Component", props: { id, style } }} root={{ ref: dragRef ?? undefined }}>
      {found && <ElementTree nodes={[found.node]} />}
    </ElementView>
  );
}

const text = (label: string) => ({ type: "text" as const, label });
const area = (label: string) => ({ type: "textarea" as const, label });
const select = (label: string, options: [string, string][]) => ({ type: "select" as const, label, options: options.map(([value, l]) => ({ value, label: l })) });
const image = (label = "Photo") => ({ type: "custom" as const, label, render: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => <ImageField label={label} value={value} onChange={(v) => onChange(v ?? "")} /> });
const style = { type: "custom" as const, label: "Style", render: ({ value, onChange }: { value: Styles; onChange: (v: Styles | undefined) => void }) => <StyleField value={value} onChange={onChange} /> };
const list = (label: string, one: string, parts: Record<string, unknown>) => ({
  type: "array" as const, label, arrayFields: parts as Fields, max: 60,
  defaultItemProps: { title: "", text: "", href: "", image: "" },
  getItemSummary: (item: { title?: string }, n?: number) => item.title || `${one} ${(n ?? 0) + 1}`,
});

const FIELDS: Record<ElementType, Record<string, unknown>> = {
  Section: {}, Container: {},
  Heading: { text: text("Heading"), level: select("Level", [["h1", "H1 (one per page)"], ["h2", "H2"], ["h3", "H3"], ["h4", "H4"]]) },
  Text: { text: area("Text (**bold**, *italic*, - list, [link](/page))") },
  Image: { image: image(), alt: text("What is in the photo") },
  Video: { href: text("YouTube link"), title: text("Title"), image: image("Cover photo") },
  Button: { text: text("Words on the button"), href: text("Opens this address"), sub: select("Look", [["", "Filled"], ["outline", "Outline"], ["link", "Plain link"]]) },
  Card: { image: image(), alt: text("What is in the photo"), title: text("Title"), text: area("Text"), href: text("Link") },
  Slider: { title: text("Name of the slider"), items: list("Slides", "Slide", { title: text("Title"), text: text("Short text"), href: text("Link"), image: image() }) },
  Testimonial: { text: area("What they said"), title: text("Name"), sub: text("Who they are"), image: image() },
  Counter: { title: text("Number, such as 120+"), text: text("Label") },
  Gallery: { items: list("Photos", "Photo", { image: image(), title: text("Caption") }) },
  Accordion: { items: list("Questions", "Question", { title: text("Question"), text: area("Answer") }) },
  Form: { form: select("Which form", [["contact", "Contact"], ["admission", "Admission enquiry"], ["career", "Career"]]) },
  Nav: { items: list("Links", "Link", { title: text("Words"), href: text("Address") }) },
  Divider: {}, Spacer: {},
  Component: { ref: { type: "custom", label: "Component", render: ({ value, onChange }: { value: string; onChange: (v: string | undefined) => void }) => <ComponentField value={value} onChange={onChange} /> } },
};

const card = { title: "", text: "", href: "", image: "" };
const DEFAULTS: Partial<Record<ElementType, Record<string, unknown>>> = {
  Heading: { text: "Heading", level: "h2" }, Text: { text: "Write your text here." }, Button: { text: "Button", href: "", sub: "" },
  Card: { title: "Card title", text: "" }, Counter: { title: "0", text: "Label" }, Form: { form: "contact" },
  Slider: { title: "Photos", items: [] }, Gallery: { items: [] }, Nav: { items: [{ ...card, title: "Link", href: "/" }] },
  Accordion: { items: [{ ...card, title: "Question", text: "Answer" }] },
};
const LABELS: Partial<Record<ElementType, string>> = { Container: "Box or columns", Text: "Text", Nav: "Navigation links", Accordion: "FAQ / accordion", Counter: "Statistic counter", Slider: "Slider / carousel", Component: "Saved component", Spacer: "Space" };

function element(type: ElementType): ComponentConfig {
  const holds = HOLDS.includes(type);
  return {
    label: LABELS[type] ?? type,
    inline: true,
    fields: { ...FIELDS[type], style, ...(holds && { content: { type: "slot", disallow: ["School"] } }) } as Fields,
    defaultProps: { ...DEFAULTS[type], ...(holds && { content: [] }) },
    render: ({ id, puck, content: Content, ...props }) => {
      if (type === "Component") return <Saved id={id} style={props.style as Styles} refId={props.ref as string} dragRef={puck.dragRef} />;
      const node = { type, props: { ...props, id } } as Node;
      return (
        <ElementView editing node={node} root={{ ref: puck.dragRef ?? undefined }} overlay={<><Resize id={id} /><FreeDrag id={id} /></>}>
          {/* The drop area takes over the element's own flex or grid settings. */}
          {holds && typeof Content === "function" && <Content className={`nws-slot ${type === "Section" ? "shell" : ""}`} minEmptyHeight={96} />}
        </ElementView>
      );
    },
  };
}

/** What each kind of section is called in the list. */
const KINDS: Record<string, string> = { hero: "Top banner", split: "Photo and text", cards: "Cards", stats: "Numbers", quote: "Quote", video: "Video", mosaic: "Photo collage", steps: "Steps", table: "Table", links: "Links", feed: "Latest items", contact: "Contact details", form: "Form", cta: "Call to action", text: "Text" };

/** A part of the page in the list: its own words for a name, and what kind of thing it is. */
const describe = (item: CanvasItem) => {
  const block = item.type === "School" ? (item.props.block as LiveBlock) : null;
  const kind = block ? (KINDS[block.type] ?? "Section") : (LABELS[item.type as ElementType] ?? item.type);
  const first = (item.props.content as CanvasItem[] | undefined)?.[0]?.props;
  const name = (block ? block.heading || block.eyebrow || block.body : (first?.text ?? first?.title ?? item.props.text ?? item.props.title)) as string | undefined;
  return { name: name || kind, kind };
};

/** Shown on the right while nothing is selected: what can be dragged, and the page from top to bottom. */
function PageGuide() {
  const { page } = useStudio();
  return (
    <div data-guide className="space-y-3 text-sm">
      <ol className="space-y-2 rounded-lg bg-paper p-3 text-ink-soft">
        {["Click anything on the page to change it.", "Click an item on the left to add it.", "Press Publish to show it on the website."].map((step, n) => (
          <li key={step} className="flex gap-2"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{n + 1}</span>{step}</li>
        ))}
      </ol>
      <TopSettings />
      <h3 className="pt-1 text-sm font-bold">Parts of this page</h3>
      <PageList describe={describe} />
      <details className="rounded-lg bg-paper p-3 text-xs text-ink-soft">
        <summary className="cursor-pointer font-semibold">More tips</summary>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>Drag a row above to move that part up or down, or press + to add below it.</li>
          <li><b>Swap sides:</b> click a section on the page, then drag its photo or words across.</li>
          <li><b>Change a photo:</b> drag one from <b>Photos</b>, or from your computer, onto it.</li>
        </ul>
      </details>
      <a href={`/admin/pages/${page.id}`} className="btn-outline w-full px-3 py-2 text-xs">Only changing words? Open the simple editor</a>
    </div>
  );
}

/** A school section as it looks on the website, with the dragging added. */
function SchoolSection({ id, block, settings, dragRef }: { id: string; block: LiveBlock; settings: SiteSettings; dragRef: ((el: Element | null) => void) | null }) {
  const box = useRef<HTMLDivElement | null>(null);
  return (
    <div ref={(el) => { box.current = el; dragRef?.(el); }} style={{ position: "relative" }}>
      <div inert data-site><Blocks content={{ summary: "", blocks: [block] }} settings={settings} offset={1} /></div>
      {PANS(block) && <PanDrag id={id} box={box} />}
      <TextDrag id={id} box={box} />
      {SWAPS(block) && <SwapDrag id={id} box={box} />}
    </div>
  );
}

/** Flex and grid are set on the element; its drop area passes them on to the children. */
const SLOT_CSS = ".nws-slot{display:inherit;flex-direction:inherit;flex-wrap:inherit;justify-content:inherit;align-items:inherit;gap:inherit;grid-template-columns:inherit;grid-column:1/-1;flex:1 1 auto;width:100%;min-width:0}";

export function makeConfig(settings: SiteSettings, design: Design, fonts: React.CSSProperties, title: string): Config {
  const School: ComponentConfig = {
    label: "School section",
    inline: true,
    fields: { block: { type: "custom", render: ({ value, onChange }) => <SectionField value={value as LiveBlock} onChange={onChange} /> } } as Fields,
    permissions: { insert: false },
    render: ({ id, block, puck }) => <SchoolSection id={id} block={block as LiveBlock} settings={settings} dragRef={puck.dragRef} />,
  };
  return {
    components: { ...Object.fromEntries(ELEMENT_TYPES.map((t) => [t, element(t)])), School },
    categories: {
      content: { title: "Words and photos", components: ["Heading", "Text", "Image", "Button", "Video", "Card"] },
      layout: { title: "Arrange the page", components: ["Section", "Container", "Divider", "Spacer"] },
      showcase: { title: "Sliders, numbers, questions", components: ["Slider", "Gallery", "Testimonial", "Counter", "Accordion"], defaultExpanded: false },
      site: { title: "Forms and links", components: ["Form", "Nav", "Component"], defaultExpanded: false },
      other: { visible: false },
    },
    root: {
      fields: { guide: { type: "custom", render: () => <PageGuide /> } } as Fields,
      render: ({ children, ...top }: { children?: React.ReactNode } & Partial<Top>) => (
        <div data-site style={fonts} className="bg-white text-ink">
          <style dangerouslySetInnerHTML={{ __html: SLOT_CSS + ANIMATION_CSS + designCss(design) }} />
          <TopOfPage title={title} summary={top.summary} look={top.look} color={top.color} moved={top.moved} />
          {children}
        </div>
      ),
    },
  };
}
