"use client";
// Toasts and confirmation boxes. The shared forms ask through window events, so the website is unaffected.
import { useEffect, useRef, useState } from "react";
import { CircleCheck, TriangleAlert } from "lucide-react";

type Ask = { message: string; answer: (yes: boolean) => void };

export function Feedback() {
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [ask, setAsk] = useState<Ask>();
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef(0);

  useEffect(() => {
    const toast = (e: Event) => {
      const id = ++next.current;
      setToasts((now) => [...now, { id, text: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setToasts((now) => now.filter((t) => t.id !== id)), 3000);
    };
    const confirm = (e: Event) => { e.preventDefault(); setAsk((e as CustomEvent<Ask>).detail); };
    window.addEventListener("nws:toast", toast);
    window.addEventListener("nws:confirm", confirm);
    return () => { window.removeEventListener("nws:toast", toast); window.removeEventListener("nws:confirm", confirm); };
  }, []);
  useEffect(() => { if (ask) dialog.current?.showModal(); }, [ask]);

  const close = (yes: boolean) => { ask?.answer(yes); setAsk(undefined); dialog.current?.close(); };
  return (
    <>
      <dialog ref={dialog} onCancel={(e) => { e.preventDefault(); close(false); }} aria-label="Please confirm" className="m-auto w-[min(28rem,92vw)] rounded-lg bg-white p-6 text-center text-ink shadow-xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
        <span aria-hidden className="mx-auto grid size-16 place-items-center rounded-full border-4 border-amber-200 text-amber-500"><TriangleAlert size={30} /></span>
        <h2 className="mt-4 text-xl font-semibold">Please confirm</h2>
        <p className="mt-2 text-sm text-ink-soft">{ask?.message}</p>
        {/* Cancel is on the left, the action on the right */}
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" className="btn-outline" onClick={() => close(false)}>Go back</button>
          <button type="button" className={/delete|remove|throw away/i.test(ask?.message ?? "") ? "btn bg-red-600 text-white hover:bg-red-700 rounded-lg" : "btn-primary"} onClick={() => close(true)}>Yes, continue</button>
        </div>
      </dialog>
      <div aria-live="polite" className="fixed right-4 top-20 z-[60] space-y-2">
        {toasts.map((t) => <p key={t.id} className="flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-3 text-sm font-medium shadow-lg"><CircleCheck size={17} className="text-green-600" aria-hidden />{t.text}</p>)}
      </div>
    </>
  );
}
