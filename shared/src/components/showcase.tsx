"use client";
// The two interactive homepage pieces: a feature carousel and a date board for upcoming events.
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Clock, MapPin, Play } from "lucide-react";
import Link from "./site-link";
import { Img } from "./img";

export function Carousel({ items, label }: { items: { title: string; text: string; href: string; image: string }[]; label: string }) {
  const track = useRef<HTMLUListElement>(null);
  const [at, setAt] = useState(0);
  const go = (n: number) => {
    const list = track.current!, slide = list.children[(n + items.length) % items.length] as HTMLElement;
    list.scrollTo({ left: slide.offsetLeft - (list.clientWidth - slide.clientWidth) / 2, behavior: "smooth" });
  };
  const onScroll = () => {
    const list = track.current!, middle = list.scrollLeft + list.clientWidth / 2;
    const far = [...list.children].map((c) => Math.abs((c as HTMLElement).offsetLeft + c.clientWidth / 2 - middle));
    setAt(far.indexOf(Math.min(...far)));
  };
  const arrow = "absolute top-1/2 z-10 grid size-14 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-xl hover:bg-brand-dark hover:text-white";
  return (
    <div className="relative mt-12" role="group" aria-roledescription="carousel" aria-label={label}>
      <ul ref={track} onScroll={onScroll} className="no-scrollbar flex snap-x snap-mandatory gap-6 overflow-x-auto px-[max(1.25rem,calc(50%-26rem))] pb-10">
        {items.map((i, n) => (
          <li key={n} className="relative h-[28rem] w-[min(52rem,82vw)] shrink-0 snap-center overflow-hidden bg-ink-deep text-white shadow-[0_30px_40px_-28px_rgb(12_20_56/0.7)] sm:h-[31rem]">
            {i.image && <Img src={i.image} alt="" sizes="(min-width: 1024px) 52rem, 82vw" className="absolute inset-0 h-full w-full object-cover" />}
            {/* Slides beside the current one are washed in the school colour. */}
            <div className={`absolute inset-0 transition-colors duration-500 ${n === at ? "bg-gradient-to-t from-ink-deep via-ink-deep/65 via-40% to-transparent" : "bg-ink/80"}`} />
            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-10">
              <h3 className="display text-3xl sm:text-4xl">{i.title}</h3>
              <p className="mt-3 max-w-xl text-white/85">{i.text}</p>
              {i.href && <Link href={i.href} tabIndex={n === at ? 0 : -1} className="mt-6 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] hover:text-brand">Learn more<span className="sr-only"> about {i.title}</span><Play size={10} aria-hidden /></Link>}
            </div>
            {/* The whole slide opens the page. Keyboard users use "Learn more", so this one is skipped. */}
            {i.href && <Link href={i.href} tabIndex={-1} aria-hidden draggable={false} className="absolute inset-0 z-[1]"><span className="sr-only">{i.title}</span></Link>}
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => go(at - 1)} aria-label="Previous" className={`${arrow} left-3 lg:left-[calc(50%-28rem)]`}><ArrowLeft size={20} /></button>
      <button type="button" onClick={() => go(at + 1)} aria-label="Next" className={`${arrow} right-3 lg:right-[calc(50%-28rem)]`}><ArrowRight size={20} /></button>
    </div>
  );
}

type Happening = { id?: string; title?: string; startsAt?: string; location?: string | null; category?: string };
const part = (v: string, options: Intl.DateTimeFormatOptions) => new Date(v).toLocaleDateString("en-IN", { ...options, timeZone: "Asia/Kolkata" });

export function EventBoard({ events }: { events: Happening[] }) {
  const [at, setAt] = useState(0);
  const chosen = events[at] ?? events[0];
  return (
    <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-center lg:bg-[linear-gradient(to_right,transparent_8%,var(--color-paper)_8%)] lg:py-8 lg:pr-8">
      <ul className="grid grid-cols-3 gap-2 lg:col-span-6">
        {events.map((e, n) => (
          <li key={e.id ?? n}>
            <button type="button" aria-pressed={n === at} onClick={() => setAt(n)} aria-label={`${part(e.startsAt!, { day: "numeric", month: "long" })}: ${e.title}`}
              className="grid aspect-square w-full cursor-pointer place-content-center border border-line bg-white text-ink transition-colors hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-brand">
              <span className="text-xs font-semibold uppercase tracking-[0.18em]">{part(e.startsAt!, { month: "short" })}</span>
              <span className="display text-4xl sm:text-5xl">{part(e.startsAt!, { day: "2-digit" })}</span>
            </button>
          </li>
        ))}
      </ul>
      <div aria-live="polite" className="lg:col-span-6 lg:pl-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">{part(chosen.startsAt!, { weekday: "long", day: "numeric", month: "long" })}</p>
        <h3 className="display mt-4 text-3xl">{chosen.title}</h3>
        <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          <span className="flex items-center gap-2"><Clock size={14} aria-hidden />{new Date(chosen.startsAt!).toLocaleTimeString("en-IN", { timeStyle: "short", timeZone: "Asia/Kolkata" })}</span>
          {chosen.location && <span className="flex items-center gap-2"><MapPin size={14} aria-hidden />{chosen.location}</span>}
          {chosen.category && <span>{chosen.category}</span>}
        </p>
      </div>
    </div>
  );
}
