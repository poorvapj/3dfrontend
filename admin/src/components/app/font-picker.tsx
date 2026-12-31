"use client";
import { confirmed } from "@nws/shared/components/form";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Josefin_Sans, Poppins } from "next/font/google";
import { FONT_CHOICES, type Design, type FontKey } from "@nws/shared/builder";
import { send } from "@nws/shared/lib/client-api";
import { EXTRA_FONTS } from "@/lib/fonts";

const josefin = Josefin_Sans({ subsets: ["latin"], display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "600"], display: "swap" });
const SAMPLE: Record<FontKey, string> = {
  display: josefin.style.fontFamily, body: poppins.style.fontFamily, serif: "Georgia, 'Times New Roman', serif",
  ...(Object.fromEntries(Object.entries(EXTRA_FONTS).map(([k, f]) => [k, f.style.fontFamily])) as Record<keyof typeof EXTRA_FONTS, string>),
};

/** Site-wide fonts, each shown in its own lettering, with a sample before anything is saved. */
export function FontPicker({ design }: { design: Design }) {
  const router = useRouter();
  const [draft, setDraft] = useState(design);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const save = async () => {
    if (!(await confirmed("Change the fonts on every page of the website?"))) return;
    setBusy(true);
    try {
      setDraft(await send<Design>("POST", "/admin/builder/design", draft));
      setMessage("Saved. The website now uses these fonts.");
      router.refresh();
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  };

  const group = (key: "headingFont" | "bodyFont", title: string, usual: FontKey) => (
    <fieldset className="panel p-4">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden className="mb-3 text-sm font-semibold">{title}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {[["", "School default"] as const, ...FONT_CHOICES].map(([value, label]) => (
          <label key={value} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${draft[key] === value ? "border-brand bg-brand-soft" : "border-line hover:border-ink"}`}>
            <input type="radio" name={key} checked={draft[key] === value} onChange={() => { setDraft({ ...draft, [key]: value }); setMessage(""); }} />
            <span className="min-w-0"><span className="block text-2xl leading-tight" style={{ fontFamily: SAMPLE[value || usual] }}>Aa Neoteric</span><span className="block text-xs text-slate-700">{label}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="grid max-w-5xl gap-5">
      <div className="grid gap-5 lg:grid-cols-2">
        {group("headingFont", "Headings", "display")}
        {group("bodyFont", "Ordinary text", "body")}
      </div>
      <div data-site className="panel p-6" aria-label="Sample">
        <p style={{ fontFamily: SAMPLE[draft.headingFont || "display"] }} className="text-3xl text-ink">Where curious minds grow into strong character</p>
        <p style={{ fontFamily: SAMPLE[draft.bodyFont || "body"] }} className="mt-3 leading-relaxed text-ink-soft">A 3-acre green campus where academics, sport and the arts matter equally. Admissions are open for 2027–28.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-primary px-6 py-2.5" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save fonts"}</button>
        {message && <p role="status" className="text-sm">{message}</p>}
      </div>
    </div>
  );
}
