"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";

/** A panel from the right. The browser's own modal dialog keeps the keyboard inside it and closes on Escape. */
export function Drawer({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  return (
    <dialog ref={dialog} aria-label="Record form" onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); router.back(); }}
      onClick={(e) => e.target === e.currentTarget && router.back()}
      className="drawer fixed inset-y-0 left-auto right-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto border-l border-line bg-paper text-ink shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm sm:max-w-2xl">
      <div className="min-h-full p-4 sm:p-6">
        <div className="mb-2 flex justify-end"><button type="button" aria-label="Close" className="rounded-full p-2 text-muted hover:bg-gray-100 hover:text-ink" onClick={() => router.back()}><X size={22} aria-hidden /></button></div>
        {children}
      </div>
    </dialog>
  );
}
