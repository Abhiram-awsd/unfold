"use client";

import { useEffect, useRef } from "react";
import "./tile-banner.css";

/**
 * A cover image drawn as a grid of small rounded tiles, like a contribution graph.
 * Each tile takes the average colour of its patch of the photo. Tiles near the cursor grow and brighten,
 * a click or tap sends a ripple, and a few tiles twinkle now and then.
 * Without a photo (or if it can't be read) it draws a contribution-graph pattern in the accent: decorative, not data.
 *
 * Colours come from CSS on the element, so any template can theme it:
 *   --tb-accent  the pattern's strongest colour (default: currentColor)
 *   --tb-ground  the pattern's empty tile (default: a light grey)
 *   --tb-radius  corner radius of the banner (default: 14px)
 * Reduced-motion users get a still mosaic. It pauses off screen and in background tabs.
 */
export function TileBanner({ src, label, cell = 11, className }: { src: string | null; label: string; cell?: number; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current, cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    let cols = 0, rows = 0, size = cell, W = 0, H = 0, raf = 0, born = 0, frameNo = 0, visible = true, alive = true;
    let colors: Uint8ClampedArray = new Uint8ClampedArray(0);
    let lift = new Float32Array(0), phase = new Float32Array(0);
    let photo: HTMLImageElement | null = null;
    let ptr: { x: number; y: number } | null = null;
    const ripples: Array<{ x: number; y: number; t: number }> = [];

    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    probe.canvas.width = probe.canvas.height = 1;
    const rgb = (css: string, fallback: [number, number, number]): [number, number, number] => {
      if (!css.trim()) return fallback;
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = "#010203";
      probe.fillStyle = css.trim();
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      return d[0] === 1 && d[1] === 2 && d[2] === 3 ? fallback : [d[0], d[1], d[2]];
    };

    const pattern = () => {
      const cs = getComputedStyle(el);
      const accent = rgb(cs.getPropertyValue("--tb-accent") || cs.color, [20, 20, 20]);
      const ground = rgb(cs.getPropertyValue("--tb-ground"), [232, 232, 228]);
      const levels = [0, 0.28, 0.5, 0.74, 1].map(k => ground.map((g, j) => Math.round(g + (accent[j] - g) * k)));
      const out = new Uint8ClampedArray(cols * rows * 3);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const n = (Math.sin(x * 0.315 + y * 0.15) + Math.sin(x * 0.08 - y * 0.55 + 2) + Math.sin((x * 0.35 + y * 0.5) * 0.41 + 5)) / 3
          + (((x * 31 + y * 17) % 13) / 13 - 0.5) * 0.6;
        const c = levels[Math.max(0, Math.min(4, Math.floor((n + 0.55) * 3.2)))];
        out.set(c, (y * cols + x) * 3);
      }
      return out;
    };

    const fromPhoto = (img: HTMLImageElement): Uint8ClampedArray | null => {
      try {
        const small = document.createElement("canvas");
        small.width = cols; small.height = rows;
        const s = small.getContext("2d", { willReadFrequently: true })!;
        // Crop to cover the banner, then downscale: each tile becomes its patch's average colour.
        const scale = Math.max(cols / img.naturalWidth, rows / img.naturalHeight);
        const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
        s.imageSmoothingQuality = "high";
        s.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
        const d = s.getImageData(0, 0, cols, rows).data, out = new Uint8ClampedArray(cols * rows * 3);
        for (let i = 0; i < cols * rows; i++) out.set([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], i * 3);
        return out;
      } catch {
        return null; // a cross-origin image without CORS can't be read: fall back to the pattern
      }
    };

    const build = () => {
      const r = el.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height;
      if (!W || !H) return;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      size = W < 600 ? Math.max(7, cell - 2) : cell;
      cols = Math.ceil(W / size); rows = Math.ceil(H / size);
      lift = new Float32Array(cols * rows);
      phase = Float32Array.from({ length: cols * rows }, (_, i) => (((i * 7919) % 997) / 997) * 6.283);
      colors = (photo && fromPhoto(photo)) || pattern();
      born = performance.now();
      kick();
    };

    const draw = (now: number) => {
      raf = 0;
      if (!alive || !cols) return;
      const age = now - born, settling = age < 1600 || !!ptr || ripples.length > 0;
      frameNo++;
      // When nothing is moving, only the twinkle runs: redraw at a third of the frame rate to save power.
      if (!settling && !still && frameNo % 3 && lift.every(v => v < 0.002)) { schedule(); return; }
      for (let i = ripples.length - 1; i >= 0; i--) if (now - ripples[i].t > 1600) ripples.splice(i, 1);
      ctx.clearRect(0, 0, W, H);
      const t = now / 1000, R = 5;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        let target = 0;
        if (ptr) { const d = Math.hypot(x - ptr.x, y - ptr.y); if (d < R) target = (1 - d / R) ** 1.6; }
        for (const rp of ripples) {
          const k = (now - rp.t) / 1600, d = Math.hypot(x - rp.x, y - rp.y), rad = k * 60;
          target = Math.max(target, Math.exp(-((d - rad) ** 2) / 3) * (1 - k));
        }
        lift[i] += (target - lift[i]) * 0.16;
        const l = Math.min(1, lift[i] + (still ? 0 : Math.max(0, Math.sin(t * 0.7 + phase[i])) ** 24 * 0.35));
        const appear = still ? 1 : Math.max(0, Math.min(1, (age - (x + y) * 9) / 380));
        if (appear <= 0) continue;
        const s = size * (0.74 + 0.24 * l) * (0.6 + 0.4 * appear), off = (size - s) / 2, k = 0.22 * l;
        const r = colors[i * 3], g = colors[i * 3 + 1], b = colors[i * 3 + 2];
        ctx.globalAlpha = appear;
        ctx.fillStyle = `rgb(${r + (255 - r) * k},${g + (255 - g) * k},${b + (255 - b) * k})`;
        ctx.beginPath();
        ctx.roundRect(x * size + off, y * size + off - l * 1.2, s, s, Math.max(1.5, s * 0.22));
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      el.dataset.ready = "";
      schedule();
    };
    const schedule = () => { if (!still && visible && !document.hidden && !raf) raf = requestAnimationFrame(draw); };
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };

    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) / size - 0.5, y: (e.clientY - r.top) / size - 0.5 }; };
    const onMove = (e: PointerEvent) => { if (e.pointerType === "mouse") { ptr = at(e); kick(); } };
    const onLeave = () => { ptr = null; };
    const onDown = (e: PointerEvent) => { if (!still) { ripples.push({ ...at(e), t: performance.now() }); kick(); } };
    if (fine) { el.addEventListener("pointermove", onMove); el.addEventListener("pointerleave", onLeave); }
    el.addEventListener("pointerdown", onDown);
    const onVis = () => kick();
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); });
    io.observe(el);
    const ro = new ResizeObserver(build);
    ro.observe(el);
    // Light/dark or accent changes (the editor preview) repaint the pattern.
    const theme = el.closest("[data-mode]");
    const mo = theme ? new MutationObserver(build) : null;
    if (theme && mo) mo.observe(theme, { attributes: true, attributeFilter: ["data-mode", "style"] });

    if (src) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => { if (alive) { photo = img; build(); } };
      img.src = src;
    }
    build();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect(); mo?.disconnect();
      el.removeEventListener("pointermove", onMove); el.removeEventListener("pointerleave", onLeave); el.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [src, cell]);

  return (
    <div ref={host} className={className ? `tb ${className}` : "tb"} role="img" aria-label={label}>
      <canvas ref={canvas} />
      {/* eslint-disable-next-line @next/next/no-img-element -- shown only without JavaScript */}
      {src && <noscript><img className="tb-fallback" src={src} alt="" /></noscript>}
    </div>
  );
}
