"use client";
import { useState } from "react";
import { Gallery } from "./gallery";
import { Img } from "./img";
import { Lightbox } from "./lightbox";

type Picture = { url: string; caption: string };

/** `grid` crops photographs into an editorial composition; otherwise posters and menus are shown whole. */
export function Mosaic({ pictures, grid, columns }: { pictures: Picture[]; grid: boolean; columns?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (grid) return <Gallery layout="grid" items={pictures.map((p, i) => ({ id: `${i}`, album: "", ...p }))} />;
  const few = `grid ${columns ?? (pictures.length <= 4 ? "grid-cols-2 lg:grid-cols-4" : "grid-cols-2 md:grid-cols-3")}`;
  return (
    <>
      <ul className={`mt-10 items-start gap-4 ${few}`}>
        {pictures.map((p, i) => (
          <li key={`${p.url}${i}`}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`View ${p.caption}`} className="group block w-full cursor-zoom-in overflow-hidden border border-current/10 bg-white">
              <Img src={p.url} alt={p.caption} sizes="(min-width: 1024px) 25vw, 50vw" className="aspect-[4/5] w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]" />
            </button>
            <p className="mt-2 text-sm opacity-80">{p.caption}</p>
          </li>
        ))}
      </ul>
      <Lightbox shots={pictures} open={open} onChange={setOpen} />
    </>
  );
}
