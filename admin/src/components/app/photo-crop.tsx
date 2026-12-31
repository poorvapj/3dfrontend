"use client";
// Cut any part out of a photo. The cut is saved as a new photo, so the original stays in the library.
import { useRef, useState } from "react";
import { Crop, X } from "lucide-react";
import { send } from "@nws/shared/lib/client-api";

type Box = { x: number; y: number; w: number; h: number }; // shares of the photo, 0 to 1
const START: Box = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
const SHAPES: [string, number][] = [["Any shape", 0], ["Wide", 16 / 9], ["Photo", 4 / 3], ["Square", 1], ["Tall", 4 / 5]];
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function PhotoCrop({ src, alt, onDone }: { src: string; alt: string; onDone: (url: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<Box>(START);
  const [shape, setShape] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** A box of the chosen shape, as large as fits, in the middle of the photo. */
  const choose = (ratio: number) => {
    setShape(ratio);
    const img = image.current;
    if (!ratio || !img?.naturalWidth) return;
    const own = img.naturalWidth / img.naturalHeight;
    const w = Math.min(1, ratio / own), h = (w * own) / ratio;
    setBox({ x: (1 - w) / 2, y: (1 - h) / 2, w, h });
  };

  // One gesture: move the box, pull its corner, or draw a new one.
  const down = (start: React.PointerEvent<HTMLDivElement>) => {
    const frame = start.currentTarget, rect = frame.getBoundingClientRect();
    const at = (e: { clientX: number; clientY: number }) => ({ x: clamp((e.clientX - rect.left) / rect.width, 0, 1), y: clamp((e.clientY - rect.top) / rect.height, 0, 1) });
    const from = at(start), was = box;
    const mode = (start.target as HTMLElement).dataset.crop ?? "draw";
    // The photo's own shape, needed to keep a chosen shape true in shares of its sides.
    const flat = shape ? rect.width / rect.height / shape : 0;
    const sized = (x: number, y: number, w: number, h: number): Box => {
      if (!flat) return { x, y, w, h };
      const width = Math.min(w, 1 - x, (1 - y) / flat);
      return { x, y, w: width, h: width * flat };
    };
    const move = (e: PointerEvent) => {
      const to = at(e);
      if (mode === "move") setBox({ ...was, x: clamp(was.x + to.x - from.x, 0, 1 - was.w), y: clamp(was.y + to.y - from.y, 0, 1 - was.h) });
      else if (mode === "size") setBox(sized(was.x, was.y, clamp(to.x - was.x, 0.05, 1 - was.x), clamp(to.y - was.y, 0.05, 1 - was.y)));
      else if (Math.abs(to.x - from.x) > 0.02) setBox(sized(Math.min(from.x, to.x), Math.min(from.y, to.y), Math.max(0.05, Math.abs(to.x - from.x)), Math.max(0.05, Math.abs(to.y - from.y))));
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    start.preventDefault();
  };

  async function cut() {
    const img = image.current!;
    setBusy(true);
    setError("");
    try {
      const width = box.w * img.naturalWidth, height = box.h * img.naturalHeight;
      const scale = Math.min(1, 2000 / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      canvas.getContext("2d")!.drawImage(img, box.x * img.naturalWidth, box.y * img.naturalHeight, width, height, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9));
      if (!blob) throw new Error("This photo could not be cut.");
      const body = new FormData();
      body.set("file", new File([blob], "cropped.webp", { type: "image/webp" }));
      body.set("alt", alt);
      const { url } = await send<{ url: string }>("POST", "/admin/media", body);
      dialog.current?.close();
      onDone(url);
    } catch (e) {
      setError((e as Error).name === "SecurityError" ? "A photo from another website cannot be cut. Upload it here first." : (e as Error).message);
    }
    setBusy(false);
  }

  const percent = (v: number) => `${v * 100}%`;
  return (
    <>
      <button type="button" className="btn-outline flex items-center gap-2" onClick={() => { setOpen(true); setBox(START); setShape(0); setError(""); dialog.current?.showModal(); }}><Crop size={16} aria-hidden />Crop</button>
      <dialog ref={dialog} onClose={() => setOpen(false)} aria-label="Crop the photo" className="m-auto max-h-[95vh] w-[min(56rem,95vw)] rounded-lg p-0 backdrop:bg-ink-deep/70">
        <div className="flex items-center justify-between border-b border-line p-4">
          <p className="font-semibold">Crop the photo <span className="ml-2 text-xs font-normal text-muted">Drag the box, pull its corner, or draw a new one</span></p>
          <button type="button" className="btn-outline p-2" aria-label="Close" onClick={() => dialog.current?.close()}><X size={16} /></button>
        </div>
        {open && (
          <div className="bg-paper p-4 text-center">
            <div onPointerDown={down} className="relative inline-block cursor-crosshair touch-none select-none overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img ref={image} src={src} alt="" draggable={false} className="block max-h-[62vh] max-w-full" />
              <div data-crop="move" className="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgb(12_20_56/0.6)]" style={{ left: percent(box.x), top: percent(box.y), width: percent(box.w), height: percent(box.h) }}>
                <span data-crop="size" aria-label="Resize" className="absolute -bottom-2 -right-2 size-5 cursor-nwse-resize rounded-full border-2 border-white bg-brand" />
              </div>
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line p-4">
          {SHAPES.map(([name, ratio]) => (
            <button key={name} type="button" aria-pressed={shape === ratio} onClick={() => choose(ratio)} className="cursor-pointer rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white">{name}</button>
          ))}
          <button type="button" className="btn-primary ml-auto" disabled={busy} onClick={cut}>{busy ? "Saving…" : "Use this part"}</button>
          {error && <p role="alert" className="w-full text-sm text-red-800">{error}</p>}
        </div>
      </dialog>
    </>
  );
}
