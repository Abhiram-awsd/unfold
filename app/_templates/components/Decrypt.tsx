"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>";

/**
 * Text that scrambles into place when it scrolls into view, and again when its parent is hovered.
 * The scrambling copy is aria-hidden; put the real text beside it for screen readers (see Minimal's Label).
 */
export function Decrypt({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0, running = false;
    const run = () => {
      if (running) return;
      running = true;
      let frame = 0;
      const total = text.length * 2 + 6;
      const tick = () => {
        frame++;
        el.textContent = [...text].map((ch, i) => (ch === " " || i * 2 < frame - 6 ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
        if (frame < total) timer = window.setTimeout(tick, 32);
        else { el.textContent = text; running = false; }
      };
      tick();
    };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); run(); } }, { threshold: 1 });
    io.observe(el);
    const host = el.parentElement ?? el;
    const onEnter = () => { if (matchMedia("(hover: hover) and (pointer: fine)").matches) run(); };
    host.addEventListener("pointerenter", onEnter);
    return () => { io.disconnect(); clearTimeout(timer); host.removeEventListener("pointerenter", onEnter); el.textContent = text; };
  }, [text]);
  return <span ref={ref} aria-hidden="true">{text}</span>;
}
