// Between the saved page (a list of sections) and the builder's canvas (a tree of items). A school
// section stays exactly what it was; runs of new elements are kept together in a `canvas` section.
import { HOLDS, type ElementType, type Node } from "@nws/shared/builder";
import type { Block, LiveBlock, LiveContent, PageContent } from "@nws/shared/lib/types";

export type CanvasItem = { type: string; props: Record<string, unknown> & { id: string } };

const toItem = (node: Node): CanvasItem => ({
  type: node.type,
  props: { ...node.props, ...(HOLDS.includes(node.type) && { content: (node.props.content ?? []).map(toItem) }) },
});

export const sectionItem = (block: LiveBlock, id: string): CanvasItem => ({ type: "School", props: { id, block } });

export const toCanvas = (content: LiveContent): CanvasItem[] =>
  content.blocks.flatMap((b, i) => (b.type === "canvas" ? (b.tree ?? []).map(toItem) : [sectionItem(b, `school-${i}`)]));

export function toNode(item: CanvasItem): Node {
  const { content, ...props } = item.props as Node["props"] & { content?: CanvasItem[] };
  return { type: item.type as ElementType, props: { ...props, ...(HOLDS.includes(item.type as ElementType) && { content: (content ?? []).map(toNode) }) } };
}

const canvasBlock = (): Block => ({ type: "canvas", eyebrow: "", heading: "", body: "", image: "", imageAlt: "", cta: "", href: "", tone: "white", source: "", items: [], tree: [] });

export function toContent(items: CanvasItem[], summary: string, look?: PageContent["look"], color?: string, moved?: PageContent["moved"]): PageContent {
  const blocks: Block[] = [];
  for (const item of items) {
    if (item.type === "School") {
      const { feed: _feed, ...block } = item.props.block as LiveBlock;
      blocks.push({ ...block, items: block.items.filter((i) => i.title || i.text || i.href || i.image) });
    } else {
      const last = blocks.at(-1);
      if (last?.type === "canvas" && (last.tree!.length < 100)) last.tree!.push(toNode(item));
      else blocks.push({ ...canvasBlock(), tree: [toNode(item)] });
    }
  }
  return { summary, look, color, moved, blocks };
}

const uid = () => `n${Math.random().toString(36).slice(2, 10)}`;
const make = (type: ElementType, props: Omit<Node["props"], "id"> = {}): Node => ({ type, props: { id: uid(), ...props } });

/** The kinds of school section whose parts can be pulled apart without losing anything that matters. */
export const SPLITTABLE: Block["type"][] = ["split", "text", "quote", "cards", "stats", "mosaic", "cta"];

/** A school section rebuilt from separate elements, each of which can then be moved and styled. */
export function breakApart(b: LiveBlock): CanvasItem {
  const dark = b.color ? parseInt(b.color.slice(1, 3), 16) * 0.299 + parseInt(b.color.slice(3, 5), 16) * 0.587 + parseInt(b.color.slice(5, 7), 16) * 0.114 < 150 : b.tone === "ink" || b.type === "cta" || b.type === "stats";
  const background = b.color || (dark ? "var(--color-ink-deep)" : b.tone === "paper" ? "var(--color-paper)" : b.tone === "accent" ? "var(--color-brand-soft)" : "");
  const centred = ["cards", "stats", "mosaic", "cta", "quote"].includes(b.type);
  const button = b.cta && b.href ? [make("Button", { text: b.cta, href: b.href, sub: "" })] : [];
  const words = [
    ...(b.eyebrow ? [make("Text", { text: b.eyebrow })] : []),
    ...(b.heading ? [make("Heading", { text: b.heading, level: "h2" })] : []),
    ...(b.body ? [make(b.type === "quote" ? "Testimonial" : "Text", { text: b.body })] : []),
    ...button,
  ];
  const picture = (url: string, alt: string) => make("Image", { image: url, alt: alt || b.heading || "School photo" });
  const grid = (columns: number, content: Node[]) => make("Container", { style: { desktop: { columns: String(columns), gap: "32px" }, ...(columns > 2 && { tablet: { columns: "2" } }), mobile: { columns: "1" } }, content });

  let content: Node[];
  if (b.type === "split") {
    const text = make("Container", { content: words });
    const photos = make("Container", { content: [picture(b.image || "/school/classroom-writing.webp", b.imageAlt), ...(b.items[0]?.image ? [picture(b.items[0].image, b.items[0].title)] : [])] });
    // The school design puts the photograph on the right on cream sections.
    content = [grid(2, (b.tone === "paper") !== !!b.flip ? [text, photos] : [photos, text])];
  } else {
    content = [...words];
    if (b.type === "cards") content.push(grid(b.columns ?? Math.min(3, b.items.length || 1), b.items.map((i) => make("Card", { title: i.title, text: i.text, href: i.href, image: i.image, alt: i.title }))));
    if (b.type === "stats") content.push(grid(b.columns ?? Math.min(4, b.items.length || 1), b.items.map((i) => make("Counter", { title: i.title, text: i.text }))));
    if (b.type === "mosaic") content.push(make("Gallery", { items: b.items.map((i) => ({ title: i.title, text: "", href: "", image: i.image })) }));
    if (b.image && b.type !== "stats" && b.type !== "cta") content.push(picture(b.image, b.imageAlt));
  }
  const style = { ...(background && { background }), ...(dark && { color: "#ffffff" }), ...(centred && { textAlign: "center" as const }) };
  return toItem(make("Section", { ...(Object.keys(style).length && { style: { desktop: style } }), content }));
}
