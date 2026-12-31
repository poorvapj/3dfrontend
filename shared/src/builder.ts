// The visual builder's page format: a tree of elements with per-device styles. Every value is checked
// here, and CSS is generated only from checked values, so page content can never carry code.
import { z } from "zod";

/** Only same-site, https, mail and phone links; blocks javascript: and protocol-relative URLs. */
export const safeHref = (v: string) => v === "" || /^(\/(?![\/\\\t\r\n])|https:\/\/|mailto:|tel:|#)/.test(v);
export const link = z.string().max(500).refine(safeHref, "Links must start with /, https://, mailto: or tel:");

export const SCHEMA_VERSION = 1;
export const ELEMENT_TYPES = ["Section", "Container", "Heading", "Text", "Image", "Video", "Button", "Card", "Slider", "Testimonial", "Counter", "Gallery", "Accordion", "Form", "Nav", "Divider", "Spacer", "Component"] as const;
export type ElementType = (typeof ELEMENT_TYPES)[number];
/** Elements that hold other elements. */
export const HOLDS: ElementType[] = ["Section", "Container"];
export const DEVICES = ["desktop", "tablet", "mobile"] as const;
export type Device = (typeof DEVICES)[number];
/** Tablet rules apply below the first width, mobile rules below the second. Desktop is the base. */
export const BREAKPOINTS = { tablet: 1023, mobile: 639 };
export const deviceForWidth = (width: number): Device => (width <= BREAKPOINTS.mobile ? "mobile" : width <= BREAKPOINTS.tablet ? "tablet" : "desktop");

const LENGTH = String.raw`(auto|0|-?\d{1,4}(\.\d{1,2})?(px|%|rem|em|vw|vh))`;
const length = z.string().regex(new RegExp(`^${LENGTH}?$`), "Use a size like 16px, 2rem or 50%.");
const spacing = z.string().regex(new RegExp(`^(${LENGTH}( ${LENGTH}){0,3})?$`), "Use up to four sizes, for example 16px 24px.");
export const THEME_COLOURS = ["brand", "brand-dark", "brand-soft", "ink", "ink-soft", "ink-deep", "paper", "line", "muted"] as const;
const colour = z.string().regex(new RegExp(`^(#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?|transparent|var\\(--color-(${THEME_COLOURS.join("|")})\\))?$`), "Choose a colour.");
const oneOf = <const T extends string>(...values: T[]) => z.enum(["", ...values] as ["", ...T[]]);
// A photograph address that is also safe inside url("…").
const picture = z.string().max(500).regex(/^((\/(?!\/)|https:\/\/)[^"'()\\\s<>]*)?$/, "Choose a photo, or an https:// address.");

/** The fonts that can be chosen. Each app loads them in its own lib/fonts.ts. */
export const FONT_CHOICES = [["display", "Josefin Sans"], ["body", "Poppins"], ["serif", "Georgia"], ["playfair", "Playfair Display"], ["lora", "Lora"], ["merriweather", "Merriweather"], ["montserrat", "Montserrat"], ["nunito", "Nunito"]] as const;
export type FontKey = (typeof FONT_CHOICES)[number][0];
const FONT_KEYS = FONT_CHOICES.map(([key]) => key);
/** The extra fonts, as the pages' styles refer to them. */
const EXTRA = { playfair: "var(--f-playfair), Georgia, serif", lora: "var(--f-lora), Georgia, serif", merriweather: "var(--f-merriweather), Georgia, serif", montserrat: "var(--f-montserrat), system-ui, sans-serif", nunito: "var(--f-nunito), system-ui, sans-serif" };

/** What each choice means in a stylesheet. */
export const FONT_STACKS: Record<FontKey, string> = { display: "var(--font-serif, var(--font-display))", body: "var(--font-body, var(--font-sans))", serif: "Georgia, 'Times New Roman', serif", ...EXTRA };

export const styleSchema = z.object({
  width: length, height: length, minWidth: length, maxWidth: length, minHeight: length,
  padding: spacing, margin: spacing, gap: spacing,
  fontFamily: oneOf(...FONT_KEYS, "mono"), fontSize: length,
  fontWeight: oneOf("300", "400", "500", "600", "700"), textAlign: oneOf("left", "center", "right", "justify"),
  lineHeight: z.string().regex(/^(\d(\.\d{1,2})?)?$/, "Line height is a number such as 1.5."),
  color: colour, background: colour,
  borderWidth: spacing, borderStyle: oneOf("solid", "dashed", "dotted", "none"), borderColor: colour, borderRadius: spacing,
  shadow: oneOf("none", "sm", "md", "lg"),
  display: oneOf("block", "flex", "grid"),
  flexDirection: oneOf("row", "column", "row-reverse", "column-reverse"), flexWrap: oneOf("nowrap", "wrap"),
  justifyContent: oneOf("flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"),
  alignItems: oneOf("stretch", "flex-start", "center", "flex-end", "baseline"),
  alignSelf: oneOf("auto", "stretch", "flex-start", "center", "flex-end"),
  columns: z.string().regex(/^([1-9]|1[0-2])?$/),
  position: oneOf("static", "relative", "absolute", "sticky"), top: length, right: length, bottom: length, left: length,
  zIndex: z.string().regex(/^(-?\d{1,3})?$/),
  backgroundImage: picture, backgroundSize: oneOf("cover", "contain", "auto"),
  backgroundPosition: oneOf("center", "top", "bottom", "left", "right"),
  overlayColor: colour, overlayOpacity: z.string().regex(/^(0|0?\.\d{1,2}|1)?$/, "Overlay strength is between 0 and 1."),
  objectFit: oneOf("cover", "contain", "fill"), objectPosition: oneOf("center", "top", "bottom", "left", "right"),
  visibility: oneOf("show", "hide"),
  animation: oneOf("none", "fade", "up", "zoom"), animationDelay: z.string().regex(/^(\d(\.\d{1,2})?)?$/),
}).partial();
export type Style = z.infer<typeof styleSchema>;
export type Styles = Partial<Record<Device, Style>>;

const short = z.string().max(300);
const item = z.object({ title: short.default(""), text: z.string().max(2000).default(""), href: link.default(""), image: link.default("") });
export type ElementItem = z.infer<typeof item>;

export type Node = {
  type: ElementType;
  props: {
    id: string; style?: Partial<Record<Device, Style>>;
    text?: string; title?: string; sub?: string; href?: string; image?: string; alt?: string;
    level?: string; form?: "admission" | "contact" | "career"; ref?: string; items?: ElementItem[]; content?: Node[];
  };
};

export const nodeSchema: z.ZodType<Node> = z.lazy(() => z.object({
  type: z.enum(ELEMENT_TYPES),
  props: z.object({
    id: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/),
    style: z.object({ desktop: styleSchema, tablet: styleSchema, mobile: styleSchema }).partial().optional(),
    text: z.string().max(10000).optional(), title: short.optional(), sub: short.optional(),
    href: link.optional(), image: link.optional(), alt: short.optional(),
    level: z.enum(["h1", "h2", "h3", "h4"]).optional(), form: z.enum(["admission", "contact", "career"]).optional(),
    ref: z.string().max(80).optional(), items: z.array(item).max(60).optional(),
    content: z.array(nodeSchema).max(60).optional(),
  }),
})) as z.ZodType<Node>;

export function countNodes(nodes: Node[], depth = 1): { total: number; depth: number } {
  return nodes.reduce((sum, n) => {
    const inner = n.props.content?.length ? countNodes(n.props.content, depth + 1) : { total: 0, depth };
    return { total: sum.total + 1 + inner.total, depth: Math.max(sum.depth, inner.depth) };
  }, { total: 0, depth });
}
export const treeSchema = z.array(nodeSchema).max(100).superRefine((nodes, ctx) => {
  const { total, depth } = countNodes(nodes);
  if (total > 400) ctx.addIssue({ code: "custom", message: "A section can hold at most 400 elements." });
  if (depth > 8) ctx.addIssue({ code: "custom", message: "Elements can be nested at most 8 deep." });
});

/** A saved section, or a component that updates everywhere it is placed. */
export const libraryItemSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/), name: z.string().trim().min(1, "Give it a name.").max(80),
  kind: z.enum(["section", "component"]), node: nodeSchema,
});
export type LibraryItem = z.infer<typeof libraryItemSchema>;

export const DESIGN_COLOURS = [["brand", "Main colour"], ["brand-dark", "Main colour, darker"], ["brand-soft", "Main colour, light"], ["ink", "Text and headings"], ["ink-deep", "Dark backgrounds"], ["paper", "Light background"]] as const;
const hex = z.string().regex(/^(#[0-9a-fA-F]{6})?$/);
/** Site-wide colours and fonts. Anything left empty keeps the school's own design. */
export const designSchema = z.object({
  colours: z.object({ brand: hex, "brand-dark": hex, "brand-soft": hex, ink: hex, "ink-deep": hex, paper: hex }).partial().default({}),
  headingFont: oneOf(...FONT_KEYS).default(""),
  bodyFont: oneOf(...FONT_KEYS).default(""),
  baseSize: z.string().regex(/^(1[4-9]|20)?$/).default(""),
});
export type Design = z.infer<typeof designSchema>;

const SERIF = "Georgia, 'Times New Roman', serif";
export function designCss(design: Design | null | undefined) {
  if (!design) return "";
  const fonts = { display: "var(--font-serif, var(--font-display))", body: "var(--font-body, var(--font-sans))", serif: SERIF, ...EXTRA } as const;
  const vars = Object.entries(design.colours).filter(([, v]) => v).map(([k, v]) => `--color-${k}:${v}`);
  const rules = vars.length ? [`:root{${vars.join(";")}}`] : [];
  if (design.headingFont) rules.push(`h1,h2,h3,h4,.display{font-family:${fonts[design.headingFont]}}`);
  if (design.bodyFont) rules.push(`body{font-family:${fonts[design.bodyFont]}}`);
  if (design.baseSize) rules.push(`html{font-size:${design.baseSize}px}`);
  return rules.join("");
}

const FONTS = { display: "var(--font-display)", body: "var(--font-sans)", serif: SERIF, mono: "ui-monospace, Consolas, monospace", ...EXTRA };
const SHADOWS = { none: "none", sm: "0 1px 3px rgb(12 20 56 / .14)", md: "0 8px 24px -8px rgb(12 20 56 / .25)", lg: "0 24px 60px -20px rgb(12 20 56 / .38)" };
const PLAIN: Partial<Record<keyof Style, string>> = {
  width: "width", height: "height", minWidth: "min-width", maxWidth: "max-width", minHeight: "min-height", padding: "padding", margin: "margin", gap: "gap",
  fontSize: "font-size", fontWeight: "font-weight", textAlign: "text-align", lineHeight: "line-height", color: "color", background: "background-color",
  borderWidth: "border-width", borderStyle: "border-style", borderColor: "border-color", borderRadius: "border-radius", display: "display",
  flexDirection: "flex-direction", flexWrap: "flex-wrap", justifyContent: "justify-content", alignItems: "align-items", alignSelf: "align-self",
  position: "position", top: "top", right: "right", bottom: "bottom", left: "left", zIndex: "z-index",
  backgroundSize: "background-size", backgroundPosition: "background-position",
};
/** #rrggbb or a theme colour, faded to the given strength. */
const faded = (c: string, a: string) => `color-mix(in srgb, ${c} ${Math.round(Number(a) * 100)}%, transparent)`;

/** The rules for one device. `desktop` supplies what an override leaves unsaid. */
function declarations(s: Style, desktop: Style, type: ElementType, editing: boolean) {
  const out: string[] = [];
  for (const [key, property] of Object.entries(PLAIN) as [keyof Style, string][]) if (s[key]) out.push(`${property}:${s[key]}`);
  if (s.borderWidth && !s.borderStyle && !desktop.borderStyle) out.push("border-style:solid");
  if (s.fontFamily) out.push(`font-family:${FONTS[s.fontFamily]}`);
  if (s.shadow) out.push(`box-shadow:${SHADOWS[s.shadow]}`);
  if (s.columns) out.push(`grid-template-columns:repeat(${s.columns},minmax(0,1fr))`, "display:grid");
  const image = s.backgroundImage ?? (s.overlayColor || s.overlayOpacity ? desktop.backgroundImage : undefined);
  if (image) {
    const tint = s.overlayColor || desktop.overlayColor;
    const layer = tint ? `linear-gradient(${faded(tint, s.overlayOpacity || desktop.overlayOpacity || "0.5")},${faded(tint, s.overlayOpacity || desktop.overlayOpacity || "0.5")}),` : "";
    out.push(`background-image:${layer}url("${image}")`);
    if (!s.backgroundSize && !desktop.backgroundSize) out.push("background-size:cover");
    if (!s.backgroundPosition && !desktop.backgroundPosition) out.push("background-position:center");
  }
  // In the editor a hidden element stays visible but faded, so it can still be selected.
  if (s.visibility === "hide") out.push(editing ? "opacity:.3;outline:2px dashed #94a3b8" : "display:none");
  if (s.visibility === "show" && desktop.visibility === "hide") out.push(editing ? "opacity:1;outline:none" : `display:${s.display ?? desktop.display ?? (type === "Container" ? "flex" : "block")}`);
  if (s.animation && s.animation !== "none" && !editing) out.push(`animation:nws-${s.animation} .7s ease both`);
  if (s.animation === "none") out.push("animation:none");
  if (s.animationDelay) out.push(`animation-delay:${s.animationDelay}s`);
  return out;
}

/** CSS for one element. The class is repeated so that it wins over the element's default styling. */
export function nodeCss(node: Pick<Node, "type" | "props">, editing = false) {
  const styles = node.props.style;
  if (!styles) return "";
  const at = `.n-${node.props.id}.n-${node.props.id}`;
  const desktop = styles.desktop ?? {};
  let css = "";
  for (const device of DEVICES) {
    const s = styles[device];
    if (!s) continue;
    const rules = declarations(s, desktop, node.type, editing);
    const inner = [s.objectFit && `object-fit:${s.objectFit}`, s.objectPosition && `object-position:${s.objectPosition}`, s.height && "height:100%"].filter(Boolean);
    let block = rules.length ? `${at}{${rules.join(";")}}` : "";
    if (inner.length) block += `${at} img{${inner.join(";")}}`;
    css += !block ? "" : device === "desktop" ? block : `@media (max-width:${BREAKPOINTS[device]}px){${block}}`;
  }
  return css;
}

export const ANIMATION_CSS = "@keyframes nws-fade{from{opacity:0}}@keyframes nws-up{from{opacity:0;transform:translateY(24px)}}@keyframes nws-zoom{from{opacity:0;transform:scale(.94)}}@media (prefers-reduced-motion:reduce){[class*=n-]{animation:none!important}}";

const newId = () => `n${Math.random().toString(36).slice(2, 10)}`;
/** A copy with fresh ids, so two copies never share styles. */
export const cloneNode = (node: Node): Node => ({ type: node.type, props: { ...structuredClone(node.props), id: newId(), ...(node.props.content && { content: node.props.content.map(cloneNode) }) } });
