"use client";
// The top of a page (its title, the line under it and their look) inside the visual builder. These are kept
// with the page itself rather than with any part on the canvas, so Undo and autosave treat them alike.
import { useEffect, useRef } from "react";
import { useGetPuck } from "@puckeditor/core";
import { isDark, Lettered, Moved } from "@nws/shared/components/blocks";
import type { PageContent } from "@nws/shared/lib/types";
import { TextStyle } from "@/components/app/text-style";
import { ColourField } from "../../pages/[id]/editor";
import { usePuckStore, useStudio } from "./fields";
import { dragText, placed } from "./drag";

export type Top = Pick<PageContent, "summary" | "look" | "color" | "moved">;

export function TopSettings() {
  const { canEdit, page } = useStudio();
  const getPuck = useGetPuck();
  const top = usePuckStore((s) => s.appState.data.root.props as Partial<Top> | undefined);
  if (!canEdit) return null;
  const set = (patch: Partial<Top>) => {
    const { root } = getPuck().appState.data;
    getPuck().dispatch({ type: "replaceRoot", root: { ...root, props: { ...root.props, ...patch } as never } });
  };
  return (
    <details className="rounded-lg border border-line p-3">
      <summary className="cursor-pointer text-sm font-bold">Title area at the top<span className="block text-xs font-normal text-muted">Line under the title, colour and font</span></summary>
      <div className="mt-3 space-y-3">
        <label className="block"><span className="label">One line under the page title</span><textarea className="input" rows={3} value={top?.summary ?? ""} onChange={(e) => set({ summary: e.target.value })} /></label>
        <ColourField page b={{ color: top?.color ?? "", tone: "white" }} onChange={({ color }) => set({ color })} />
        <details>
          <summary className="cursor-pointer text-xs font-bold">Font and alignment</summary>
          <div className="mt-2"><TextStyle names={["Page title", "Line below"]} look={top?.look} onChange={(look) => set({ look })} /></div>
        </details>
        <p className="text-xs text-muted">The page title and its big photo are changed in the <a className="underline" href={`/admin/pages/${page.id}`}>simple editor</a>.</p>
      </div>
    </details>
  );
}

/** The title area above the canvas. A page that opens with the big banner has none. */
export function TopOfPage({ title, summary, look, color, moved }: Partial<Top> & { title: string }) {
  const getPuck = useGetPuck();
  const { canEdit } = useStudio();
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!box.current || !canEdit) return;
    const top = () => getPuck().appState.data.root.props as Partial<Top> | undefined;
    return dragText(box.current, (part) => (part === "eyebrow" || part === "form" ? undefined : top()?.moved?.[part]), (part, at) => {
      const { root } = getPuck().appState.data;
      getPuck().dispatch({ type: "replaceRoot", root: { ...root, props: { ...root.props, moved: placed(top()?.moved, part, at) } as never } });
    });
  });
  const banner = usePuckStore((s) => (s.appState.data.content[0]?.props as { block?: { type?: string } } | undefined)?.block?.type === "hero");
  if (banner) return null;
  return (
    <div ref={box}><Moved moved={moved ?? {}}><Lettered look={look ?? {}}>
      <div style={color ? { backgroundColor: color, color: isDark(color) ? "#fff" : "#16265a" } : undefined} className="bg-ink-deep px-8 py-12 text-white">
        <h1 data-move="heading" className="display w-fit text-5xl">{title}</h1>
        {summary && <p data-move="text" className="mt-4 w-fit max-w-xl text-lg opacity-80">{summary}</p>}
      </div>
    </Lettered></Moved></div>
  );
}
