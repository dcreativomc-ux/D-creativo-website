"use client";

import React, { useEffect, useRef, useState } from "react";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface AsciiRibbonCanvasProps {
  /** Scroll progress ref in [0, 1] */
  progressRef: React.MutableRefObject<number>;
  /** Canvas background theme for high-contrast Thinker ASCII glyphs */
  theme?: "light" | "dark";
  className?: string;
}

interface Pt {
  x: number;
  y: number;
}

interface RibbonGlyph {
  t: number;
  x: number;
  y: number;
  char: string;
  baseAlpha: number;
  seed: number;
  isCore: boolean;
}

const CORE_CHARS = ["✦", "❖", "✱", "✧", "◇"];
const SOFT_CHARS = ["⚹", "+", "·", "•", "✧"];

function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Smooth Catmull-Rom interpolation between 4 points.
 * Allows genuine calligraphic loops ("rulos") and asymmetric sweeps across the full canvas!
 */
function catmullRom(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

/**
 * Builds ONE single, thin, truly irregular, non-repeating calligraphic path
 * that sweeps asymmetrically from edge to edge and forms graceful organic loops ("rulos")
 * down the entire height — never duplicating, never breaking, never pinched!
 */
function buildIrregularLoopingPath(w: number, h: number): RibbonGlyph[] {
  const isCompact = w < 768;

  // Hand-tuned asymmetric choreographic anchors (normalized X in [0..1]) combined with gentle loops
  const anchors: Pt[] = [];
  const bandH = isCompact ? 380 : 460;
  const bands = Math.max(4, Math.ceil(h / bandH));

  // Entry sweep starting near top-right/mid-right flowing naturally down
  anchors.push({ x: w * 0.78, y: -60 });
  anchors.push({ x: w * 0.64, y: 40 });

  for (let i = 0; i < bands; i++) {
    const baseY = (i + 0.5) * (h / bands);
    const r1 = hash01(i * 17.3 + 2.1);
    const r2 = hash01(i * 31.7 + 9.4);
    const r3 = hash01(i * 53.1 + 5.7);

    // Choose deliberately irregular horizontal excursions (never mechanical left-right-left!)
    const pattern = i % 5;
    if (pattern === 0) {
      // Sweeping drift toward left margin with a subtle downward curl
      anchors.push({ x: w * (0.12 + r1 * 0.14), y: baseY - bandH * 0.16 });
      // Delicate calligraphic loop ("rulo")
      const lx = w * (0.24 + r2 * 0.12);
      const ly = baseY + bandH * 0.04;
      const lr = isCompact ? 46 : 74;
      anchors.push({ x: lx + lr * 0.6, y: ly - lr * 0.7 });
      anchors.push({ x: lx + lr * 0.85, y: ly + lr * 0.15 });
      anchors.push({ x: lx - lr * 0.1, y: ly + lr * 0.45 });
      anchors.push({ x: lx - lr * 0.65, y: ly - lr * 0.18 });
      anchors.push({ x: w * (0.16 + r3 * 0.16), y: baseY + bandH * 0.34 });
    } else if (pattern === 1) {
      // Long lazy diagonal glide across the canvas toward the right edge
      anchors.push({ x: w * (0.58 + r1 * 0.18), y: baseY - bandH * 0.12 });
      anchors.push({ x: w * (0.86 - r2 * 0.08), y: baseY + bandH * 0.24 });
    } else if (pattern === 2) {
      // Tight expressive loop on the right side before sweeping back through lower-left
      const lx = w * (0.72 + r1 * 0.08);
      const ly = baseY - bandH * 0.06;
      const lr = isCompact ? 42 : 68;
      anchors.push({ x: lx - lr * 0.55, y: ly - lr * 0.5 });
      anchors.push({ x: lx - lr * 0.7, y: ly + lr * 0.35 });
      anchors.push({ x: lx + lr * 0.3, y: ly + lr * 0.55 });
      anchors.push({ x: lx + lr * 0.78, y: ly - lr * 0.15 });
      anchors.push({ x: w * (0.34 + r2 * 0.22), y: baseY + bandH * 0.38 });
    } else if (pattern === 3) {
      // Hug the far left edge, then make a wide unexpected arch across the middle
      anchors.push({ x: w * (0.07 + r1 * 0.08), y: baseY - bandH * 0.18 });
      anchors.push({ x: w * (0.28 + r2 * 0.16), y: baseY + bandH * 0.08 });
      anchors.push({ x: w * (0.82 - r3 * 0.1), y: baseY + bandH * 0.26 });
    } else {
      // Loose organic S-loop near center-right drifting toward left bottom
      const lx = w * (0.46 + (r1 - 0.5) * 0.24);
      const ly = baseY;
      const lr = isCompact ? 44 : 70;
      anchors.push({ x: lx + lr * 0.7, y: ly - lr * 0.55 });
      anchors.push({ x: lx + lr * 0.15, y: ly - lr * 0.9 });
      anchors.push({ x: lx - lr * 0.65, y: ly - lr * 0.25 });
      anchors.push({ x: lx - lr * 0.2, y: ly + lr * 0.55 });
      anchors.push({ x: w * (0.76 - r2 * 0.18), y: baseY + bandH * 0.38 });
    }
  }

  // Exit gracefully past bottom
  anchors.push({ x: w * 0.54, y: h + 80 });
  anchors.push({ x: w * 0.68, y: h + 160 });

  // 1. Oversample Catmull-Rom spline and re-sample strictly by constant arc-length
  const densePts: { x: number; y: number; s: number }[] = [];
  let accum = 0;
  const subSteps = 32;

  for (let i = 1; i < anchors.length - 2; i++) {
    for (let j = 0; j < subSteps; j++) {
      const p = catmullRom(anchors[i - 1], anchors[i], anchors[i + 1], anchors[i + 2], j / subSteps);
      if (densePts.length > 0) {
        accum += Math.hypot(p.x - densePts[densePts.length - 1].x, p.y - densePts[densePts.length - 1].y);
      }
      densePts.push({ x: p.x, y: p.y, s: accum });
    }
  }

  const totalLen = Math.max(1, accum);
  const stepDist = isCompact ? 11.5 : 13.5;
  const sampleCount = Math.floor(totalLen / stepDist);

  const glyphs: RibbonGlyph[] = [];
  let cursor = 0;

  for (let i = 0; i <= sampleCount; i++) {
    const targetS = (i / sampleCount) * totalLen;
    while (cursor < densePts.length - 2 && densePts[cursor + 1].s < targetS) {
      cursor++;
    }

    const p0 = densePts[cursor];
    const p1 = densePts[cursor + 1];
    const segLen = Math.max(0.0001, p1.s - p0.s);
    const u = (targetS - p0.s) / segLen;

    const cx = p0.x + (p1.x - p0.x) * u;
    const cy = p0.y + (p1.y - p0.y) * u;

    // Skip far off-canvas points cleanly
    if (cy < -30 || cy > h + 30) continue;

    const tx = p1.x - p0.x;
    const ty = p1.y - p0.y;
    const tLen = Math.hypot(tx, ty) || 1;
    const nx = -ty / tLen;
    const ny = tx / tLen;

    const t = targetS / totalLen;
    const seedCore = hash01(i * 19.37 + 4.1);

    // SINGLE delicate spine (1 glyph wide always, tiny irregular breathing sparks at max ±7px so loops NEVER pinch!)
    const coreChar = CORE_CHARS[Math.floor(seedCore * CORE_CHARS.length) % CORE_CHARS.length];
    glyphs.push({
      t,
      x: cx + nx * (seedCore - 0.5) * 1.8,
      y: cy + ny * (seedCore - 0.5) * 1.8,
      char: coreChar,
      baseAlpha: 0.78 + seedCore * 0.16,
      seed: seedCore,
      isCore: true,
    });

    // Subtle organic single-side dust/spark variation along the single line (keeps it thin & handmade)
    const dustSeed = hash01(i * 47.9 + 11.3);
    if (dustSeed > 0.38) {
      const side = dustSeed > 0.69 ? 1 : -1;
      const offset = (isCompact ? 6.5 : 8.5) * (0.7 + dustSeed * 0.55);
      glyphs.push({
        t,
        x: cx + nx * side * offset,
        y: cy + ny * side * offset,
        char: SOFT_CHARS[Math.floor(dustSeed * SOFT_CHARS.length) % SOFT_CHARS.length],
        baseAlpha: 0.28 + dustSeed * 0.25,
        seed: dustSeed,
        isCore: false,
      });
    }
  }

  return glyphs;
}

export default function AsciiRibbonCanvas({
  progressRef,
  theme = "light",
  className = "",
}: AsciiRibbonCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const { colorMode } = useColorPalette();
  const colorModeRef = useRef(colorMode);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let cachedW = 0;
    let cachedH = 0;
    let glyphs: RibbonGlyph[] = [];
    let fontSize = 11;

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (w <= 0 || h <= 0) return;
      if (w === cachedW && h === cachedH) return;

      cachedW = w;
      cachedH = h;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fontSize = w < 768 ? 9.5 : Math.min(12.5, Math.max(10, w * 0.0072));
      glyphs = buildIrregularLoopingPath(w, h);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (cachedW === 0 || cachedH === 0 || glyphs.length === 0) return;

      const head = Math.max(0.12, Math.min(1, progressRef.current));

      ctx.clearRect(0, 0, cachedW, cachedH);

      ctx.font = `500 ${fontSize}px var(--font-dm-mono), monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const altMode = colorModeRef.current === 1;
      const mainRGB =
        theme === "light"
          ? altMode
            ? "110, 92, 68"
            : "20, 19, 20"
          : altMode
          ? "255, 255, 255"
          : "230, 212, 190";

      const accentRGB =
        theme === "light"
          ? altMode
            ? "20, 19, 20"
            : "152, 126, 92"
          : altMode
          ? "230, 212, 190"
          : "255, 255, 255";

      const timeSec = now * 0.0014;
      const feather = 0.06;

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        if (g.t > head) break;

        const distFromHead = head - g.t;
        const tipFade = distFromHead < feather ? distFromHead / feather : 1;
        const shimmer = 0.86 + 0.14 * Math.sin(timeSec * 2.0 + g.seed * 16.0 + g.t * 10.0);
        const alpha = g.baseAlpha * tipFade * shimmer;
        if (alpha < 0.02) continue;

        const isHot = g.isCore && g.seed + Math.sin(timeSec + g.t * 14) * 0.25 > 0.9;
        ctx.fillStyle = `rgba(${isHot ? accentRGB : mainRGB}, ${Math.min(
          0.95,
          isHot ? alpha * 1.15 : alpha
        ).toFixed(3)})`;
        ctx.fillText(g.char, g.x, g.y);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isVisible, progressRef, theme]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
