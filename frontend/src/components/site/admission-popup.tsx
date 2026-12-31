"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Phone, X } from "lucide-react";
import { ApiForm, Submit } from "@nws/shared/components/form";
import { Honeypot } from "@nws/shared/components/public-form";
import css from "./admission-popup.module.css";
import type { SiteSettings } from "@nws/shared/lib/types";

const SEEN = "nws-admission-popup";
let closedSinceLoad = false;

/** Opens once per browser tab session. Rendered only after mount, so it never affects server HTML. */
export function AdmissionPopup({ s, session, classes, delay }: { s: SiteSettings; session: string; classes: string[]; delay: number }) {
  const path = usePathname();
  const [show, setShow] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // Closed once, it stays away while the visitor moves about. Refreshing the home page brings it back.
    const refreshed = path === "/" && (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
    if (path === "/apply" || closedSinceLoad || (!refreshed && sessionStorage.getItem(SEEN))) return;
    const timer = setTimeout(() => setShow(true), delay);
    return () => clearTimeout(timer);
  }, [path, delay]);
  useEffect(() => { if (show) dialog.current?.showModal(); }, [show]);

  if (!show) return null;
  const phone = s.phone.split("·")[0].trim();
  const close = () => { closedSinceLoad = true; sessionStorage.setItem(SEEN, "1"); setShow(false); };

  return (
    <dialog ref={dialog} onClose={close} aria-label={s.popupTitle} className={css.dialog}>
      <button type="button" onClick={close} aria-label="Close" className={css.close}><X size={20} /></button>
      <div className={css.card}>
        <div className={css.hero}>
          {/* `.hero` is already `position: relative` with a fixed min-height, so `fill` fits it
              exactly as the plain `<img>` did — `.photo`'s own `object-fit: cover` still applies. */}
          {s.popupImage && <Image src={s.popupImage} alt="" fill sizes="(min-width: 640px) 480px, 100vw" className={css.photo} />}
          <p className={css.badge}>ICSE &amp; ISC · Gwalior</p>
          <p className={css.title}>{s.popupTitle}<span className={css.session}>{session}</span></p>
          {s.popupNote && <p className={css.note}>{s.popupNote}</p>}
          {phone && <a href={`tel:${phone.replace(/\s/g, "")}`} className={css.call}><Phone size={16} aria-hidden />{phone}</a>}
        </div>
        <ApiForm path="/public/enquiries" success="Thank you. The school office will contact you." resetOnOk className={css.form}>
          <div className={css.head}>
            <h2>Enquire now</h2>
            <p>Our admission counselling team will call you.</p>
          </div>
          <input type="hidden" name="type" value="ADMISSION" />
          <Honeypot />
          <label className={css.label}>Child&apos;s name *<input className={css.field} name="name" required maxLength={100} /></label>
          <label className={css.label}>Email address *<input className={css.field} name="email" type="email" required autoComplete="email" /></label>
          <label className={css.label}>Mobile number *<input className={css.field} name="phone" type="tel" required autoComplete="tel" /></label>
          <label className={`${css.label} ${css.half}`}>Class *
            <select className={css.field} name="grade" required defaultValue="">
              <option value="" disabled>Select</option>
              {classes.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className={`${css.label} ${css.half}`}>Session *
            <select className={css.field} name="session" required defaultValue={session}><option>{session}</option></select>
          </label>
          <input type="hidden" name="consent" value="on" />
          <Submit className={css.submit}>Send enquiry</Submit>
          <p className={css.consent}>By submitting, you agree that the school may contact you. <Link href="/privacy-policy">Privacy Policy</Link></p>
        </ApiForm>
      </div>
    </dialog>
  );
}
