"use client";

import { useEffect, useRef, useState } from "react";
import "./fx.css";

/**
 * Wrap an area; hovering anything inside with data-cursor="View" shows a round label that follows the cursor
 * on a spring. Mouse only; nothing for reduced motion. Colour it with --fx-bubble and --fx-on-bubble.
 */
export function CursorBubble({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    const root = ref.current, b = bubble.current;
    if (!root || !b || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false, current: string | null = null;
    const tick = () => {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      raf = on || Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const next = (e.target as Element).closest<HTMLElement>("[data-cursor]")?.dataset.cursor ?? null;
      tx = e.clientX; ty = e.clientY;
      if (next !== current) {
        if (next && !current) { x = tx; y = ty; }
        current = next;
        setLabel(next);
      }
      on = !!next;
      if (on && !raf) raf = requestAnimationFrame(tick);
    };
    const onLeave = () => { on = false; current = null; setLabel(null); };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => { cancelAnimationFrame(raf); root.removeEventListener("pointermove", onMove); root.removeEventListener("pointerleave", onLeave); };
  }, []);
  return (
    <div ref={ref}>
      {children}
      <div ref={bubble} className="fx-bubble" data-on={label ? "" : undefined} aria-hidden="true"><span>{label}</span></div>
    </div>
  );
}
