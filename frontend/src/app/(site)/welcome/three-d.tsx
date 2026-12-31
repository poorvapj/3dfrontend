"use client";
// The two pieces that turn in three dimensions: a globe of dots with links around it, and a ring of
// photographs. Both can be dragged or swiped, rest while pointed at, and have a pause button.
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import Link from "@nws/shared/components/site-link";
import s from "./welcome.module.css";

/** Turns by itself, follows a drag and keeps a little momentum. `draw` gets the angle and tilt in radians. */
function useSpin(draw: (angle: number, tilt: number) => void, speed: number, paused: boolean) {
  const box = useRef<HTMLDivElement>(null);
  const state = useRef({ angle: 0, tilt: -0.25, push: 0 });
  const latest = useRef({ draw, paused });
  useEffect(() => { latest.current = { draw, paused }; });
  useEffect(() => {
    const el = box.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const off = new AbortController();
    const at = state.current;
    let down: { x: number; y: number } | null = null;
    let moved = 0, hover = false, frame = 0, last = 0;
    const on = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, capture = false) =>
      el.addEventListener(type, fn, { signal: off.signal, capture });
    on("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; moved = 0; at.push = 0; });
    on("pointermove", (e) => {
      hover = e.pointerType === "mouse";
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      moved += Math.abs(dx) + Math.abs(dy);
      // Held only once it is clearly a drag, so that a plain click still opens a link.
      if (moved > 6 && !el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId);
      at.push = dx * 0.006;
      at.angle += at.push;
      at.tilt = Math.max(-0.9, Math.min(0.9, at.tilt - dy * 0.004));
      down = { x: e.clientX, y: e.clientY };
    });
    const up = () => { down = null; };
    on("pointerup", up);
    on("pointercancel", up);
    on("pointerleave", () => { hover = false; up(); });
    on("click", (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true);
    on("dragstart", (e) => e.preventDefault());
    const tick = (now: number) => {
      const passed = Math.min(50, now - last) / 1000;
      last = now;
      if (!down) {
        at.angle += at.push;
        at.push *= 0.94;
        if (!still && !hover && !latest.current.paused && !el.contains(document.activeElement)) at.angle += speed * passed;
      }
      latest.current.draw(at.angle, at.tilt);
      frame = requestAnimationFrame(tick);
    };
    // Nothing is drawn while the piece is off the screen.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick); }
    });
    seen.observe(el);
    return () => { off.abort(); seen.disconnect(); cancelAnimationFrame(frame); };
  }, [speed]);
  const spin = (by: number) => { state.current.angle += by; };
  return { box, spin };
}

function PauseButton({ paused, onClick }: { paused: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={s.control} aria-label={paused ? "Start turning" : "Pause turning"}>
      {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
    </button>
  );
}

/** Points spread evenly over a ball of radius 1. */
const spread = (count: number) => Array.from({ length: count }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / count;
  const r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(a) * r, y, Math.sin(a) * r] as const;
});
const DOTS = spread(700);

function turn([x, y, z]: readonly [number, number, number], angle: number, tilt: number) {
  const x1 = x * Math.cos(angle) + z * Math.sin(angle);
  const z1 = z * Math.cos(angle) - x * Math.sin(angle);
  return [x1, y * Math.cos(tilt) - z1 * Math.sin(tilt), y * Math.sin(tilt) + z1 * Math.cos(tilt)] as const;
}

export function Globe({ links }: { links: { label: string; href: string }[] }) {
  const [paused, setPaused] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const names = useRef<(HTMLLIElement | null)[]>([]);
  const places = spread(links.length);
  const { box } = useSpin((angle, tilt) => {
    const c = canvas.current!;
    const size = c.clientWidth, sharp = Math.min(devicePixelRatio, 2);
    if (c.width !== Math.round(size * sharp)) c.width = c.height = Math.round(size * sharp);
    const ctx = c.getContext("2d")!;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const r = size * 0.36;
    DOTS.forEach((dot, i) => {
      const [x, y, z] = turn(dot, angle, tilt);
      const near = (z + 1) / 2;
      ctx.fillStyle = i % 9 === 0 ? `rgb(240 97 53 / ${0.25 + near * 0.75})` : `rgb(255 255 255 / ${0.08 + near * 0.6})`;
      ctx.beginPath();
      ctx.arc(size / 2 + x * r, size / 2 + y * r, 0.6 + near * 1.6, 0, Math.PI * 2);
      ctx.fill();
    });
    places.forEach((place, i) => {
      const el = names.current[i];
      if (!el) return;
      const [x, y, z] = turn(place, angle, tilt);
      const near = (z + 1) / 2;
      const scale = 0.7 + near * 0.4;
      // A long name stays inside the globe's own box on a narrow phone.
      const room = Math.max(0, (size - el.offsetWidth * scale) / 2);
      const across = Math.max(-room, Math.min(room, x * r * 1.2));
      el.style.transform = `translate(-50%, -50%) translate(${across}px, ${y * r * 1.2}px) scale(${scale})`;
      el.style.opacity = String(0.25 + near * 0.75);
      el.style.zIndex = String(Math.round(near * 10));
      el.style.pointerEvents = z < -0.2 ? "none" : "auto";
    });
  }, 0.25, paused);

  return (
    <div data-still className="flex flex-col items-center gap-4">
      <div ref={box} className={`${s.grab} relative aspect-square w-full max-w-xl`}>
        <canvas ref={canvas} aria-hidden className="size-full" />
        <ul>
          {links.map((item, i) => (
            <li key={item.href} ref={(el) => { names.current[i] = el; }} className={s.orbit}>
              <Link href={item.href} className="flex min-h-11 items-center whitespace-nowrap rounded-full border border-white/25 bg-ink-deep/80 px-4 text-sm font-semibold hover:border-brand hover:bg-brand-dark hover:text-white">{item.label}</Link>
            </li>
          ))}
        </ul>
      </div>
      <PauseButton paused={paused} onClick={() => setPaused(!paused)} />
    </div>
  );
}

export function Ring({ photos }: { photos: { img: string; label: string }[] }) {
  const [paused, setPaused] = useState(false);
  const ring = useRef<HTMLUListElement>(null);
  const step = (Math.PI * 2) / photos.length;
  const { box, spin } = useSpin((angle) => {
    ring.current!.style.transform = `translateZ(calc(var(--depth) * -1)) rotateY(${angle}rad)`;
  }, 0.2, paused);
  const nudge = (way: number) => { setPaused(true); spin(way * step); };

  return (
    <div data-still>
      <div ref={box} className={`${s.grab} ${s.stage3d}`}>
        <ul ref={ring} className={s.ring}>
          {photos.map((photo, i) => (
            <li key={photo.img} className={s.face} style={{ transform: `rotateY(${i * step}rad) translateZ(var(--depth))` }}>
              <Image src={`/school/${photo.img}.webp`} alt={photo.label} fill sizes="18rem" className="object-cover" />
              <span aria-hidden className="display absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-deep p-4 pt-10 text-xl">{photo.label}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={() => nudge(1)} className={s.control} aria-label="Previous photo"><ArrowLeft size={18} aria-hidden /></button>
        <PauseButton paused={paused} onClick={() => setPaused(!paused)} />
        <button type="button" onClick={() => nudge(-1)} className={s.control} aria-label="Next photo"><ArrowRight size={18} aria-hidden /></button>
      </div>
    </div>
  );
}
