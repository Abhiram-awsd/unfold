"use client";

import { useEffect, useRef } from "react";
import "./fx.css";

/**
 * Text that slides sideways forever and speeds up with scrolling; scrolling back up turns it around.
 * Decorative (aria-hidden): put the real text in a heading elsewhere. Still for reduced-motion users.
 * Style the text through className (font size, colour); --mq-gap sets the space between repeats.
 */
export function Marquee({ text, className, speed = 70 }: { text: string; className?: string; speed?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current, tr = track.current;
    if (!el || !tr || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let x = 0, dir = -1, boost = 0, last = performance.now(), lastY = scrollY, raf = 0, visible = true;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const half = tr.scrollWidth / 2;
      x += dir * (speed + boost) * dt;
      if (half) { if (x <= -half) x += half; if (x > 0) x -= half; }
      boost *= 0.92;
      tr.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      raf = visible ? requestAnimationFrame(frame) : 0;
    };
    const onScroll = () => {
      const dy = scrollY - lastY;
      lastY = scrollY;
      if (dy) dir = dy > 0 ? -1 : 1;
      boost = Math.min(900, boost + Math.abs(dy) * 6);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    io.observe(el);
    addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("scroll", onScroll); };
  }, [speed]);
  // Two identical halves, each holding the text twice, so one half is always wider than the screen.
  const half = <span className="mq-half"><span>{text}</span><span>{text}</span></span>;
  return (
    <div ref={box} className={className ? `mq ${className}` : "mq"} aria-hidden="true">
      <div ref={track} className="mq-track">{half}{half}</div>
    </div>
  );
}
