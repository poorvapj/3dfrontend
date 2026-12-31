"use client";
import { FONT_CHOICES } from "@nws/shared/builder";
import type { Block } from "@nws/shared/lib/types";

type Look = NonNullable<Block["look"]>;
type Part = NonNullable<Look["heading"]>;
const NONE: Part = { font: "", size: "", bold: false, italic: false };

/** How one section's lettering looks. Everything left alone follows the website's own design. */
type Props = { look?: Look; onChange: (look: Look | undefined) => void; names?: [string, string] };

export function TextStyle({ look, onChange, names = ["Heading", "Text"] }: Props) {
  const save = (next: Look) => {
    const plain = (p?: Part) => !p || (!p.font && !p.size && !p.bold && !p.italic);
    onChange(plain(next.heading) && plain(next.body) && !next.align ? undefined : next);
  };
  const toggle = "cursor-pointer rounded-lg border border-line bg-white px-3 py-1.5 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white";

  const row = (key: "heading" | "body", title: string) => {
    const part = { ...NONE, ...look?.[key] };
    const set = (patch: Partial<Part>) => save({ ...look, [key]: { ...part, ...patch } });
    return (
      <div role="group" aria-label={`${title} style`} className="flex flex-wrap items-center gap-2">
        <span className="w-full text-xs font-semibold text-ink-soft @md:w-20">{title}</span>
        <select aria-label={`${title} font`} className="input basis-full @md:basis-44" value={part.font} onChange={(e) => set({ font: e.target.value as Part["font"] })}>
          <option value="">Usual font</option>{FONT_CHOICES.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
        <select aria-label={`${title} size`} className="input min-w-0 flex-1 @md:w-32 @md:flex-none" value={part.size} onChange={(e) => set({ size: e.target.value as Part["size"] })}>
          <option value="">Usual size</option><option value="s">Small</option><option value="l">Large</option><option value="xl">Very large</option>
        </select>
        <button type="button" aria-label={`${title} bold`} aria-pressed={part.bold} className={`${toggle} font-bold`} onClick={() => set({ bold: !part.bold })}>B</button>
        <button type="button" aria-label={`${title} italic`} aria-pressed={part.italic} className={`${toggle} italic`} onClick={() => set({ italic: !part.italic })}>I</button>
      </div>
    );
  };

  return (
    <fieldset className="@container col-span-full min-w-0 space-y-2.5 rounded-lg border border-line bg-paper p-3">
      <legend className="px-1 text-xs font-bold">Text style</legend>
      {row("heading", names[0])}
      {row("body", names[1])}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Alignment">
        <span className="w-full text-xs font-semibold text-ink-soft @md:w-20">Align</span>
        {([["", "Usual"], ["left", "Left"], ["center", "Centre"], ["right", "Right"]] as const).map(([value, name]) => (
          <button key={value} type="button" aria-pressed={(look?.align ?? "") === value} className={`${toggle} text-xs`} onClick={() => save({ ...look, align: value })}>{name}</button>
        ))}
      </div>
    </fieldset>
  );
}
