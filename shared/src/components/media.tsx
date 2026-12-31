"use client";
// The two moving parts of the public pages: the hero slideshow and click-to-play video.
import { useEffect, useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";
import { youtubeId } from "../lib/youtube";
import { Img } from "./img";

const embed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;

export function HeroSlides({ slides }: { slides: { src: string; alt: string }[] }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setAt((n) => (n + 1) % slides.length), 6500);
    return () => clearInterval(timer);
  }, [playing, slides.length]);
  return (
    <>
      {slides.map((s, i) => (
        <div key={s.src} aria-hidden={i !== at} className={`absolute inset-0 -z-20 transition-opacity duration-[1400ms] ${i === at ? "opacity-100" : "opacity-0"}`}>
          {/* Only the current and next slide are fetched. */}
          {(i === 0 || Math.abs(i - at) <= 1) && <Img src={s.src} alt={s.alt} eager={i === 0} className={`focus-photo h-full w-full object-cover ${i === at ? "hero-media" : ""}`} />}
        </div>
      ))}
      {slides.length > 1 && (
        <div className="absolute bottom-6 right-5 z-10 flex items-center gap-2 sm:right-8">
          {slides.map((s, i) => <button key={s.src} type="button" aria-label={`Show slide ${i + 1}: ${s.alt}`} aria-current={i === at} onClick={() => setAt(i)} className="h-1 w-8 cursor-pointer bg-white/35 aria-[current=true]:bg-brand" />)}
          <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause slideshow" : "Play slideshow"} className="ml-2 grid size-8 cursor-pointer place-items-center rounded-full border border-white/40 text-white">{playing ? <Pause size={13} /> : <Play size={13} />}</button>
        </div>
      )}
    </>
  );
}

/** A button that opens a film over the page. Nothing is loaded from YouTube until it is pressed. */
export function WatchButton({ url, label, className }: { url: string; label: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = youtubeId(url);
  useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);
  if (!id) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}><Play size={15} aria-hidden />{label}</button>
      {open && (
        <dialog ref={dialog} onClose={() => setOpen(false)} aria-label={label} className="m-auto w-[min(70rem,96vw)] bg-transparent text-right text-white backdrop:bg-ink-deep/95">
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close video" className="mb-3 inline-grid size-10 cursor-pointer place-items-center border border-white/30"><X size={18} /></button>
          <iframe className="aspect-video w-full" src={embed(id)} title={label} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
        </dialog>
      )}
    </>
  );
}

/** A poster that turns into the player in place. */
export function VideoFrame({ url, title, poster, className = "" }: { url: string; title: string; poster?: string; className?: string }) {
  const [on, setOn] = useState(false);
  const id = youtubeId(url);
  if (!id) return /^https:\/\//.test(url) ? <a className="underline" href={url}>{title}</a> : null;
  return (
    <div className={`relative aspect-video overflow-hidden bg-ink-deep ${className}`}>
      {on ? <iframe className="absolute inset-0 h-full w-full" src={embed(id)} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /> : (
        <button type="button" onClick={() => setOn(true)} aria-label={`Play video: ${title}`} className="group absolute inset-0 cursor-pointer">
          <Img src={poster || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" sizes="(min-width: 1024px) 60vw, 100vw" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
          <span className="absolute inset-0 bg-ink-deep/25 transition-colors group-hover:bg-ink-deep/10" />
          <span className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-xl transition-transform group-hover:scale-110"><Play size={22} fill="currentColor" aria-hidden /></span>
        </button>
      )}
    </div>
  );
}
