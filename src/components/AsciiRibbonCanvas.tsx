"use client";

import React, { useEffect, useRef, useState } from "react";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface AsciiRibbonCanvasProps {
  /** Scroll progress ref in [0, 1] driven by ColumnsShowcaseSection */
  progressRef: React.MutableRefObject<number>;
  /** Canvas background theme for high-contrast Thinker ASCII glyphs */
  theme?: "light" | "dark";
  className?: string;
}

interface RibbonGlyph {
  t: number;
  x: number;
  y: number;
  char: string;
  baseAlpha: number;
  laneFactor: number;
  seed: number;
}

// Exact Thinker ASCII glyph hierarchy (from AsciiCanvas.tsx)
const CORE_CHARS = ["✦", "❖", "✱", "✧", "◇"];
const MID_CHARS = ["⚹", "+", "✱", "•", "◇"];
const EDGE_CHARS = ["·", "•", "+", "⚹", "·"];

function cubicPoint(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number
): number {
  const mt = 1 - t;
  return (
    mt * mt * mt * p0 +
    3 * mt * mt * t * p1 +
    3 * mt * t * t * p2 +
    t * t * t * p3
  );
}

function cubicDeriv(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number
): number {
  const mt = 1 - t;
  return (
    3 * mt * mt * (p1 - p0) +
    6 * mt * t * (p2 - p1) +
    3 * t * t * (p3 - p2)
  );
}

function hash01(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function buildRibbonGlyphs(w: number, h: number): RibbonGlyph[] {
  const isCompact = w < 768;

  // Dynamically span the full height with smooth C1-continuous S-curve loops
  const loopCount = Math.max(3, Math.round(h / (isCompact ? 560 : 720)));
  const segH = h / loopCount;

  const segments: {
    x0: number; y0: number;
    x1: number; y1: number;
    x2: number; y2: number;
    x3: number; y3: number;
  }[] = [];

  for (let i = 0; i < loopCount; i++) {
    const y0 = i * segH;
    const y3 = (i + 1) * segH;
    const goingLeft = i % 2 === 0;
    const xStart = i === 0 ? w * 1.06 : goingLeft ? w * 0.84 : w * 0.16;
    const xEnd = goingLeft ? w * 0.16 : w * 0.84;

    segments.push({
      x0: xStart,
      y0,
      x1: goingLeft ? w * 0.78 : w * 0.22,
      y1: y0 + segH * 0.42,
      x2: goingLeft ? w * 0.22 : w * 0.78,
      y2: y0 + segH * 0.58,
      x3: i === loopCount - 1 ? w * 0.55 : xEnd,
      y3,
    });
  }

  const stepsPerSegment = isCompact ? 70 : 92;
  const halfLanes = isCompact ? 3 : 4;
  const laneSpacing = isCompact ? 8.5 : Math.min(11, Math.max(8, w * 0.0064));

  const glyphs: RibbonGlyph[] = [];
  const totalSteps = segments.length * stepsPerSegment;

  for (let s = 0; s < segments.length; s++) {
    const seg = segments[s];
    for (let i = 0; i < stepsPerSegment; i++) {
      const localT = i / stepsPerSegment;
      const globalT = (s * stepsPerSegment + i) / totalSteps;

      const cx = cubicPoint(seg.x0, seg.x1, seg.x2, seg.x3, localT);
      const cy = cubicPoint(seg.y0, seg.y1, seg.y2, seg.y3, localT);
      const dx = cubicDeriv(seg.x0, seg.x1, seg.x2, seg.x3, localT);
      const dy = cubicDeriv(seg.y0, seg.y1, seg.y2, seg.y3, localT);
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      for (let lane = -halfLanes; lane <= halfLanes; lane++) {
        const absLane = Math.abs(lane);
        const laneFactor = 1 - absLane / (halfLanes + 0.55);
        const seed = hash01(globalT * 1973 + (lane + 10) * 97.3);

        const jitter = (seed - 0.5) * 2.8;
        const offset = lane * laneSpacing + jitter;
        const x = cx + nx * offset;
        const y = cy + ny * offset;

        if (absLane === halfLanes && seed > 0.68) continue;

        const pool =
          absLane <= 1 ? CORE_CHARS : absLane <= 2 ? MID_CHARS : EDGE_CHARS;
        const char = pool[Math.floor(seed * pool.length) % pool.length];
        const baseAlpha =
          absLane === 0
            ? 0.72
            : absLane === 1
            ? 0.58
            : absLane === 2
            ? 0.40
            : absLane === 3
            ? 0.25
            : 0.14;

        glyphs.push({
          t: globalT,
          x,
          y,
          char,
          baseAlpha,
          laneFactor,
          seed,
        });
      }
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

      fontSize = w < 768 ? 9.5 : Math.min(13, Math.max(10, w * 0.0074));
      glyphs = buildRibbonGlyphs(w, h);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (cachedW === 0 || cachedH === 0 || glyphs.length === 0) return;

      const rawP = progressRef.current;
      // Grows smoothly from 0.02 -> 0.94 and retracts cleanly when scrolling up
      const head = Math.max(0, Math.min(1, (rawP - 0.02) / 0.92));

      ctx.clearRect(0, 0, cachedW, cachedH);
      if (head <= 0.004) return;

      ctx.font = `700 ${fontSize}px var(--font-geist-mono), monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const altMode = colorModeRef.current === 1;
      const mainRGB =
        theme === "light"
          ? altMode
            ? "110, 92, 68" // rich warm bronze
            : "20, 19, 20" // crisp obsidian #141314
          : altMode
          ? "255, 255, 255"
          : "230, 212, 190";

      const accentRGB =
        theme === "light"
          ? altMode
            ? "20, 19, 20"
            : "152, 126, 92" // warm metallic ivory-gold accent
          : altMode
          ? "230, 212, 190"
          : "255, 255, 255";

      const timeSec = now * 0.0016;
      const feather = 0.07;

      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        if (g.t > head) break;

        const distFromHead = head - g.t;
        const tipFade = distFromHead < feather ? distFromHead / feather : 1;
        const shimmer = 0.82 + 0.18 * Math.sin(timeSec * 2.2 + g.seed * 18.0 + g.t * 14.0);
        const alpha = g.baseAlpha * tipFade * shimmer;
        if (alpha < 0.02) continue;

        const isHot =
          g.laneFactor > 0.8 &&
          g.seed + Math.sin(timeSec + g.t * 18) * 0.25 > 0.88;
        ctx.fillStyle = `rgba(${isHot ? accentRGB : mainRGB}, ${Math.min(
          0.95,
          isHot ? alpha * 1.3 : alpha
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
