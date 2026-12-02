"use client";

import { useEffect, useRef } from "react";

/** A number that runs up from zero the first time it scrolls into view. Renders the final number on the server. */
export function CountUp({ to, className }: { to: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || to < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fmt = new Intl.NumberFormat("en");
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now(), ms = Math.min(1600, 700 + Math.log10(to) * 250);
      const step = (t: number) => {
        const k = Math.min(1, (t - start) / ms);
        el.textContent = fmt.format(Math.round(to * (1 - (1 - k) ** 4)));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); el.textContent = fmt.format(to); };
  }, [to]);
  return <span ref={ref} className={className}>{new Intl.NumberFormat("en").format(to)}</span>;
}
