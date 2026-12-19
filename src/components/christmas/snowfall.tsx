"use client";

import { useEffect, useRef, useState } from "react";

const FALL_MS = 6000;
const FADE_MS = 1500;

type Flake = { x: number; y: number; r: number; vy: number; vx: number; sway: number; phase: number; o: number };

/**
 * Snow over the homepage for a few seconds after the site loader finishes,
 * then fades out and unmounts. Never takes clicks; skipped under reduced motion.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setLive(false));
      return () => cancelAnimationFrame(id);
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let raf = 0;
    let startAt = 0;
    let last = 0;
    let flakes: Flake[] = [];
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const make = (initial: boolean): Flake => {
      const r = 1 + Math.random() * 3.2;
      return {
        x: Math.random() * w,
        y: initial ? -Math.random() * h : -10,
        r,
        vy: 35 + r * 22 + Math.random() * 25,
        vx: -10 + Math.random() * 20,
        sway: 10 + Math.random() * 25,
        phase: Math.random() * Math.PI * 2,
        o: 0.55 + Math.random() * 0.45,
      };
    };

    const frame = (t: number) => {
      if (!startAt) {
        startAt = t;
        last = t;
      }
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const elapsed = t - startAt;
      const fade = elapsed < FALL_MS ? 1 : Math.max(0, 1 - (elapsed - FALL_MS) / FADE_MS);
      if (fade <= 0) {
        setLive(false);
        return;
      }

      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.phase += dt * 1.4;
        f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;
        if (f.y > h + 10 && elapsed < FALL_MS) Object.assign(f, make(false));
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${f.o * fade})`;
        ctx.shadowColor = "rgba(2,80,110,0.55)";
        ctx.shadowBlur = 4;
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };

    const begin = () => {
      if (raf || startAt) return;
      resize();
      const count = w < 640 ? 70 : 140;
      flakes = Array.from({ length: count }, () => make(true));
      raf = requestAnimationFrame(frame);
    };

    // Start once the full-screen site loader has finished (it fires this event),
    // or after a fallback delay if it already finished / never ran.
    const loaded = document.documentElement.dataset.siteLoaded === "1";
    const fallback = window.setTimeout(begin, loaded ? 0 : 4500);
    const onLoaded = () => begin();
    window.addEventListener("site-loader-done", onLoaded, { once: true });
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
      window.removeEventListener("site-loader-done", onLoaded);
      window.removeEventListener("resize", resize);
    };
  }, []);

  if (!live) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-[45]" />;
}
