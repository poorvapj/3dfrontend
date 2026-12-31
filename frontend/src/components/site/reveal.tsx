"use client";
// Everything below the screen waits, then arrives one piece after another as it is reached: heading
// (word by word), text, buttons, cards and photographs. What is on screen at first is animated by CSS.
// Nothing is hidden without JavaScript, or for people who ask for reduced motion.
import { useEffect } from "react";

const PIECES = "h1, h2, h3, p, li, dl > div, figure, blockquote, img, iframe, tbody tr, form > *, .aspect-video, .btn-primary, .btn-ink, .btn, .link-more, [aria-roledescription=carousel]";
const AREAS = "main section, main header, main article, footer";
const STEP = 140;

export function Reveal() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const found = new Set<HTMLElement>();
    document.querySelectorAll(AREAS).forEach((area) => area.querySelectorAll<HTMLElement>(PIECES).forEach((el) => {
      if (!el.closest(".rise, dialog, [data-hero], [data-still]")) found.add(el);
    }));
    // A card arrives whole: pieces inside another piece are left to it.
    const waiting = [...found].filter((el) => {
      for (let up = el.parentElement; up; up = up.parentElement) if (found.has(up)) return false;
      return el.getBoundingClientRect().top > innerHeight;
    });
    const timers: number[] = [];
    const show = (els: HTMLElement[]) => els.filter((el) => el.dataset.reveal === "wait").forEach((el, n) => {
      const delay = Math.min(n, 10) * STEP;
      el.style.transitionDelay = `${delay}ms`;
      el.style.setProperty("--wait", `${delay}ms`);
      el.dataset.reveal = "show";
      seen.unobserve(el);
      // Afterwards the element gets its own hover movements back.
      timers.push(window.setTimeout(() => { delete el.dataset.reveal; el.style.transitionDelay = ""; el.style.removeProperty("--wait"); }, delay + 2200));
    });
    const seen = new IntersectionObserver((entries) => show(entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement)), { rootMargin: "0px 0px -8% 0px" });
    // The last lines of a page can never be scrolled clear of the bottom edge, so the end shows them all.
    const atEnd = () => { if (innerHeight + scrollY >= document.documentElement.scrollHeight - 40) show(waiting); };
    window.addEventListener("scroll", atEnd, { passive: true });
    waiting.forEach((el) => {
      el.dataset.reveal = "wait";
      seen.observe(el);
    });
    return () => {
      seen.disconnect();
      window.removeEventListener("scroll", atEnd);
      timers.forEach(clearTimeout);
      waiting.forEach((el) => delete el.dataset.reveal);
    };
  }, []);
  return null;
}
