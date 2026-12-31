// Page content: the contract between the page builder, the public renderer and the API.
import { z } from "zod";
import { FONT_CHOICES, link, safeHref, treeSchema } from "./builder";
export { link, safeHref };

export const BLOCK_TYPES = ["hero", "text", "split", "cards", "stats", "quote", "mosaic", "video", "steps", "table", "links", "cta", "feed", "form", "contact", "canvas"] as const;
export const FEEDS = ["news", "announcements", "events", "faculty", "leadership", "achievements", "gallery", "videos", "testimonials"] as const;
export const FORMS = ["admission", "contact", "career"] as const;

const short = z.string().max(300);

/** An editor's choice of lettering for one section's headings or text. Empty keeps the design's own. */
const lettering = z.object({
  font: z.enum(["", ...FONT_CHOICES.map(([key]) => key)]).default(""),
  size: z.enum(["", "s", "l", "xl"]).default(""),
  bold: z.boolean().default(false),
  italic: z.boolean().default(false),
});

const look = z.object({ heading: lettering.optional(), body: lettering.optional(), align: z.enum(["", "left", "center", "right"]).optional() });

const offset = z.number().int().min(-2000).max(2000);
const spot = z.object({ x: offset, y: offset });
/** The lettering, and the form as one piece, that can be dragged elsewhere in the visual builder. */
export type Movable = "eyebrow" | "heading" | "text" | "form";
export const blockSchema = z.object({
  type: z.enum(BLOCK_TYPES),
  eyebrow: short.default(""),
  heading: short.default(""),
  body: z.string().max(10000).default(""),
  image: link.default(""),
  imageAlt: short.default(""),
  cta: short.default(""),
  href: link.default(""),
  tone: z.enum(["paper", "white", "ink", "accent"]).default("paper"),
  /** A colour chosen by the editor; it wins over `tone`. */
  color: z.string().regex(/^(#[0-9a-fA-F]{6})?$/, "Colours look like #1a2b3c.").optional(),
  source: z.string().max(30).default(""),
  /** Photo and words change sides; set by dragging one across in the visual builder. */
  flip: z.boolean().optional(),
  look: look.optional(),
  /** Lettering dragged elsewhere in the builder, in pixels from its usual place; wide screens only. */
  moved: z.object({ eyebrow: spot, heading: spot, text: spot, form: spot }).partial().optional(),
  /** Which part of the section's photo is shown, in percent, and how close. */
  focus: z.object({ x: z.number().int().min(0).max(100), y: z.number().int().min(0).max(100), zoom: z.number().int().min(100).max(200) }).optional(),
  /** How many sit side by side on a wide screen; unset keeps the design's own choice. */
  columns: z.number().int().min(1).max(6).optional(),
  /** How many entries an automatic list shows. */
  limit: z.number().int().min(1).max(40).optional(),
  items: z.array(z.object({ title: short, text: z.string().max(1000).default(""), href: link.default(""), image: link.default("") })).max(80).default([]),
  /** Elements placed with the visual builder; only for `canvas` sections. */
  tree: treeSchema.optional(),
});
export type Block = z.infer<typeof blockSchema>;

export const contentSchema = z.object({
  summary: z.string().max(500).default(""),
  /** Lettering of the page title and the line under it. */
  look: look.optional(),
  /** Colour behind the page title, chosen by the editor; unset keeps the design's own. */
  color: z.string().regex(/^(#[0-9a-fA-F]{6})?$/, "Colours look like #1a2b3c.").optional(),
  /** The page title and the line under it, dragged elsewhere. */
  moved: z.object({ heading: spot, text: spot }).partial().optional(),
  blocks: z.array(blockSchema).max(60),
});
export type PageContent = z.infer<typeof contentSchema>;
