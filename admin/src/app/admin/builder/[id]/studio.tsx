"use client";
// The builder screen: canvas, panels, autosave, clipboard, preview and publish.
import { confirmed } from "@nws/shared/components/form";
import "@puckeditor/core/no-external.css"; // the default stylesheet pulls a font from a CDN, which the site does not allow
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Josefin_Sans, Poppins } from "next/font/google";
import { Puck, blocksPlugin, outlinePlugin, useGetPuck, type Data, type Plugin } from "@puckeditor/core";
import { LayoutTemplate, Images, Palette, Copy, ClipboardPaste, CopyPlus, Trash2, Save, Eye, Upload } from "lucide-react";
import { cloneNode, type Design, type LibraryItem } from "@nws/shared/builder";
import { send } from "@nws/shared/lib/client-api";
import { fmtDateTime } from "@nws/shared/lib/format";
import type { BuilderView, LiveBlock, SiteSettings } from "@nws/shared/lib/types";
import type { Photo } from "@/lib/photos";
import { EXTRA_FONTS } from "@/lib/fonts";
import { makeConfig } from "./config";
import { toCanvas, toContent, toNode, type CanvasItem } from "./data";
import type { Top } from "./top";
import { BackToList, PhotoDrop, ClickToAdd, PuckBridge, wrapDrop } from "./drag";
import { StudioContext, usePuckStore, useStudio } from "./fields";
import { DesignPanel, MediaPanel, TemplatesPanel, validNode } from "./panels";

const headingFont = Josefin_Sans({ subsets: ["latin"], display: "swap" });
const bodyFont = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], display: "swap" });
const FONTS = { "--font-display": headingFont.style.fontFamily, "--font-sans": bodyFont.style.fontFamily, fontFamily: bodyFont.style.fontFamily,
  ...Object.fromEntries(Object.entries(EXTRA_FONTS).map(([key, f]) => [`--f-${key}`, f.style.fontFamily])) } as React.CSSProperties;

const CLIP = "nws-builder-clip";
const ROOT = "root:default-zone";
const newId = () => `n${Math.random().toString(36).slice(2, 10)}`;
const VIEWPORTS = [
  { width: 1280, height: "auto" as const, label: "Desktop", icon: "Monitor" as const },
  { width: 820, height: "auto" as const, label: "Tablet", icon: "Tablet" as const },
  { width: 390, height: "auto" as const, label: "Mobile", icon: "Smartphone" as const },
];

/** Copy, paste, duplicate and delete for the selected element, by button or keyboard. */
function Clipboard({ canEdit, notify }: { canEdit: boolean; notify: (text: string) => void }) {
  const getPuck = useGetPuck();
  const selected = usePuckStore((s) => s.selectedItem);

  const copy = useCallback(() => {
    const item = getPuck().selectedItem;
    if (!item) return false;
    localStorage.setItem(CLIP, JSON.stringify(item));
    notify("Copied.");
    return true;
  }, [getPuck, notify]);

  const paste = useCallback(() => {
    let item: CanvasItem;
    try { item = JSON.parse(localStorage.getItem(CLIP) ?? "null"); } catch { return; }
    if (!item?.type) return;
    let data: CanvasItem;
    if (item.type === "School") data = { type: "School", props: { id: newId(), block: item.props.block } };
    else {
      const checked = validNode(toNode(item));
      if (!checked.success) return notify("That cannot be pasted here.");
      const copy = cloneNode(checked.data);
      data = toCanvas({ summary: "", blocks: [{ type: "canvas", tree: [copy] } as unknown as LiveBlock] })[0];
    }
    const puck = getPuck();
    const at = puck.selectedItem && puck.getSelectorForId(puck.selectedItem.props.id);
    // School sections only sit directly on the page.
    const zone = at && !(data.type === "School" && at.zone !== ROOT) ? at.zone : ROOT;
    const index = at && zone === at.zone ? at.index + 1 : puck.appState.data.content.length;
    puck.dispatch({ type: "insert", componentType: data.type, destinationIndex: index, destinationZone: zone, id: data.props.id });
    puck.dispatch({ type: "replace", destinationIndex: index, destinationZone: zone, data });
  }, [getPuck, notify]);

  const act = (type: "duplicate" | "remove") => {
    const puck = getPuck();
    const at = puck.selectedItem && puck.getSelectorForId(puck.selectedItem.props.id);
    if (!at) return;
    if (type === "duplicate") puck.dispatch({ type, sourceIndex: at.index, sourceZone: at.zone });
    else puck.dispatch({ type, index: at.index, zone: at.zone });
  };

  useEffect(() => {
    if (!canEdit) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (!(e.ctrlKey || e.metaKey) || target.closest?.("input, textarea, select, [contenteditable=true]") || String(target.ownerDocument.getSelection())) return;
      if (e.key.toLowerCase() === "c" && copy()) e.preventDefault();
      if (e.key.toLowerCase() === "v" && localStorage.getItem(CLIP)) { e.preventDefault(); paste(); }
    };
    // The canvas is a frame of its own, so it is listened to as well.
    const frame = () => document.querySelector<HTMLIFrameElement>("iframe#preview-frame")?.contentDocument;
    window.addEventListener("keydown", onKey);
    let inner: Document | null | undefined;
    const attach = window.setInterval(() => {
      const next = frame();
      if (next && next !== inner) { inner?.removeEventListener("keydown", onKey); inner = next; inner.addEventListener("keydown", onKey); }
    }, 1000);
    return () => { window.removeEventListener("keydown", onKey); inner?.removeEventListener("keydown", onKey); window.clearInterval(attach); };
  }, [canEdit, copy, paste]);

  const icon = "cursor-pointer rounded border border-line bg-white p-1.5 disabled:cursor-default disabled:opacity-40";
  return (
    <span className="flex gap-1">
      <button type="button" className={icon} title="Copy (Ctrl+C)" aria-label="Copy" disabled={!selected} onClick={copy}><Copy size={15} /></button>
      <button type="button" className={icon} title="Paste (Ctrl+V)" aria-label="Paste" disabled={!canEdit} onClick={paste}><ClipboardPaste size={15} /></button>
      <button type="button" className={icon} title="Duplicate" aria-label="Duplicate" disabled={!canEdit || !selected} onClick={() => act("duplicate")}><CopyPlus size={15} /></button>
      <button type="button" className={icon} title="Delete" aria-label="Delete" disabled={!canEdit || !selected} onClick={() => act("remove")}><Trash2 size={15} /></button>
    </span>
  );
}

/** The top bar. */
function Actions() {
  const { note, notify, save, preview, publish, dirty, history, canEdit: writable, canPublish, revisions, page } = useStudio();
  const restore = async (id: string) => {
    if (!(await confirmed("Replace the draft with this version? The website does not change until you publish."))) return;
    try {
      await send("POST", `/admin/pages/revisions/${id}/restore`);
      window.location.reload();
    } catch (e) {
      notify((e as Error).message);
    }
  };
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <span role="status" title={note.text} data-status className={`max-w-48 truncate text-right text-xs ${note.bad ? "font-semibold text-red-800" : "text-muted"}`}>{note.text}</span>
      <BackToList />
      <Clipboard canEdit={writable} notify={notify} />
      <PhotoDrop />
      <button type="button" className="btn-outline px-3 py-1.5 text-xs" disabled={!writable} onClick={save}><Save size={14} />Save</button>
      <button type="button" className="btn-outline px-3 py-1.5 text-xs" onClick={preview}><Eye size={14} />Preview</button>
      <button type="button" className="btn-primary px-3 py-1.5 text-xs" disabled={!writable} onClick={publish}><Upload size={14} />{canPublish ? "Publish" : "Send for approval"}</button>
      <details className="relative" onToggle={(e) => e.currentTarget.open && history()}>
        <summary className="btn-outline cursor-pointer list-none px-3 py-1.5 text-xs">History</summary>
        <ul className="absolute right-0 top-full z-50 mt-1 max-h-80 w-80 max-sm:fixed max-sm:inset-x-3 max-sm:top-32 max-sm:w-auto overflow-y-auto rounded border border-line bg-white p-2 text-xs shadow-xl">
          {revisions.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 border-b border-line py-1.5">
              <span>{fmtDateTime(r.createdAt)}<br /><span className="text-muted">{r.note} · {r.createdBy}</span></span>
              {writable && <button type="button" className="btn-outline px-2 py-1" onClick={() => restore(r.id)}>Restore</button>}
            </li>
          ))}
        </ul>
      </details>
      <Link href="/admin/pages" aria-label={`Close the builder for ${page.title}`} className="btn-outline px-3 py-1.5 text-xs" onClick={(e) => writable && dirty() && !window.confirm("Some changes are not saved yet. Leave anyway?") && e.preventDefault()}>Close</Link>
    </div>
  );
}

const PLUGINS: Plugin[] = [
  { ...blocksPlugin(), label: "Add" },
  { name: "templates", label: "Ready-made", icon: <LayoutTemplate />, render: () => <TemplatesPanel /> },
  { ...outlinePlugin(), label: "Layers" },
  { name: "media", label: "Photos", icon: <Images />, render: () => <MediaPanel /> },
  { name: "design", label: "Style", icon: <Palette />, render: () => <DesignPanel /> },
];
const OVERRIDES = {
  headerActions: () => <><Actions /><PuckBridge /></>,
  drawerItem: ({ name, children }: { name: string; children: React.ReactNode }) => <ClickToAdd name={name}>{children}</ClickToAdd>,
};

type Props = { view: BuilderView; photos: Photo[]; settings: SiteSettings; canEdit: boolean; canPublish: boolean };

export function BuilderStudio({ view, photos, settings, canEdit, canPublish }: Props) {
  const { page } = view;
  const [library, setLibrary] = useState<LibraryItem[]>(view.library);
  const [design, setDesign] = useState<Design>(view.design);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>({ text: view.review === "IN_REVIEW" ? "Waiting for review. Saving a change withdraws it." : "All changes saved." });
  const writable = canEdit;
  const config = useMemo(() => makeConfig(settings, design, FONTS, page.title), [settings, design, page.title]);
  const [initial] = useState(() => ({ root: { props: { summary: view.preview.summary, look: view.preview.look, color: view.preview.color, moved: view.preview.moved } }, content: toCanvas(view.preview), zones: {} }) as unknown as Data);

  const latest = useRef(initial);
  const version = useRef(page.version);
  const saved = useRef(JSON.stringify(toContent(toCanvas(view.preview), view.preview.summary, view.preview.look, view.preview.color, view.preview.moved)));
  const queue = useRef(Promise.resolve());
  const timer = useRef<number>(undefined);
  const blocked = useRef(false);
  const content = () => {
    const top = latest.current.root.props as Partial<Top>;
    return toContent(latest.current.content as unknown as CanvasItem[], top.summary ?? "", top.look, top.color, top.moved);
  };
  const dirty = () => JSON.stringify(content()) !== saved.current;

  // Saves run one after another, so each one knows the version the last one made.
  const save = useCallback((autosave: boolean) => (queue.current = queue.current.then(async () => {
    const body = content();
    const text = JSON.stringify(body);
    if (!writable || blocked.current || (autosave && text === saved.current)) return;
    setNote({ text: "Saving…" });
    try {
      const done = await send<{ version: string }>("POST", `/admin/builder/pages/${page.id}`, { content: body, version: version.current, autosave });
      version.current = done.version;
      saved.current = text;
      setNote({ text: `Saved at ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}. Not published yet.` });
    } catch (e) {
      const message = (e as Error).message;
      blocked.current = message.startsWith("This page was changed somewhere else");
      setNote({ text: `Not saved: ${message}`, bad: true });
    }
  })), [page.id, writable]);

  const onChange = (data: Data) => {
    latest.current = data;
    window.clearTimeout(timer.current);
    if (!writable || !dirty()) return;
    setNote({ text: "Unsaved changes…" });
    timer.current = window.setTimeout(() => save(true), 2500);
  };

  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => { if (writable && dirty()) e.preventDefault(); };
    window.addEventListener("beforeunload", leave);
    return () => { window.removeEventListener("beforeunload", leave); window.clearTimeout(timer.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [writable]);

  const preview = async () => {
    const tab = window.open("about:blank", "_blank");
    await save(false);
    if (tab) tab.location.href = `/preview/${page.id}`;
  };
  const publish = async () => {
    const question = canPublish ? `Publish “${page.title}” now? Visitors will see it at once.` : `Send “${page.title}” for approval?`;
    if (!(await confirmed(question))) return;
    window.clearTimeout(timer.current);
    await save(false);
    if (blocked.current || dirty()) return;
    try {
      const done = await send<{ version: string; message: string }>("POST", `/admin/builder/pages/${page.id}/publish`, { content: content(), version: version.current });
      version.current = done.version;
      setNote({ text: done.message });
    } catch (e) {
      setNote({ text: `Not published: ${(e as Error).message}. The website is unchanged.`, bad: true });
    }
  };

  // The builder library leaves a few of its own parts without names or keyboard access.
  useEffect(() => {
    const set = (el: Element, name: string, value: string) => { if (!el.hasAttribute(name)) el.setAttribute(name, value); };
    let inner: MutationObserver | undefined;
    let watched: Document | undefined;
    const label = () => {
      document.querySelectorAll('select[class*="ViewportControls-zoomSelect"]').forEach((el) => set(el, "aria-label", "Preview zoom"));
      document.querySelectorAll('[class*="_Loader_"][aria-label]').forEach((el) => set(el, "role", "status"));
      document.querySelectorAll('[class*="_Nav-list_"]').forEach((el) => set(el, "tabindex", "0"));
      const frame = document.querySelector<HTMLIFrameElement>("#preview-frame");
      if (!frame) return;
      set(frame, "title", "Page preview");
      const doc = frame.contentDocument;
      if (!doc?.body) return;
      const parts = () => doc.querySelectorAll('[data-puck-component][role="button"]').forEach((el, i) => set(el, "aria-label", `Page part ${i + 1}`));
      parts();
      if (doc === watched) return;
      watched = doc;
      inner?.disconnect();
      inner = new MutationObserver(parts);
      inner.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["role"] });
    };
    label();
    const watcher = new MutationObserver(label);
    watcher.observe(document.body, { childList: true, subtree: true });
    // The preview window fills itself after it appears, which this page cannot see happening.
    const loaded = window.setInterval(label, 1000);
    return () => { watcher.disconnect(); inner?.disconnect(); window.clearInterval(loaded); };
  }, []);

  const router = useRouter();
  const studio = {
    photos, library, setLibrary, design, setDesign, canEdit: writable, canPublish, page, revisions: view.revisions,
    note, notify: (text: string) => setNote({ text }), save: () => { save(false); }, preview, publish, dirty, history: () => router.refresh(),
  };

  return (
    <StudioContext.Provider value={studio}>
      <div className="fixed inset-0 z-50 flex flex-col bg-white" data-builder>
        <Puck config={config} data={initial} onChange={onChange} onAction={wrapDrop} plugins={PLUGINS} overrides={OVERRIDES} viewports={VIEWPORTS} height="100%"
          permissions={writable ? undefined : { drag: false, insert: false, delete: false, duplicate: false, edit: false }}
          ui={{ viewports: { current: { width: 1280, height: "auto" }, controlsVisible: true, options: VIEWPORTS } }}
          headerTitle={page.title} headerPath={`/${page.slug === "home" ? "" : page.slug}`} />
      </div>
    </StudioContext.Provider>
  );
}
