"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, FileText, Info, LayoutGrid, List, UploadCloud, X } from "lucide-react";
import { fmtDateTime } from "@nws/shared/lib/format";
import { Table } from "@/components/ui";
import { bytes } from "@/lib/names";
import { ApiButton } from "@nws/shared/components/form";
import { send } from "@nws/shared/lib/client-api";

export type Asset = { id?: string; url: string; alt: string; fileName: string; mimeType: string; size?: number; width?: number | null; height?: number | null; uploadedBy?: string; createdAt?: string };
type Pick = { file: File; alt: string; preview: string; error?: string };

const LIMIT = 5 * 1024 * 1024;
const PAGE = 40;
const nameOf = (file: string) => file.replace(/\.\w+$/, "").replace(/[-_]+/g, " ").trim();

// A data address, because the site's content security policy does not allow blob: images.
const asDataUrl = (file: File) => new Promise<string>((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => resolve("");
  reader.readAsDataURL(file);
});

function Upload() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");

  const add = async (files: FileList | null) => {
    setDone("");
    const chosen = await Promise.all([...(files ?? [])].map(async (file) => ({
      file, alt: nameOf(file.name),
      preview: file.type.startsWith("image/") && file.size <= LIMIT ? await asDataUrl(file) : "",
      error: file.size > LIMIT ? "Larger than 5 MB" : undefined,
    })));
    setPicks((now) => [...now, ...chosen]);
  };
  const drop = (pick: Pick) => setPicks((now) => now.filter((p) => p !== pick));

  // One request per file, so that a single bad file does not lose the others.
  async function upload() {
    setBusy(true);
    setDone("");
    const failed: Pick[] = [];
    let sent = 0;
    for (const pick of picks) {
      try {
        if (pick.file.size > LIMIT) throw new Error("Larger than 5 MB");
        const body = new FormData();
        body.set("file", pick.file);
        body.set("alt", pick.alt);
        await send("POST", "/admin/media", body);
        sent++;
      } catch (error) {
        failed.push({ ...pick, error: (error as Error).message });
      }
    }
    setPicks(failed);
    setDone(sent ? `${sent} ${sent === 1 ? "file" : "files"} uploaded.` : "");
    setBusy(false);
    router.refresh();
  }

  return (
    <section className="panel p-3">
      <button type="button" onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files); }}
        className={`flex w-full cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed px-4 py-4 text-center sm:flex-row sm:text-left ${over ? "border-brand bg-brand-soft" : "border-line hover:border-ink"}`}>
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft"><UploadCloud size={22} aria-hidden className="text-brand-dark" /></span>
        <span><span className="block font-semibold">Drop photos here, or click to choose</span>
          <span className="block text-xs text-muted">JPG, PNG, WebP or PDF, up to 5 MB each. Publish photographs of children only with parental consent.</span></span>
      </button>
      <input ref={input} type="file" multiple accept=".jpg,.jpeg,.png,.webp,.pdf" hidden onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />

      {done && <p role="status" className="mt-3 rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{done}</p>}
      {picks.length > 0 && (
        <>
          <ul className="mt-4 space-y-3">
            {picks.map((p, n) => (
              <li key={`${p.file.name}-${n}`} className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file not yet uploaded */}
                {p.preview ? <img src={p.preview} alt="" className="size-16 shrink-0 rounded object-cover" /> : <span className="grid size-16 shrink-0 place-items-center rounded bg-paper"><FileText aria-hidden /></span>}
                <label className="min-w-0 flex-1">
                  <span className="label">What is in this photo? *</span>
                  <input className="input" value={p.alt} maxLength={300} onChange={(e) => setPicks(picks.map((x) => (x === p ? { ...x, alt: e.target.value } : x)))} />
                  {p.error && <span role="alert" className="mt-1 block text-xs text-red-800">{p.file.name}: {p.error}</span>}
                </label>
                <button type="button" onClick={() => drop(p)} disabled={busy} aria-label={`Remove ${p.file.name}`} className="btn-outline self-end p-2.5"><X size={16} /></button>
              </li>
            ))}
          </ul>
          <button type="button" className="btn-primary mt-4" disabled={busy || picks.some((p) => !p.alt.trim())} onClick={upload}>
            {busy ? "Uploading…" : `Upload ${picks.length} ${picks.length === 1 ? "file" : "files"}`}
          </button>
        </>
      )}
    </section>
  );
}

function CopyAddress({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button type="button" className="btn-outline flex items-center gap-1.5 px-3 py-2 text-xs" onClick={() => navigator.clipboard.writeText(url).then(() => setCopied(true))}>
      {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}{copied ? "Copied" : "Copy address"}
    </button>
  );
}

const isImage = (a: Asset) => a.mimeType.startsWith("image/");
function Picture({ a, className }: { a: Asset; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return isImage(a) ? <img src={a.url} alt={a.alt} loading="lazy" className={`object-cover ${className}`} /> : <span className={`grid place-items-center ${className}`}><FileText aria-hidden /></span>;
}

/** Everything known about one file. */
function Details({ asset, canDelete, onClose }: { asset: Asset; canDelete: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const facts = [["File name", asset.fileName], ["Type", asset.mimeType], ["Size", asset.size ? bytes(asset.size) : null], ["Dimensions", asset.width ? `${asset.width} × ${asset.height} px` : null],
    ["Uploaded", asset.createdAt ? fmtDateTime(asset.createdAt) : null], ["Uploaded by", asset.uploadedBy], ["Address", asset.url]].filter((f) => f[1]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={`Details of ${asset.alt}`} className="m-auto w-[min(64rem,94vw)] rounded-lg p-0 text-ink shadow-2xl backdrop:bg-ink-deep/60">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 className="truncate text-sm font-semibold">{asset.alt}</h2>
        <button type="button" aria-label="Close" className="p-1.5" onClick={() => ref.current?.close()}><X size={17} /></button>
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-[2fr_1fr]">
        {isImage(asset)
          ? <div className="overflow-hidden rounded-lg bg-paper"><Picture a={asset} className="max-h-[70vh] w-full !object-contain" /></div>
          : <a href={asset.url} target="_blank" rel="noreferrer" className="grid aspect-[4/3] place-items-center gap-2 rounded-lg bg-paper font-semibold underline"><FileText size={40} aria-hidden />Open the file</a>}
        <dl className="space-y-2 text-sm">{facts.map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="break-all">{v}</dd></div>)}</dl>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line px-4 py-3">
        <CopyAddress url={asset.url} />
        {asset.id && canDelete && <ApiButton method="DELETE" path={`/admin/media/${asset.id}`} label="Delete file" confirm="Delete this file?" className="btn-danger px-3 py-2 text-xs" />}
      </div>
    </dialog>
  );
}

export function MediaLibrary({ uploads, website, canUpload, canDelete }: { uploads: Asset[]; website: Asset[]; canUpload: boolean; canDelete: boolean }) {
  const [tab, setTab] = useState<"uploads" | "website">(uploads.length ? "uploads" : "website");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [kind, setKind] = useState("");
  const [open, setOpen] = useState<string>();
  const words = query.trim().toLowerCase();
  const list = (tab === "uploads" ? uploads : website).filter((a) => `${a.alt} ${a.fileName}`.toLowerCase().includes(words) && (!kind || (kind === "image") === isImage(a)));
  const opened = [...uploads, ...website].find((a) => a.url === open);

  return (
    <div className="space-y-5">
      {canUpload && <Upload />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="group" aria-label="Which photos">
          {([["uploads", `Uploaded (${uploads.length})`], ["website", `Website photos (${website.length})`]] as const).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => { setTab(key); setShown(PAGE); }} className="btn-outline aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{label}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="search" className="input w-56" placeholder="Search photos" aria-label="Search photos" value={query} onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} />
          <select className="input w-36" aria-label="File type" value={kind} onChange={(e) => { setKind(e.target.value); setShown(PAGE); }}><option value="">All types</option><option value="image">Images</option><option value="document">Documents</option></select>
          {([["grid", LayoutGrid], ["list", List]] as const).map(([key, Icon]) => <button key={key} type="button" aria-label={`${key === "grid" ? "Grid" : "List"} view`} aria-pressed={layout === key} onClick={() => setLayout(key)} className="btn-outline p-2 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"><Icon size={15} aria-hidden /></button>)}
        </div>
      </div>
      {!list.length && <p className="panel p-8 text-center text-sm text-muted">{words ? "No photo matches that search." : "Nothing has been uploaded yet."}</p>}
      {layout === "list" && list.length > 0 && (
        <div className="panel">
          <Table head={["File", "Type", "Size", "Uploaded", ""]} rows={list.slice(0, shown).map((a) => [
            <button key="n" type="button" className="flex cursor-pointer items-center gap-3 text-left" onClick={() => setOpen(a.url)}><Picture a={a} className="h-10 w-14 shrink-0 rounded-md bg-paper" /><span className="font-semibold">{a.alt}</span></button>,
            a.mimeType.split("/")[1]?.toUpperCase(), a.size ? bytes(a.size) : "—", a.createdAt ? fmtDateTime(a.createdAt) : "Came with the website",
            <CopyAddress key="c" url={a.url} />,
          ])} />
        </div>
      )}
      <ul className={layout === "grid" ? "grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-4" : "hidden"}>
        {layout === "grid" && list.slice(0, shown).map((a) => (
          <li key={a.url} className="panel overflow-hidden">
            {/* Opens over the library, where there is a cross to close it. */}
            <button type="button" aria-label={`View ${a.alt}`} onClick={() => setOpen(a.url)} className="block w-full cursor-pointer bg-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {a.mimeType.startsWith("image/") ? <img src={a.url} alt={a.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <span className="grid aspect-[4/3] place-items-center"><FileText size={40} aria-hidden /></span>}
            </button>
            <div className="space-y-2 p-3">
              <p className="truncate text-sm font-semibold" title={a.alt}>{a.alt}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <CopyAddress url={a.url} />
                <button type="button" className="btn-outline px-3 py-2 text-xs" onClick={() => setOpen(a.url)}><Info size={14} aria-hidden />Details</button>
                {a.id && canDelete && <ApiButton method="DELETE" path={`/admin/media/${a.id}`} label="Delete" confirm="Delete this file?" className="btn-danger px-3 py-2 text-xs" />}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {opened && <Details key={opened.url} asset={opened} canDelete={canDelete} onClose={() => setOpen(undefined)} />}
      {list.length > shown && <p className="text-center"><button type="button" className="btn-outline" onClick={() => setShown(shown + PAGE)}>Show more ({list.length - shown} left)</button></p>}
    </div>
  );
}
