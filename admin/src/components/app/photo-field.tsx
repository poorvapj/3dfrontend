"use client";
import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { send } from "@nws/shared/lib/client-api";
import type { Photo } from "@/lib/photos";
import { PhotoCrop } from "./photo-crop";

/** A photo is chosen by looking at it; the address is filled in behind the scenes. */
export function PhotoField({ name, label, defaultValue = "", photos, help, required, onPick }: { name: string; label: string; defaultValue?: string; photos: Photo[]; help?: string; required?: boolean; onPick?: (url: string) => void }) {
  const [own, setOwn] = useState(defaultValue);
  // With onPick the caller keeps the value; otherwise the box does, and the form reads it by name.
  const value = onPick ? defaultValue : own;
  const setValue = onPick ?? setOwn;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("alt", file.name.replace(/\.\w+$/, "").replace(/[-_]+/g, " "));
      const { url } = await send<{ url: string }>("POST", "/admin/media", body);
      setValue(url);
      dialog.current?.close();
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }
  const isPhoto = /^\/|\.(webp|jpe?g|png)$/i.test(value);
  const found = photos.filter((p) => `${p.alt} ${p.fileName}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="col-span-full">
      <span className="label">{label}{required && " *"}</span>
      <div className="flex flex-wrap items-center gap-3">
        {value && isPhoto
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={value} alt="" className="h-24 w-32 rounded border border-line object-cover" />
          : <span className="grid h-24 w-32 place-items-center rounded border border-dashed border-line bg-paper text-xs text-muted">No photo</span>}
        <button type="button" className="btn-outline flex items-center gap-2" onClick={() => { setOpen(true); dialog.current?.showModal(); }}><ImagePlus size={16} aria-hidden />{value ? "Change photo" : "Choose photo"}</button>
        {value && isPhoto && <PhotoCrop src={value} alt={photos.find((p) => p.url === value)?.alt || "School photo"} onDone={(url) => { setValue(url); router.refresh(); }} />}
        {value && <button type="button" className="text-sm underline" onClick={() => setValue("")}>Remove</button>}
      </div>
      <input className="input mt-2" name={name} value={value} required={required} onChange={(e) => setValue(e.target.value)} aria-label={`${label} address`} placeholder="Or paste an address here" />
      {help && <span className="mt-1 block text-xs text-muted">{help}</span>}

      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label="Choose a photo" className="m-auto h-[85vh] w-[min(60rem,95vw)] rounded-lg p-0 backdrop:bg-ink-deep/70">
        <div className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-white p-4">
          <p className="font-semibold">Choose a photo</p>
          <input type="search" className="input ml-auto max-w-xs" placeholder="Search" aria-label="Search photos" value={query} onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} />
          <button type="button" className="btn-outline p-2" aria-label="Close" onClick={() => dialog.current?.close()}><X size={16} /></button>
        </div>
        {/* Only while open: a file box inside a closed picker would change how the surrounding form is sent. */}
        {open && <div className="px-4 pt-4" onChange={(e) => e.stopPropagation()}>
          <label className="btn-outline inline-flex cursor-pointer items-center gap-2"><ImagePlus size={16} aria-hidden />{busy ? "Uploading…" : "Upload from computer"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <span className="ml-3 text-xs text-muted">JPG, PNG or WebP, up to 5 MB</span>
          {error && <p role="alert" className="mt-2 text-sm text-red-800">{error}</p>}
        </div>}
        {open && (
          <ul className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
            {found.map((p) => (
              <li key={p.url}>
                <button type="button" className="block w-full cursor-pointer rounded border-2 border-transparent text-left hover:border-brand" onClick={() => { setValue(p.url); dialog.current?.close(); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="" loading="lazy" className="aspect-[4/3] w-full rounded object-cover" />
                  <span className="block truncate px-1 py-1 text-xs">{p.alt}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {open && !found.length && <p className="p-6 text-center text-sm text-muted">No photo matches. Upload new ones in “Photos”.</p>}
      </dialog>
    </div>
  );
}
