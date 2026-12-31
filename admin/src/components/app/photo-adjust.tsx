"use client";
import type { Block } from "@nws/shared/lib/types";

type Focus = NonNullable<Block["focus"]>;
const USUAL: Focus = { x: 50, y: 50, zoom: 100 };

/** Which part of a section's photo is shown: slide it sideways or up and down, or come closer. */
export function PhotoAdjust({ focus, onChange }: { focus?: Focus; onChange: (focus: Focus | undefined) => void }) {
  const at = focus ?? USUAL;
  // A photo that already fits its frame has no room to slide, so moving it also brings it a little closer.
  const move = (patch: Partial<Focus>) => onChange({ ...at, zoom: Math.max(at.zoom, 115), ...patch });
  const slider = (label: string, value: number, min: number, max: number, set: (v: number) => void) => (
    <label className="block text-xs font-semibold text-ink-soft">{label}
      <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} className="block w-full cursor-pointer accent-brand" />
    </label>
  );
  return (
    <fieldset className="col-span-full space-y-1.5 rounded-lg border border-line bg-paper p-3">
      <legend className="px-1 text-xs font-bold">Adjust the photo</legend>
      <p className="text-xs text-muted">Use the sliders. In the visual builder you can also drag the ✥ button on the photo.</p>
      {slider("Move left ↔ right", at.x, 0, 100, (x) => move({ x }))}
      {slider("Move up ↕ down", at.y, 0, 100, (y) => move({ y }))}
      {slider("Zoom", at.zoom, 100, 200, (zoom) => onChange({ ...at, zoom }))}
      {focus && <button type="button" className="text-xs underline" onClick={() => onChange(undefined)}>Put it back</button>}
    </fieldset>
  );
}
