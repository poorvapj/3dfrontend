"use client";
// Sparks on the opening screen and the "which class is your child in?" picker.
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, GraduationCap } from "lucide-react";
import Link from "@nws/shared/components/site-link";
import s from "./welcome.module.css";

type Spark = { x: number; y: number; vx: number; vy: number; life: number; size: number; warm: boolean };

/** Embers that drift upwards, follow the pointer and burst where the screen is clicked or tapped. */
export function Sparks() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current!, area = canvas.parentElement!, ctx = canvas.getContext("2d")!;
    const off = new AbortController();
    let sparks: Spark[] = [], frame = 0;
    const add = (x: number, y: number, speed: number, life: number) => {
      if (sparks.length > 260) return;
      const a = Math.random() * Math.PI * 2, v = Math.random() * speed;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.4, life, size: 0.8 + Math.random() * 2.2, warm: Math.random() > 0.3 });
    };
    const where = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
    area.addEventListener("pointermove", (e) => add(...where(e), 0.9, 0.8), { signal: off.signal });
    area.addEventListener("pointerdown", (e) => { const [x, y] = where(e); for (let i = 0; i < 70; i++) add(x, y, 7, 1); }, { signal: off.signal });
    const tick = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.clearRect(0, 0, w, h);
      if (Math.random() < 0.35) add(Math.random() * w, h + 4, 0.3, 1.6);
      sparks = sparks.filter((p) => p.life > 0);
      for (const p of sparks) {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 - 0.03; p.life -= 0.008;
        ctx.fillStyle = p.warm ? `rgb(255 150 90 / ${Math.min(1, p.life)})` : `rgb(255 255 255 / ${Math.min(1, p.life) * 0.8})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      frame = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    seen.observe(canvas);
    return () => { off.abort(); seen.disconnect(); cancelAnimationFrame(frame); };
  }, []);
  return <canvas ref={ref} aria-hidden className={s.sparks} />;
}

const CLASSES = ["Playgroup", "Nursery", "K1", "K2", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const stageOf = (i: number) => (i < 6 ? 0 : i < 12 ? 1 : i < 14 ? 2 : 3);
const SHORT: Record<string, string> = { Playgroup: "PG", Nursery: "Nur" };
/** One colour for each of the four stages, on the steps and in the key under them. */
const SHADES = ["#f06135", "#f59e0b", "#38bdf8", "#a78bfa"];

export function ClassFinder({ stages, open, session }: {
  stages: { title: string; text: string; img: string; href: string }[];
  /** Classes taking admissions now; empty when the school has not said. */
  open: string[]; session: string;
}) {
  const [picked, setPicked] = useState(0);
  const stage = stages[stageOf(picked)];
  const name = CLASSES[picked];
  const label = /^[IVX]+$/.test(name) ? `Class ${name}` : name;
  return (
    <div data-still>
      <div role="group" aria-label="Choose your child's class" className={s.stairs}>
        {CLASSES.map((c, i) => (
          <button key={c} type="button" aria-label={c} aria-pressed={picked === i} onClick={() => setPicked(i)} className={s.step}
            style={{ "--i": i, "--row": i % 8, "--shade": SHADES[stageOf(i)] } as React.CSSProperties}>
            {picked === i && (
              <span aria-hidden className={s.cap}>
                <GraduationCap size={30} />
                {Array.from({ length: 12 }, (_, n) => <i key={n} style={{ "--a": `${n * 30}deg` } as React.CSSProperties} />)}
              </span>
            )}
            <span aria-hidden className={s.block}>{SHORT[c] ?? c}</span>
          </button>
        ))}
      </div>
      <ul className="mt-6 flex flex-wrap justify-center gap-x-7 gap-y-2 text-sm text-white/80">
        {stages.map((item, i) => (
          <li key={item.title} className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-full" style={{ background: SHADES[i] }} />{item.title}</li>
        ))}
      </ul>
      <div aria-live="polite">
          <div key={picked} className={`${s.pop} mt-10 grid overflow-hidden rounded-3xl bg-white text-ink shadow-xl md:grid-cols-2`}>
            <div className="relative min-h-64">
              <Image src={`/school/${stage.img}.webp`} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="p-8 sm:p-10">
              {open.includes(name) && <p className="mb-3 inline-block rounded-full bg-brand-soft px-4 py-1 text-sm font-semibold text-brand-dark">Admissions open for {session}</p>}
              <h3 className="display text-4xl sm:text-5xl">{label}</h3>
              <p className="eyebrow mt-2">{stage.title}</p>
              <p className="mt-3 text-ink-soft">{stage.text}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={open.includes(name) ? "/apply" : "/contact"} className="btn-primary rounded-full! px-7 py-3">{open.includes(name) ? "Apply now" : "Ask the admissions team"}<ArrowRight size={16} aria-hidden /></Link>
                <Link href={stage.href} className="btn-outline rounded-full! px-7 py-3">See what they learn</Link>
              </div>
            </div>
          </div>
      </div>
    </div>
  );
}
