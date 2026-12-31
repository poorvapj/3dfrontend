"use client";
// Feeds the pointer's position to CSS: the light on the opening screen and the tilt of the photo tiles.
import { useEffect } from "react";

export function Pointer() {
  useEffect(() => {
    if (!matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const off = new AbortController();
    document.querySelectorAll<HTMLElement>("[data-light], [data-tilt]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        if (el.hasAttribute("data-light")) {
          el.style.setProperty("--mx", `${x}px`);
          el.style.setProperty("--my", `${y}px`);
          el.style.setProperty("--ly", `${(x / r.width - 0.5) * 9}deg`);
          el.style.setProperty("--lx", `${(0.5 - y / r.height) * 7}deg`);
        } else {
          el.style.setProperty("--ry", `${(x / r.width - 0.5) * 8}deg`);
          el.style.setProperty("--rx", `${(0.5 - y / r.height) * 8}deg`);
        }
      }, { signal: off.signal });
      el.addEventListener("pointerleave", () => { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); }, { signal: off.signal });
    });
    return () => off.abort();
  }, []);
  return null;
}
