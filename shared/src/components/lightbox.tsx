"use client";
import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type Shot = { url: string; caption: string };

/** Full-screen, keyboard-accessible photo viewer. `open` is the index shown, or null when closed. */
export function Lightbox({ shots, open, onChange }: { shots: Shot[]; open: number | null; onChange: (n: number | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const current = open === null ? null : shots[open];
  const step = (d: number) => open !== null && onChange((open + d + shots.length) % shots.length);
  useEffect(() => { if (current && !dialog.current?.open) dialog.current?.showModal(); }, [current]);
  if (!current) return null;
  const button = "grid size-11 cursor-pointer place-items-center border border-white/30 text-white hover:bg-white hover:text-ink";
  return (
    <dialog ref={dialog} onClose={() => onChange(null)} aria-label={current.caption}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); }}
      className="m-auto max-h-[96vh] w-[min(72rem,96vw)] bg-transparent text-center text-white backdrop:bg-ink-deep/95">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={current.url} alt={current.caption} className="mx-auto max-h-[80vh] w-auto max-w-full" />
      <p className="display mt-3 text-lg">{current.caption}</p>
      <div className="mt-3 flex justify-center gap-3">
        <button type="button" className={button} onClick={() => step(-1)} aria-label="Previous photo"><ChevronLeft size={18} /></button>
        <button type="button" className={button} onClick={() => dialog.current?.close()} aria-label="Close viewer"><X size={18} /></button>
        <button type="button" className={button} onClick={() => step(1)} aria-label="Next photo"><ChevronRight size={18} /></button>
      </div>
    </dialog>
  );
}
