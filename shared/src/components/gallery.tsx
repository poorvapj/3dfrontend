"use client";
import { useState } from "react";
import { Expand } from "lucide-react";
import { Img } from "./img";
import { Lightbox } from "./lightbox";

type Photo = { id: string; url: string; caption: string; album: string };

/** Masonry photo grid with album filter. `grid` lays the first photo large, the rest around it. */
export function Gallery({ items, layout = "masonry" }: { items: Photo[]; layout?: "masonry" | "grid" }) {
  const [album, setAlbum] = useState("");
  const [open, setOpen] = useState<number | null>(null);
  const albums = [...new Set(items.map((i) => i.album))].filter(Boolean);
  const shown = items.filter((i) => !album || i.album === album);
  // The first photo takes four cells; enough of the last ones are widened to close the final row of four.
  const gap = (4 - ((shown.length + 3) % 4)) % 4;
  const span = (n: number) => (n === 0 ? "col-span-2 row-span-2" : n >= shown.length - gap ? "col-span-2" : "");

  return (
    <>
      {albums.length > 1 && items.length > 12 && (
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-b border-current/15" role="group" aria-label="Filter by album">
          {["", ...albums].map((a) => (
            <button key={a} type="button" aria-pressed={album === a} onClick={() => setAlbum(a)}
              className="-mb-px cursor-pointer border-b-2 border-transparent pb-3 text-sm font-semibold opacity-70 aria-pressed:border-brand aria-pressed:opacity-100">{a || "All"}</button>
          ))}
        </div>
      )}
      <div className={layout === "grid" ? "mt-10 grid grid-flow-dense auto-rows-[11rem] grid-cols-2 gap-3 md:auto-rows-[15rem] md:grid-cols-4" : "mt-10 columns-2 gap-3 md:columns-3 lg:gap-4"}>
        {shown.map((g, n) => (
          <figure key={g.id} className={layout === "grid"
            ? `group relative overflow-hidden ${span(n)}`
            : "group relative mb-3 break-inside-avoid overflow-hidden lg:mb-4"}>
            <button type="button" onClick={() => setOpen(n)} className="block h-full w-full cursor-zoom-in" aria-label={`View ${g.caption}`}>
              <Img src={g.url} alt={g.caption} sizes="(min-width: 768px) 33vw, 50vw" className={`w-full transition-transform duration-700 group-hover:scale-105 ${layout === "grid" ? "h-full object-cover" : "h-auto"}`} />
            </button>
            <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-ink-deep/90 to-transparent p-4 pt-12 text-left text-sm text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-md:hidden">
              {g.caption}<Expand size={16} className="shrink-0" aria-hidden />
            </figcaption>
          </figure>
        ))}
      </div>
      <Lightbox shots={shown} open={open} onChange={setOpen} />
    </>
  );
}
