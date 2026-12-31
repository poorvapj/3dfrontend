"use client";
// Dragging in the builder beyond what the canvas library does: swapping a section's photo and words,
// dropping a photo onto a photo, and re-ordering the page from the list on the right.
import { useEffect, useRef, useState } from "react";
import { useGetPuck, type PuckAction } from "@puckeditor/core";
import { ArrowDown, ArrowUp, Columns2, FileText, Film, GalleryHorizontal, GripVertical, Hash, Heading as HeadingIcon, IdCard, Image as ImageIcon, Images, Link2, List, ListCollapse, Minus, MousePointerClick, MoveVertical, Plus, Puzzle, Quote, RectangleHorizontal, Type } from "lucide-react";
import { deviceForWidth, type ElementType, type Styles } from "@nws/shared/builder";
import { send } from "@nws/shared/lib/client-api";
import type { LiveBlock } from "@nws/shared/lib/types";
import type { Movable } from "@nws/shared/content";
import type { CanvasItem } from "./data";
import { usePuckStore, useStudio } from "./fields";

const ROOT = "root:default-zone";
export const PHOTO_DRAG = "application/x-nws-photo";
const newId = () => `n${Math.random().toString(36).slice(2, 10)}`;
const inside = (el: Element, x: number, y: number) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
};
const area = (el: Element) => el.getBoundingClientRect().width * el.getBoundingClientRect().height;
const canvas = () => document.querySelector<HTMLIFrameElement>("iframe#preview-frame")?.contentDocument;

/** Puts a changed item back where it is. */
function useReplace() {
  const getPuck = useGetPuck();
  return (item: CanvasItem) => {
    const puck = getPuck();
    const at = puck.getSelectorForId(item.props.id);
    if (at) puck.dispatch({ type: "replace", destinationIndex: at.index, destinationZone: at.zone, data: item });
  };
}

/** Kinds of school section whose photo can be moved about inside its frame. */
export const PANS = (b: LiveBlock) => ["split", "quote", "stats", "hero", "cta"].includes(b.type) && !!b.image;

/** On a selected section, a handle on the photo slides the photo about inside its frame. */
export function PanDrag({ id, box }: { id: string; box: React.RefObject<HTMLDivElement | null> }) {
  const selected = usePuckStore((s) => s.selectedItem?.props.id === id);
  const getPuck = useGetPuck();
  const replace = useReplace();
  const latest = useRef(replace);
  useEffect(() => { latest.current = replace; });
  useEffect(() => {
    const section = box.current;
    if (!selected || !section) return;
    const page = section.ownerDocument, view = page.defaultView!;
    const photos = () => [...section.querySelectorAll<HTMLImageElement>(".focus-photo")];
    const handle = page.createElement("div");
    handle.dataset.pan = "";
    handle.textContent = "✥ Drag to move the photo";
    handle.style.cssText = "position:absolute;z-index:50;transform:translateX(-50%);cursor:move;user-select:none;touch-action:none;white-space:nowrap;background:#16265a;color:#fff;border:2px solid #fff;border-radius:999px;padding:8px 16px;font:700 15px system-ui;box-shadow:0 4px 14px rgb(0 0 0/.35)";
    section.appendChild(handle);
    const place = () => {
      const photo = photos()[0];
      if (!photo) return;
      // The frame, not the zoomed picture: offsets ignore the zoom.
      const frame = photo.parentElement!.getBoundingClientRect(), base = section.getBoundingClientRect();
      handle.style.left = `${frame.left - base.left + frame.width / 2}px`;
      handle.style.top = `${frame.top - base.top + 16}px`;
    };
    place();
    const timer = view.setInterval(place, 500);
    const down = (start: PointerEvent) => {
      const photo = photos()[0];
      if (start.button !== 0 || !photo || !inside(handle, start.clientX, start.clientY)) return;
      start.preventDefault();
      start.stopImmediatePropagation();
      const item = getPuck().getItemById(id) as CanvasItem | undefined;
      if (!item) return;
      const block = item.props.block as LiveBlock;
      const from = block.focus ?? { x: 50, y: 50, zoom: 100 };
      const zoom = Math.max(from.zoom, 115);
      const size = { width: photo.offsetWidth, height: photo.offsetHeight };
      const within = (v: number) => Math.round(Math.min(100, Math.max(0, v)));
      let next = { ...from, zoom }, moved = false;
      const move = (e: PointerEvent) => {
        moved = true;
        // Pulling the picture to the right brings more of its left side into view.
        next = { x: within(from.x - ((e.clientX - start.clientX) / size.width) * 100), y: within(from.y - ((e.clientY - start.clientY) / size.height) * 100), zoom };
        const cut = 1 - 100 / zoom;
        photos().forEach((p) => {
          p.style.setProperty("object-position", `${next.x}% ${next.y}%`, "important");
          Object.assign(p.style, { transformOrigin: `${next.x}% ${next.y}%`, scale: String(zoom / 100), clipPath: `inset(${next.y * cut}% ${(100 - next.x) * cut}% ${(100 - next.y) * cut}% ${next.x * cut}%)` });
        });
      };
      const up = () => {
        page.removeEventListener("pointermove", move);
        page.removeEventListener("pointerup", up);
        photos().forEach((p) => { p.style.removeProperty("object-position"); Object.assign(p.style, { transformOrigin: "", scale: "", clipPath: "" }); });
        if (moved) latest.current({ ...item, props: { ...item.props, block: { ...block, focus: next } } });
      };
      page.addEventListener("pointermove", move);
      page.addEventListener("pointerup", up);
    };
    view.addEventListener("pointerdown", down, true);
    return () => {
      view.removeEventListener("pointerdown", down, true);
      view.clearInterval(timer);
      handle.remove();
    };
  }, [selected, id, box, getPuck]);
  return null;
}

/** On a selected element, a handle that lets it be put down anywhere. Double-click it to put the element back. */
export function FreeDrag({ id }: { id: string }) {
  const selected = usePuckStore((s) => s.selectedItem?.props.id === id);
  const getPuck = useGetPuck();
  const replace = useReplace();
  const { canEdit } = useStudio();
  const latest = useRef(replace);
  useEffect(() => { latest.current = replace; });
  useEffect(() => {
    const page = canvas();
    if (!selected || !canEdit || !page) return;
    const view = page.defaultView!;
    const element = () => page.querySelector<HTMLElement>(`[data-puck-component="${id}"]`);
    const handle = page.createElement("div");
    handle.textContent = "✥ Move anywhere";
    handle.title = "Drag to place it anywhere. Double-click to put it back.";
    handle.style.cssText = "position:absolute;z-index:2147483000;cursor:move;user-select:none;touch-action:none;white-space:nowrap;background:#f97316;color:#fff;border:2px solid #fff;border-radius:999px;padding:6px 14px;font:700 14px system-ui;box-shadow:0 4px 14px rgb(0 0 0/.3)";
    page.body.appendChild(handle);
    // Under the element, so it does not cover the library's own buttons above it.
    const place = () => {
      const box = element()?.getBoundingClientRect();
      handle.style.display = box ? "" : "none";
      if (!box) return;
      handle.style.left = `${box.left + view.scrollX}px`;
      handle.style.top = `${box.bottom + view.scrollY + 6}px`;
    };
    place();
    const timer = view.setInterval(place, 300);
    const onHandle = (e: Event) => e.target === handle;
    /** Saves the new place for the screen size being edited; smaller screens keep the ordinary layout. */
    const save = (offset?: { left: number; top: number }) => {
      const item = getPuck().getItemById(id) as CanvasItem | undefined;
      if (!item) return;
      const device = deviceForWidth(page.documentElement.clientWidth);
      const style = { ...(item.props.style as Styles | undefined) };
      const own = { ...style[device] };
      if (offset) Object.assign(own, { position: own.position === "absolute" ? "absolute" : "relative", left: `${offset.left}px`, top: `${offset.top}px`, zIndex: own.zIndex || "10" });
      else { delete own.position; delete own.left; delete own.top; delete own.zIndex; }
      style[device] = own;
      if (offset && device === "desktop") for (const small of ["tablet", "mobile"] as const) if (!style[small]?.position) style[small] = { ...style[small], position: "static" };
      latest.current({ ...item, props: { ...item.props, style } });
    };
    const down = (start: PointerEvent) => {
      const target = element();
      if (!onHandle(start) || start.button !== 0 || !target) return;
      start.preventDefault();
      start.stopImmediatePropagation();
      const now = view.getComputedStyle(target);
      const from = { left: now.position === "static" ? 0 : parseFloat(now.left) || 0, top: now.position === "static" ? 0 : parseFloat(now.top) || 0 };
      const within = (v: number) => Math.round(Math.min(9999, Math.max(-9999, v)));
      let next: { left: number; top: number } | undefined;
      const move = (e: PointerEvent) => {
        next = { left: within(from.left + e.clientX - start.clientX), top: within(from.top + e.clientY - start.clientY) };
        for (const [name, value] of [["position", now.position === "absolute" ? "absolute" : "relative"], ["left", `${next.left}px`], ["top", `${next.top}px`], ["z-index", "10"]]) target.style.setProperty(name, value, "important");
        place();
      };
      const up = () => {
        page.removeEventListener("pointermove", move);
        page.removeEventListener("pointerup", up);
        ["position", "left", "top", "z-index"].forEach((name) => target.style.removeProperty(name));
        if (next) save(next);
      };
      page.addEventListener("pointermove", move);
      page.addEventListener("pointerup", up);
    };
    // A click on the handle must not reach the canvas, which would drop the selection.
    const click = (e: Event) => { if (onHandle(e)) { e.preventDefault(); e.stopImmediatePropagation(); } };
    const reset = (e: Event) => { if (onHandle(e)) { click(e); save(); } };
    view.addEventListener("pointerdown", down, true);
    view.addEventListener("click", click, true);
    view.addEventListener("dblclick", reset, true);
    return () => {
      view.removeEventListener("pointerdown", down, true);
      view.removeEventListener("click", click, true);
      view.removeEventListener("dblclick", reset, true);
      view.clearInterval(timer);
      handle.remove();
    };
  }, [selected, canEdit, id, getPuck]);
  return null;
}

type Spot = { x: number; y: number };

/** Lets the lettering inside a box (marked `data-move`) be dragged anywhere; double-click puts it back. */
export function dragText(box: HTMLElement, read: (part: Movable) => Spot | undefined, save: (part: Movable, at?: Spot) => void) {
  const page = box.ownerDocument, view = page.defaultView!;
  const parts = () => [...box.querySelectorAll<HTMLElement>("[data-move]")];
  const under = (e: MouseEvent) => (e.target as Element).closest("button, [data-resize], [data-pan]") ? undefined
    : parts().filter((p) => inside(p, e.clientX, e.clientY)).sort((a, b) => area(a) - area(b))[0];
  const outline = (on: boolean) => parts().forEach((p) => { p.style.outline = on ? "2px dashed #f97316" : ""; p.style.outlineOffset = on ? "4px" : ""; });
  const hover = (e: PointerEvent) => { outline(true); box.style.cursor = under(e) ? "move" : ""; };
  const leave = () => outline(false);
  const down = (start: PointerEvent) => {
    const target = under(start);
    if (start.button !== 0 || !target) return;
    start.preventDefault();
    start.stopPropagation();
    const part = target.dataset.move as Movable;
    const from = read(part) ?? { x: 0, y: 0 };
    const together = parts().filter((p) => p.dataset.move === part);
    const within = (v: number) => Math.round(Math.min(2000, Math.max(-2000, v)));
    let next: Spot | undefined;
    const move = (e: PointerEvent) => {
      const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
      if (!next && Math.abs(dx) + Math.abs(dy) < 4) return; // a click is not a drag
      next = { x: within(from.x + dx), y: within(from.y + dy) };
      together.forEach((p) => Object.assign(p.style, { translate: `${next!.x}px ${next!.y}px`, position: "relative", zIndex: "40" }));
    };
    const up = () => {
      page.removeEventListener("pointermove", move);
      page.removeEventListener("pointerup", up);
      together.forEach((p) => Object.assign(p.style, { translate: "", position: "", zIndex: "" }));
      if (next) save(part, next);
    };
    page.addEventListener("pointermove", move);
    page.addEventListener("pointerup", up);
  };
  const reset = (e: MouseEvent) => { const target = under(e); if (target) save(target.dataset.move as Movable); };
  view.addEventListener("pointerdown", down, true);
  view.addEventListener("dblclick", reset, true);
  box.addEventListener("pointermove", hover);
  box.addEventListener("pointerleave", leave);
  return () => {
    view.removeEventListener("pointerdown", down, true);
    view.removeEventListener("dblclick", reset, true);
    box.removeEventListener("pointermove", hover);
    box.removeEventListener("pointerleave", leave);
    box.style.cursor = "";
    outline(false);
  };
}

/** The list of places with one piece put somewhere, or back. */
export function placed<T extends Partial<Record<Movable, Spot>>>(moved: T | undefined, part: Movable, at?: Spot): T | undefined {
  const next = { ...moved } as Partial<Record<Movable, Spot>>;
  if (at) next[part] = at; else delete next[part];
  return Object.keys(next).length ? (next as T) : undefined;
}

/** On a selected section, its heading and text can be dragged anywhere. */
export function TextDrag({ id, box }: { id: string; box: React.RefObject<HTMLDivElement | null> }) {
  const selected = usePuckStore((s) => s.selectedItem?.props.id === id);
  const getPuck = useGetPuck();
  const replace = useReplace();
  const { canEdit } = useStudio();
  const latest = useRef(replace);
  useEffect(() => { latest.current = replace; });
  useEffect(() => {
    if (!selected || !canEdit || !box.current) return;
    const item = () => getPuck().getItemById(id) as CanvasItem | undefined;
    return dragText(box.current, (part) => (item()?.props.block as LiveBlock | undefined)?.moved?.[part], (part, at) => {
      const now = item();
      if (!now) return;
      const block = now.props.block as LiveBlock;
      latest.current({ ...now, props: { ...now.props, block: { ...block, moved: placed(block.moved, part, at) } } });
    });
  }, [selected, canEdit, id, box, getPuck]);
  return null;
}

/** Kinds of school section whose photo and words sit side by side. */
export const SWAPS = (b: LiveBlock) => b.type === "split" || b.type === "video" || (b.type === "quote" && !!b.image);

/** On a selected section, the photo or the words can be dragged across to the other side. */
export function SwapDrag({ id, box }: { id: string; box: React.RefObject<HTMLDivElement | null> }) {
  const selected = usePuckStore((s) => s.selectedItem?.props.id === id);
  const getPuck = useGetPuck();
  const replace = useReplace();
  const latest = useRef(replace);
  useEffect(() => { latest.current = replace; });
  useEffect(() => {
    const section = box.current;
    if (!selected || !section) return;
    const page = section.ownerDocument, view = page.defaultView!;
    const parts = () => [...section.querySelectorAll<HTMLElement>("[data-part]")];
    parts().forEach((p) => { p.style.outline = "2px dashed #f06135"; p.style.outlineOffset = "6px"; });
    const hover = (e: PointerEvent) => { page.body.style.cursor = parts().some((p) => inside(p, e.clientX, e.clientY)) ? "grab" : ""; };
    const down = (start: PointerEvent) => {
      const pan = section.querySelector("[data-pan]");
      if (start.button !== 0 || (start.target as Element).closest("button, a, [data-resize]") || (pan && inside(pan, start.clientX, start.clientY))) return;
      if ([...section.querySelectorAll("[data-move]")].some((p) => inside(p, start.clientX, start.clientY))) return; // lettering moves on its own
      const part = parts().find((p) => inside(p, start.clientX, start.clientY));
      const other = parts().find((p) => p !== part);
      if (!part || !other) return;
      start.preventDefault();
      start.stopPropagation();
      // Which side the other part is on decides which way counts as "across".
      const towards = other.getBoundingClientRect().left > part.getBoundingClientRect().left ? 1 : -1;
      const need = Math.min(120, part.getBoundingClientRect().width / 3);
      let moved = 0;
      const move = (e: PointerEvent) => {
        moved = e.clientX - start.clientX;
        page.body.style.cursor = "grabbing";
        Object.assign(part.style, { transform: `translate(${moved}px, ${e.clientY - start.clientY}px)`, opacity: "0.75", position: "relative", zIndex: "40" });
        other.style.background = moved * towards > need ? "rgb(240 97 53 / 0.15)" : "";
      };
      const up = () => {
        page.removeEventListener("pointermove", move);
        page.removeEventListener("pointerup", up);
        Object.assign(part.style, { transform: "", opacity: "", position: "", zIndex: "" });
        other.style.background = page.body.style.cursor = "";
        const item = getPuck().getItemById(id) as CanvasItem | undefined;
        if (!item || moved * towards <= need) return;
        const block = item.props.block as LiveBlock;
        latest.current({ ...item, props: { ...item.props, block: { ...block, flip: !block.flip } } });
      };
      page.addEventListener("pointermove", move);
      page.addEventListener("pointerup", up);
    };
    view.addEventListener("pointerdown", down, true);
    page.addEventListener("pointermove", hover);
    return () => {
      view.removeEventListener("pointerdown", down, true);
      page.removeEventListener("pointermove", hover);
      page.body.style.cursor = "";
      parts().forEach((p) => { p.style.outline = p.style.outlineOffset = ""; });
    };
  }, [selected, id, box, getPuck]);
  return null;
}

/** The address a picture on the canvas was given, also when Next has resized it. */
const address = (img: HTMLImageElement) => {
  const raw = img.getAttribute("src") ?? "";
  return raw.startsWith("/_next/image") ? (new URL(raw, location.origin).searchParams.get("url") ?? raw) : raw;
};

/** A photo dragged from the Media panel, or from the computer, onto a photo on the page replaces it. */
export function PhotoDrop() {
  const getPuck = useGetPuck();
  const replace = useReplace();
  const { canEdit, notify } = useStudio();
  const latest = useRef({ replace, notify });
  useEffect(() => { latest.current = { replace, notify }; });

  useEffect(() => {
    if (!canEdit) return;
    let lit: HTMLImageElement | undefined;
    const light = (img?: HTMLImageElement) => {
      if (lit) lit.style.outline = "";
      lit = img;
      if (img) { img.style.outline = "5px solid #f06135"; img.style.outlineOffset = "-5px"; }
    };
    const under = (e: DragEvent) => [...(e.currentTarget as Document).querySelectorAll("img")].filter((i) => inside(i, e.clientX, e.clientY)).sort((a, b) => area(a) - area(b))[0];
    const ours = (e: DragEvent) => e.dataTransfer?.types.includes(PHOTO_DRAG) || e.dataTransfer?.types.includes("Files");

    const over = (e: DragEvent) => {
      if (!ours(e)) return;
      e.preventDefault(); // without this the browser would refuse the drop, or open the file
      light(under(e));
    };

    const put = (img: HTMLImageElement, url: string, alt: string) => {
      const wrapper = img.closest<HTMLElement>("[data-puck-component]") ?? [...img.ownerDocument.querySelectorAll<HTMLElement>("[data-puck-component]")].filter((c) => c.contains(img))[0];
      const item = wrapper && (getPuck().getItemById(wrapper.dataset.puckComponent!) as CanvasItem | undefined);
      if (!item) return false;
      const was = address(img);
      const items = (list: { image: string }[]) => list.findIndex((i) => i.image === was);
      let props: CanvasItem["props"] | undefined;
      if (item.type === "School") {
        const block = item.props.block as LiveBlock;
        const at = items(block.items);
        if (block.image === was || (!block.image && at < 0)) props = { ...item.props, block: { ...block, image: url, imageAlt: alt } };
        else if (at >= 0) props = { ...item.props, block: { ...block, items: block.items.map((i, n) => (n === at ? { ...i, image: url } : i)) } };
      } else {
        const list = item.props.items as { image: string }[] | undefined;
        if (list && items(list) >= 0) props = { ...item.props, items: list.map((i, n) => (n === items(list) ? { ...i, image: url } : i)) };
        else if ("image" in item.props || item.type === "Image") props = { ...item.props, image: url, alt };
      }
      if (props) latest.current.replace({ ...item, props });
      return !!props;
    };

    const drop = async (e: DragEvent) => {
      if (!ours(e)) return;
      e.preventDefault();
      const img = under(e);
      const data = e.dataTransfer!.getData(PHOTO_DRAG);
      const file = e.dataTransfer!.files[0];
      light();
      const { notify } = latest.current;
      if (!img) return notify("Drop the photo on top of a photo on the page.");
      try {
        let photo: { url: string; alt: string };
        if (data) photo = JSON.parse(data);
        else {
          if (!file?.type.startsWith("image/")) return notify("Only photos can be dropped here.");
          notify("Uploading the photo…");
          const alt = file.name.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").trim() || "School photo";
          const body = new FormData();
          body.set("file", file);
          body.set("alt", alt);
          photo = { url: (await send<{ url: string }>("POST", "/admin/media", body)).url, alt };
        }
        notify(put(img, photo.url, photo.alt) ? "Photo changed." : "This photo cannot be changed here.");
      } catch (error) {
        latest.current.notify((error as Error).message);
      }
    };

    // The canvas is a frame of its own and can be reloaded, so it is looked for again now and then.
    let page: Document | null | undefined;
    const detach = () => { page?.removeEventListener("dragover", over); page?.removeEventListener("drop", drop); light(); };
    const attach = () => {
      const next = canvas();
      if (!next || next === page) return;
      detach();
      page = next;
      page.addEventListener("dragover", over);
      page.addEventListener("drop", drop);
    };
    attach();
    const timer = window.setInterval(attach, 1000);
    return () => { window.clearInterval(timer); detach(); };
  }, [canEdit, getPuck]);
  return null;
}

/** Closes whatever is selected, which brings the list of the page's parts back. */
export function BackToList() {
  const selected = usePuckStore((s) => !!s.selectedItem);
  const getPuck = useGetPuck();
  if (!selected) return null;
  return <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={() => getPuck().dispatch({ type: "setUi", ui: { itemSelector: null } })}><List size={14} />Page list</button>;
}

/** What "Add below" offers. Each arrives inside a section of its own, ready to be filled in. */
const NEW: [ElementType, string, Record<string, unknown>][] = [
  ["Heading", "Heading", { text: "Heading", level: "h2" }],
  ["Text", "Text", { text: "Write your text here." }],
  ["Image", "Photo", { image: "", alt: "" }],
  ["Button", "Button", { text: "Button", href: "", sub: "" }],
  ["Video", "Video", { href: "", title: "", image: "" }],
  ["Section", "Empty section", {}],
];

/** The page from top to bottom. Drag a row, or use the arrows, to move that part of the page. */
export function PageList({ describe }: { describe: (item: CanvasItem) => { name: string; kind: string } }) {
  const content = usePuckStore((s) => s.appState.data.content) as unknown as CanvasItem[];
  const getPuck = useGetPuck();
  const { canEdit } = useStudio();
  const [dragged, setDragged] = useState<number>();
  const [target, setTarget] = useState<number>();
  const [adding, setAdding] = useState<number>();

  const show = (id: string) => window.setTimeout(() => canvas()?.querySelector(`[data-puck-component="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  const select = (index: number, zone: string, id: string) => {
    getPuck().dispatch({ type: "setUi", ui: { itemSelector: { index, zone } } });
    show(id);
  };
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= content.length) return;
    getPuck().dispatch({ type: "reorder", sourceIndex: from, destinationIndex: to, destinationZone: ROOT });
    show(content[from].props.id);
  };
  const add = (at: number, type: ElementType, props: Record<string, unknown>) => {
    const { dispatch, appState } = getPuck();
    const element = { type, props: { id: newId(), ...props } };
    const section = type === "Section" ? { type, props: { id: element.props.id, content: [] } } : { type: "Section", props: { id: newId(), content: [element] } };
    const next = [...appState.data.content];
    next.splice(at, 0, section as (typeof next)[number]);
    dispatch({ type: "setData", data: { content: next } });
    setAdding(undefined);
    // Open what was just added, so its boxes are ready to type in.
    window.setTimeout(() => select(type === "Section" ? at : 0, type === "Section" ? ROOT : `${section.props.id}:content`, element.props.id), 150);
  };

  const small = "grid size-7 cursor-pointer place-items-center rounded-md text-muted hover:bg-paper hover:text-ink disabled:cursor-default disabled:opacity-30";
  return (
    <ol className="space-y-1.5">
      {content.map((item, i) => {
        const { name, kind } = describe(item);
        return (
          <li key={item.props.id} draggable={canEdit}
            onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); setDragged(i); }}
            onDragOver={(e) => { if (dragged === undefined) return; e.preventDefault(); setTarget(i); }}
            onDrop={(e) => { e.preventDefault(); if (dragged !== undefined) move(dragged, i); }}
            onDragEnd={() => { setDragged(undefined); setTarget(undefined); }}>
            <div className={`rounded-lg border bg-white ${target === i && dragged !== i ? "border-brand ring-2 ring-brand/40" : "border-line"} ${dragged === i ? "opacity-50" : ""}`}>
              <div className="flex items-center gap-1 pr-1">
                {canEdit && <span aria-hidden title="Drag to move" className="cursor-grab py-3 pl-1.5 text-muted"><GripVertical size={15} /></span>}
                <button type="button" data-part-name onClick={() => select(i, ROOT, item.props.id)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-2 pl-1 text-left">
                  <span className="min-w-0"><span className="line-clamp-2 break-words font-semibold">{name}</span><span className="block text-xs text-muted">{i + 1} · {kind}</span></span>
                </button>
                {canEdit && (
                  <>
                    <button type="button" className={small} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move ${name} up`} title="Move up"><ArrowUp size={14} /></button>
                    <button type="button" className={small} disabled={i === content.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move ${name} down`} title="Move down"><ArrowDown size={14} /></button>
                    <button type="button" className={small} aria-expanded={adding === i} onClick={() => setAdding(adding === i ? undefined : i)} aria-label={`Add below ${name}`} title="Add below"><Plus size={15} /></button>
                  </>
                )}
              </div>
              {adding === i && (
                <div className="flex flex-wrap gap-1.5 border-t border-line p-2">
                  <span className="w-full text-xs text-muted">Add below this:</span>
                  {NEW.map(([type, label, props]) => <button key={type} type="button" className="chip cursor-pointer" onClick={() => add(i + 1, type, props)}>{label}</button>)}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** An entry in the Elements list: clicking it adds it, for anyone who would rather not drag. */
/** Plain names and one line each, so the list can be read without knowing web words. */
const PLAIN: Record<string, [typeof List, string, string]> = {
  Heading: [HeadingIcon, "Heading", "A big title"],
  Text: [Type, "Text", "Lines or a paragraph"],
  Image: [ImageIcon, "Photo", "One picture"],
  Button: [MousePointerClick, "Button", "Opens a page when clicked"],
  Video: [Film, "Video", "A YouTube video"],
  Card: [IdCard, "Card", "Photo, title and a few words"],
  Section: [RectangleHorizontal, "New section", "An empty strip of the page"],
  Container: [Columns2, "Columns", "Put things side by side"],
  Divider: [Minus, "Line", "A thin separating line"],
  Spacer: [MoveVertical, "Space", "An empty gap"],
  Slider: [GalleryHorizontal, "Photo slider", "Photos that slide"],
  Gallery: [Images, "Photo gallery", "Many photos in a grid"],
  Testimonial: [Quote, "Quote", "Someone’s words"],
  Counter: [Hash, "Number", "Like “1200 students”"],
  Accordion: [ListCollapse, "Questions", "Questions that open on click"],
  Form: [FileText, "Form", "Contact or enquiry form"],
  Nav: [Link2, "Links", "A row of links"],
  Component: [Puzzle, "Saved block", "Something your team saved"],
};

export function ClickToAdd({ name, children }: { name: string; children: React.ReactNode }) {
  const getPuck = useGetPuck();
  const { canEdit } = useStudio();
  const add = () => {
    const { appState, selectedItem, getSelectorForId, dispatch } = getPuck();
    const at = selectedItem && getSelectorForId(selectedItem.props.id);
    // Into the section or box that is selected; otherwise just after what is selected, or at the end.
    const inside = name !== "Section" && selectedItem && ["Section", "Container"].includes(selectedItem.type);
    const zone = inside ? `${selectedItem.props.id}:content` : (at?.zone ?? ROOT);
    const index = inside ? ((selectedItem.props.content as unknown[] | undefined)?.length ?? 0) : at ? at.index + 1 : appState.data.content.length;
    const id = newId();
    dispatch({ type: "insert", componentType: name, destinationIndex: index, destinationZone: zone, id });
    window.setTimeout(() => {
      const now = getPuck().getSelectorForId(id);
      if (now) getPuck().dispatch({ type: "setUi", ui: { itemSelector: now } });
      canvas()?.querySelector(`[data-puck-component="${id}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 200);
  };
  const plain = PLAIN[name];
  if (!plain) return <>{children}</>;
  const [Icon, title, hint] = plain;
  return (
    <div title="Click to add, or drag it onto the page" onClick={canEdit ? add : undefined} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-white p-2 hover:border-brand hover:bg-brand-soft">
      <span className="grid size-9 shrink-0 place-items-center rounded-md bg-brand-soft text-brand-dark"><Icon size={18} /></span>
      <span className="min-w-0"><span className="block text-sm font-bold text-ink">{title}</span><span className="block text-xs text-muted">{hint}</span></span>
    </div>
  );
}

// The builder reports a drop outside its own React tree, so the way back in is kept here.
let puckNow: ReturnType<typeof useGetPuck> | null = null;
export function PuckBridge() {
  const getPuck = useGetPuck();
  useEffect(() => { puckNow = getPuck; }, [getPuck]);
  return null;
}

/** An element dropped straight onto the page is given a section, so it does not sit against the edge. */
export function wrapDrop(action: PuckAction) {
  if (action.type !== "insert" || action.destinationZone !== ROOT || action.componentType === "Section") return;
  window.setTimeout(() => {
    if (!puckNow) return;
    const { appState, dispatch } = puckNow();
    const item = appState.data.content[action.destinationIndex];
    if (!item || item.type !== action.componentType) return;
    const content = appState.data.content.map((x, n) => (n === action.destinationIndex ? { type: "Section", props: { id: newId(), content: [item] } } : x));
    dispatch({ type: "setData", data: { content } });
  });
}
