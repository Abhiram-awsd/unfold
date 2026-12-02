"use client";

import { useEffect, useRef } from "react";
import "./fx.css";

/** A row whose links and buttons lean toward a nearby cursor, then spring back (mouse only). */
export function Magnet({ className, children, strength = 0.28 }: { className?: string; children: React.ReactNode; strength?: number }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const items = [...root.querySelectorAll<HTMLElement>("a,button")];
    items.forEach(el => el.classList.add("fx-magnet"));
    const onMove = (e: PointerEvent) => {
      for (const el of items) {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const near = Math.hypot(dx, dy) < Math.max(r.width, r.height) * 0.9;
        el.style.transform = near ? `translate(${(dx * strength).toFixed(1)}px, ${(dy * strength).toFixed(1)}px)` : "";
      }
    };
    const onLeave = () => items.forEach(el => (el.style.transform = ""));
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    return () => { root.removeEventListener("pointermove", onMove); root.removeEventListener("pointerleave", onLeave); onLeave(); };
  }, [strength]);
  return <p ref={ref} className={className}>{children}</p>;
}
