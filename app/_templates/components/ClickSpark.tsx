"use client";

import { useEffect, useRef } from "react";
import "./fx.css";

/**
 * A small burst of lines wherever the template is clicked. Place it anywhere inside a template's root
 * (the element with data-mode); colour it with --fx-spark on that root (default: currentColor).
 */
export function ClickSpark() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>("[data-mode]");
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (getComputedStyle(root).position === "static") root.style.position = "relative";
    const onClick = (e: MouseEvent) => {
      if (e.detail === 0) return; // keyboard "clicks" have no position
      const r = root.getBoundingClientRect();
      const burst = document.createElement("span");
      burst.className = "fx-spark";
      burst.setAttribute("aria-hidden", "true");
      burst.style.left = `${e.clientX - r.left}px`;
      burst.style.top = `${e.clientY - r.top}px`;
      for (let i = 0; i < 8; i++) {
        const line = document.createElement("i");
        line.style.setProperty("--a", `${i * 45}deg`);
        burst.appendChild(line);
      }
      root.appendChild(burst);
      window.setTimeout(() => burst.remove(), 500);
    };
    root.addEventListener("click", onClick);
    return () => root.removeEventListener("click", onClick);
  }, []);
  return <span ref={ref} hidden />;
}
