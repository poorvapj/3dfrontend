"use client";
import { useEffect, useRef, useState } from "react";

/** Counts up to the number when it scrolls into view. The server sends the final number. */
export function Counter({ value }: { value: string }) {
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const parts = value.match(/^(\D*)(\d+)(.*)$/);
    const node = ref.current;
    if (!parts || !node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(value);
    const [, before, digits, after] = parts;
    let frame = 0;
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const done = Math.min(1, (now - start) / 1200);
        setShown(`${before}${Math.round(Number(digits) * done)}${after}`);
        if (done < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    watch.observe(node);
    return () => { watch.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return <span ref={ref}>{shown}</span>;
}
