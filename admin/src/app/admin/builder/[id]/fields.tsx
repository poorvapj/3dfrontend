"use client";
// The builder's own property controls: photos, school sections and the per-device style panel.
import { confirmed } from "@nws/shared/components/form";
import { createContext, useContext, useState } from "react";
import { createUsePuck, useGetPuck } from "@puckeditor/core";
import { deviceForWidth, styleSchema, THEME_COLOURS, type Design, type Device, type LibraryItem, type Style, type Styles, FONT_CHOICES } from "@nws/shared/builder";
import { PhotoAdjust } from "@/components/app/photo-adjust";
import { TextStyle } from "@/components/app/text-style";
import type { Block, BuilderView, LiveBlock } from "@nws/shared/lib/types";
import { PhotoField } from "@/components/app/photo-field";
import type { Photo } from "@/lib/photos";
import { breakApart, SPLITTABLE } from "./data";
import { Arrange, ColourField, ITEMS, SOURCES } from "../../pages/[id]/editor";

export type Studio = {
  photos: Photo[];
  library: LibraryItem[]; setLibrary: (items: LibraryItem[]) => void;
  design: Design; setDesign: (design: Design) => void;
  canEdit: boolean; canPublish: boolean;
  page: BuilderView["page"]; revisions: BuilderView["revisions"];
  note: { text: string; bad?: boolean }; notify: (text: string) => void;
  save: () => void; preview: () => void; publish: () => void; dirty: () => boolean; history: () => void;
};
/** The panels and the top bar read everything from here, so that they are never rebuilt while in use. */
export const StudioContext = createContext<Studio>(null!);
export const useStudio = () => useContext(StudioContext);
export const usePuckStore = createUsePuck();
export const useDevice = (): Device => usePuckStore((s) => deviceForWidth(Number(s.appState.ui.viewports.current.width) || 1280));

type FieldProps<T> = { value: T; onChange: (value: T) => void };

export function ImageField({ value, onChange, label = "Photo" }: FieldProps<string | undefined> & { label?: string }) {
  const { photos } = useStudio();
  return <PhotoField key={value} name="" label={label} photos={photos} defaultValue={value ?? ""} onPick={onChange} />;
}

export function ComponentField({ value, onChange }: FieldProps<string | undefined>) {
  const saved = useStudio().library.filter((i) => i.kind === "component");
  return (
    <label className="block"><span className="label">Saved component</span>
      <select className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose one…</option>
        {saved.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
      {!saved.length && <span className="mt-1 block text-xs text-muted">None yet. Select an element, then save it from Templates.</span>}
    </label>
  );
}

/** A school section keeps its own design; here its words, photos, colour and layout are changed. */
export function SectionField({ value, onChange }: FieldProps<LiveBlock>) {
  const b = value;
  const set = (patch: Partial<Block>) => onChange({ ...b, ...patch });
  const names = ITEMS[b.type];
  const text = (name: "heading" | "eyebrow" | "cta" | "href", label: string) => (
    <label className="block"><span className="label">{label}</span><input className="input" value={b[name]} onChange={(e) => set({ [name]: e.target.value })} /></label>
  );
  const getPuck = useGetPuck();
  if (b.type === "canvas") return null;
  const unlock = async () => {
    const puck = getPuck();
    const id = puck.selectedItem?.props.id;
    if (!id || !(await confirmed("Split this section into separate photo, heading and text? You can then drag each one. The look may differ slightly; Undo brings it back."))) return;
    puck.dispatch({ type: "setData", data: { content: puck.appState.data.content.map((item) => (item.props.id === id ? breakApart(b) : item)) as typeof puck.appState.data.content } });
  };
  return (
    <div className="space-y-3">
      {SPLITTABLE.includes(b.type) && (
        <div className="rounded border border-line bg-brand-soft p-2">
          <button type="button" className="btn-primary w-full justify-center text-xs" onClick={unlock}>Make parts movable</button>
          <p className="mt-1 text-xs">To drag the photo or text to another place.</p>
        </div>
      )}
      {/* The photo and its cropping come first, where they are seen without scrolling. */}
      {["split", "quote", "video", "stats", "hero", "cta"].includes(b.type) && <ImageField value={b.image} onChange={(image) => set({ image: image ?? "", focus: undefined })} />}
      {["split", "quote", "stats", "hero", "cta"].includes(b.type) && b.image && <PhotoAdjust focus={b.focus} onChange={(focus) => set({ focus })} />}
      {text("heading", "Heading")}
      {text("eyebrow", "Small line above")}
      {b.type !== "feed" && <label className="block"><span className="label">Text</span><textarea className="input" rows={4} value={b.body} onChange={(e) => set({ body: e.target.value })} /></label>}
      <TextStyle look={b.look} onChange={(look) => set({ look })} />
      {text("cta", "Button text")}
      {text("href", "Button link")}
      <ColourField b={b} onChange={set} />
      {SOURCES[b.type] && <label className="block"><span className="label">Style or list shown</span><select className="input" value={b.source} onChange={(e) => set({ source: e.target.value })}>{SOURCES[b.type]!.map((v) => <option key={v}>{v}</option>)}</select></label>}
      <Arrange b={b} one={b.type === "feed" || b.type === "hero" ? undefined : names?.one} onChange={set} />
      {names && b.items.map((item, n) => {
        const change = (patch: Partial<Block["items"][number]>) => set({ items: b.items.map((x, m) => (m === n ? { ...x, ...patch } : x)) });
        return (
          <details key={n} className="rounded border border-line bg-paper p-2">
            <summary className="cursor-pointer text-xs font-semibold">{names.one} {n + 1}{item.title && `: ${item.title}`}</summary>
            <div className="mt-2 space-y-2">
              {(["title", "text", "href"] as const).map((f) => names[f] && <label key={f} className="block"><span className="label">{names[f]}</span><input className="input" value={item[f]} onChange={(e) => change({ [f]: e.target.value })} /></label>)}
              {names.image && <ImageField label={names.image} value={item.image} onChange={(image) => change({ image: image ?? "" })} />}
              <button type="button" className="text-xs text-red-800 underline" onClick={() => set({ items: b.items.filter((_, m) => m !== n) })}>Remove</button>
            </div>
          </details>
        );
      })}
    </div>
  );
}

type Key = keyof Style;
const Choice = ({ label, value, options, placeholder, onChange }: { label: string; value?: string; options: readonly (string | [string, string])[]; placeholder: string; onChange: (v: string) => void }) => (
  <label className="block"><span className="label">{label}</span>
    <select className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
      <option value="">{placeholder}</option>
      {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
    </select>
  </label>
);

/** A typed value is only applied once it is valid, so a half-typed size never breaks a save. */
function Size({ name, label, value, inherited, onChange }: { name: Key; label: string; value?: string; inherited?: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? value ?? "";
  const bad = draft !== null && !styleSchema.shape[name].safeParse(draft.trim()).success;
  return (
    <label className="block"><span className="label">{label}</span>
      <input className={`input ${bad ? "border-red-500" : ""}`} value={shown} placeholder={inherited || "auto"} aria-invalid={bad}
        onChange={(e) => { setDraft(e.target.value); if (styleSchema.shape[name].safeParse(e.target.value.trim()).success) onChange(e.target.value.trim()); }}
        onBlur={() => setDraft(null)} />
    </label>
  );
}

function Colour({ label, value, onChange }: { label: string; value?: string; onChange: (v: string) => void }) {
  return (
    <div><span className="label">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        <input type="color" aria-label={label} value={value?.startsWith("#") ? value.slice(0, 7) : "#16265a"} onChange={(e) => onChange(e.target.value)} className="h-7 w-9 cursor-pointer border border-line bg-white" />
        {THEME_COLOURS.map((c) => <button key={c} type="button" title={c} aria-label={`${label}: ${c}`} aria-pressed={value === `var(--color-${c})`} onClick={() => onChange(`var(--color-${c})`)} className="size-5 cursor-pointer rounded-full border border-line aria-pressed:ring-2 aria-pressed:ring-brand" style={{ backgroundColor: `var(--color-${c})` }} />)}
        {value && <button type="button" className="text-xs underline" onClick={() => onChange("")}>Clear</button>}
      </div>
    </div>
  );
}

const Group = ({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) => (
  <details open={open} className="border-t border-line py-2">
    <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider">{title}</summary>
    <div className="mt-2 grid grid-cols-2 gap-2">{children}</div>
  </details>
);

export function StyleField({ value, onChange }: FieldProps<Styles | undefined>) {
  const device = useDevice();
  const own: Style = value?.[device] ?? {};
  const base: Style = device === "desktop" ? {} : { ...value?.desktop, ...(device === "mobile" ? value?.tablet : {}) };
  const set = (key: Key, v: string) => {
    const next = { ...own, [key]: v };
    if (!v) delete next[key];
    onChange({ ...value, [device]: next });
  };
  const size = (name: Key, label: string) => <Size key={`${device}-${name}`} name={name} label={label} value={own[name]} inherited={base[name]} onChange={(v) => set(name, v)} />;
  const pick = (name: Key, label: string, options: readonly (string | [string, string])[]) => <Choice label={label} value={own[name]} options={options} placeholder={base[name] ? `${base[name]} (inherited)` : "Default"} onChange={(v) => set(name, v)} />;
  const full = (node: React.ReactNode) => <div className="col-span-2">{node}</div>;
  return (
    <div>
      <p className="mb-2 rounded bg-brand-soft p-2 text-xs">Editing <strong>{device}</strong> styles. {device === "desktop" ? "Tablet and mobile follow these unless you change them there." : "Changes here do not affect larger screens."}</p>
      <Group title="Size" open>{size("width", "Width")}{size("height", "Height")}{size("minWidth", "Min width")}{size("maxWidth", "Max width")}{size("minHeight", "Min height")}</Group>
      <Group title="Spacing">{size("padding", "Padding")}{size("margin", "Margin (0 auto centres)")}{size("gap", "Gap")}</Group>
      <Group title="Text">
        {pick("fontFamily", "Font", [...FONT_CHOICES.map(([key, label]): [string, string] => [key, key === "display" ? `${label} (heading font)` : key === "body" ? `${label} (text font)` : label]), ["mono", "Monospace"]])}
        {size("fontSize", "Font size")}{pick("fontWeight", "Weight", ["300", "400", "500", "600", "700"])}
        {pick("textAlign", "Align text", ["left", "center", "right", "justify"])}{size("lineHeight", "Line height")}
        {full(<Colour label="Text colour" value={own.color} onChange={(v) => set("color", v)} />)}
      </Group>
      <Group title="Background">
        {full(<Colour label="Background colour" value={own.background} onChange={(v) => set("background", v)} />)}
        {full(<ImageField label="Background photo" value={own.backgroundImage} onChange={(v) => set("backgroundImage", v ?? "")} />)}
        {pick("backgroundSize", "Photo size", ["cover", "contain", "auto"])}{pick("backgroundPosition", "Photo position", ["center", "top", "bottom", "left", "right"])}
        {full(<Colour label="Overlay colour" value={own.overlayColor} onChange={(v) => set("overlayColor", v)} />)}
        {size("overlayOpacity", "Overlay strength (0 to 1)")}
      </Group>
      <Group title="Border and shadow">
        {size("borderWidth", "Border width")}{pick("borderStyle", "Border style", ["solid", "dashed", "dotted", "none"])}{size("borderRadius", "Corner radius")}{pick("shadow", "Shadow", ["none", "sm", "md", "lg"])}
        {full(<Colour label="Border colour" value={own.borderColor} onChange={(v) => set("borderColor", v)} />)}
      </Group>
      <Group title="Layout (flex and grid)">
        {pick("display", "Display", ["block", "flex", "grid"])}{pick("flexDirection", "Direction", ["row", "column", "row-reverse", "column-reverse"])}
        {pick("columns", "Grid columns", ["1", "2", "3", "4", "5", "6", "8", "12"])}{pick("flexWrap", "Wrap", ["nowrap", "wrap"])}
        {pick("justifyContent", "Justify", ["flex-start", "center", "flex-end", "space-between", "space-around", "space-evenly"])}
        {pick("alignItems", "Align items", ["stretch", "flex-start", "center", "flex-end", "baseline"])}
        {pick("alignSelf", "Align this element", ["auto", "stretch", "flex-start", "center", "flex-end"])}
      </Group>
      <Group title="Position">
        {pick("position", "Position", ["static", "relative", "absolute", "sticky"])}{size("zIndex", "Stacking order")}
        {size("top", "Top")}{size("right", "Right")}{size("bottom", "Bottom")}{size("left", "Left")}
      </Group>
      <Group title="Photo framing">{pick("objectFit", "Fit", ["cover", "contain", "fill"])}{pick("objectPosition", "Focus", ["center", "top", "bottom", "left", "right"])}</Group>
      <Group title="Visibility and animation">
        {pick("visibility", `On ${device}`, [["show", "Show"], ["hide", "Hide"]])}
        {pick("animation", "Animation", [["none", "None"], ["fade", "Fade in"], ["up", "Slide up"], ["zoom", "Zoom in"]])}
        {size("animationDelay", "Delay (seconds)")}
      </Group>
    </div>
  );
}
