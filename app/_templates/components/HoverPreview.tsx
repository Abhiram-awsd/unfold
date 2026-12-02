"use client";

import { useEffect, useRef, useState } from "react";
import "./fx.css";

/**
 * Wrap a list; any element inside with data-preview="<image url>" floats that image beside the cursor
 * while hovered (unless it sits in an open <details>). Mouse only; nothing for reduced motion.
 */
export function HoverPreview({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const root = ref.current, box = card.current;
    if (!root || !box || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false, current: string | null = null;
    const tick = () => {
      const vx = (tx - x) * 0.18, vy = (ty - y) * 0.18;
      x += vx; y += vy;
      box.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${Math.max(-8, Math.min(8, vx * 0.6)).toFixed(2)}deg)`;
      raf = on || Math.abs(vx) + Math.abs(vy) > 0.1 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      const row = (e.target as Element).closest<HTMLElement>("[data-preview]");
      const next = row && !row.closest("details")?.open ? row.dataset.preview ?? null : null;
      const r = root.getBoundingClientRect();
      tx = e.clientX - r.left + 24;
      ty = e.clientY - r.top - 70;
      if (next !== current) {
        if (next && !current) { x = tx; y = ty; } // appear at the cursor rather than fly in
        current = next;
        setSrc(next);
      }
      on = !!next;
      if (on && !raf) raf = requestAnimationFrame(tick);
    };
    const onLeave = () => { on = false; current = null; setSrc(null); };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("toggle", onLeave, true);
    return () => { cancelAnimationFrame(raf); root.removeEventListener("pointermove", onMove); root.removeEventListener("pointerleave", onLeave); root.removeEventListener("toggle", onLeave, true); };
  }, []);
  return (
    <div ref={ref} className="fx-preview-host">
      {children}
      <div ref={card} className="fx-preview" data-on={src ? "" : undefined} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- user images, any size */}
        {src && <img src={src} alt="" />}
      </div>
    </div>
  );
}
