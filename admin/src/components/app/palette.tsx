"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";

export type Command = { label: string; href: string; group: string };

/** Ctrl or ⌘ + K: jump to any screen or page, or search the records. */
export function Palette({ open, onClose, commands, canSearchRecords }: { open: boolean; onClose: () => void; commands: Command[]; canSearchRecords: boolean }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open) dialog.current?.close();
  }, [open]);

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = commands.filter((c) => words.every((w) => `${c.group} ${c.label}`.toLowerCase().includes(w))).slice(0, 9);
  const records = canSearchRecords && query.trim()
    ? [["news", "News"], ["events", "Events"], ["enquiries", "Enquiries"], ["faculty", "Faculty"]].map(([key, name]) => ({ group: "Search", label: `${name} matching “${query.trim()}”`, href: `/admin/r/${key}?q=${encodeURIComponent(query.trim())}` }))
    : [];
  const list = [...found, ...records];
  const go = (c: Command | undefined) => { if (!c) return; onClose(); router.push(c.href); };
  const close = () => { setQuery(""); setAt(0); onClose(); };

  return (
    <dialog ref={dialog} onClose={close} onClick={(e) => e.target === e.currentTarget && close()} aria-label="Search the admin panel" className="mx-auto mt-[10vh] w-[min(36rem,94vw)] rounded-lg p-0 text-ink shadow-2xl backdrop:bg-ink-deep/50">
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={17} aria-hidden className="text-muted" />
        <input autoFocus value={query} aria-label="Search" placeholder="Search screens, pages and records…" className="w-full py-4 text-sm outline-none"
          onChange={(e) => { setQuery(e.target.value); setAt(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(at + 1, list.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(at - 1, 0)); }
            if (e.key === "Enter") go(list[at]);
          }} />
        <kbd>Esc</kbd>
      </div>
      <ul className="max-h-[50vh] overflow-y-auto p-2">
        {list.map((c, i) => (
          <li key={c.group + c.href}>
            <button type="button" onClick={() => go(c)} onMouseMove={() => setAt(i)} className={`flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === at ? "bg-paper" : ""}`}>
              <span className="w-16 shrink-0 text-xs text-muted">{c.group}</span><span className="flex-1 truncate font-medium">{c.label}</span>
              {i === at && <CornerDownLeft size={14} aria-hidden className="text-muted" />}
            </button>
          </li>
        ))}
        {!list.length && <li className="p-6 text-center text-sm text-muted">Nothing matches.</li>}
      </ul>
    </dialog>
  );
}
