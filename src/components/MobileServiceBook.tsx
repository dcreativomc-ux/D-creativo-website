"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

export interface BookServicePage {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  image: string;
}

interface MobileServiceBookProps {
  pages: BookServicePage[];
  lang: "es" | "en";
  onOpenService: (id: string) => void;
}

type Vec2 = { x: number; y: number };

function clipPolygonHalfPlane(
  poly: Vec2[],
  M: Vec2,
  n: Vec2,
  keepNegative: boolean
): Vec2[] {
  if (poly.length === 0) return [];
  const out: Vec2[] = [];
  const sign = keepNegative ? -1 : 1;
  const evalSide = (p: Vec2) => ((p.x - M.x) * n.x + (p.y - M.y) * n.y) * sign;

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = evalSide(a);
    const db = evalSide(b);
    const aIn = da >= -1e-6;
    const bIn = db >= -1e-6;

    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    } else if (!aIn && bIn) {
      const t = da / (da - db);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      out.push(b);
    }
  }
  return out;
}

function reflectPoint(P: Vec2, M: Vec2, n: Vec2): Vec2 {
  const d = (P.x - M.x) * n.x + (P.y - M.y) * n.y;
  return { x: P.x - 2 * d * n.x, y: P.y - 2 * d * n.y };
}

function drawServicePage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  page: BookServicePage,
  w: number,
  h: number,
  ctaLabel: string
) {
  // Background base
  ctx.fillStyle = "#141314";
  ctx.fillRect(0, 0, w, h);

  // Full-bleed cover photography
  if (img && img.complete && img.naturalWidth > 0) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = w / h;
    let dw = w;
    let dh = h;
    let dx = 0;
    let dy = 0;
    if (imgRatio > boxRatio) {
      dh = h;
      dw = h * imgRatio;
      dx = (w - dw) / 2;
    } else {
      dw = w;
      dh = w / imgRatio;
      dy = (h - dh) / 2;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // Editorial bottom scrim matching desktop cards
  const scrim = ctx.createLinearGradient(0, 0, 0, h);
  scrim.addColorStop(0, "rgba(20,19,20,0.22)");
  scrim.addColorStop(0.48, "rgba(20,19,20,0.34)");
  scrim.addColorStop(1, "rgba(20,19,20,0.96)");
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, w, h);

  const rootStyle = typeof document !== "undefined" ? getComputedStyle(document.documentElement) : null;
  const sansFamily = rootStyle?.getPropertyValue("--font-dm-sans").trim() || "sans-serif";
  const monoFamily = rootStyle?.getPropertyValue("--font-dm-mono").trim() || "monospace";

  // Top-left 90° obsidian index tag
  ctx.fillStyle = "rgba(20,19,20,0.82)";
  ctx.fillRect(16, 16, 40, 26);
  ctx.font = `500 11px ${monoFamily}, monospace`;
  ctx.fillStyle = "#e6d4be";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(page.index, 36, 29);

  // Bottom typography (title + subtitle + CTA underline)
  const padX = 20;
  const maxTextW = w - padX * 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Wrap title up to 2 lines cleanly
  ctx.font = `700 22px ${sansFamily}, sans-serif`;
  const words = page.title.toUpperCase().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxTextW && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const ctaY = h - 22;
  const subY = ctaY - 26;
  const titleBaseY = subY - 18 - (lines.length - 1) * 25;

  ctx.fillStyle = "#ffffff";
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, padX, titleBaseY + idx * 25);
  });

  ctx.font = `400 10.5px ${monoFamily}, monospace`;
  ctx.fillStyle = "rgba(255,255,255,0.84)";
  ctx.fillText(page.subtitle.toUpperCase(), padX, subY);

  ctx.font = `500 10.5px ${monoFamily}, monospace`;
  ctx.fillStyle = "#e6d4be";
  const ctaUpper = ctaLabel.toUpperCase();
  ctx.fillText(ctaUpper, padX, ctaY);
  const ctaW = ctx.measureText(ctaUpper).width;
  ctx.fillRect(padX, ctaY + 4, ctaW, 1);

  // Subtle book spine crease on left edge
  const spine = ctx.createLinearGradient(0, 0, 14, 0);
  spine.addColorStop(0, "rgba(0,0,0,0.45)");
  spine.addColorStop(0.5, "rgba(255,255,255,0.08)");
  spine.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = spine;
  ctx.fillRect(0, 0, 14, h);
}

/**
 * Interactive mobile service book with 60fps physical corner-peel page-turn animation
 * (same Sutherland-Hodgman geometry as PageCurlLightbox).
 */
export default function MobileServiceBook({
  pages,
  lang,
  onOpenService,
}: MobileServiceBookProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [activeIdx, setActiveIdx] = useState(0);
  const [readyCount, setReadyCount] = useState(0);

  const pointerDownInfoRef = useRef<{ x: number; y: number; moved: boolean }>({
    x: 0,
    y: 0,
    moved: false,
  });

  const stateRef = useRef<{
    fromIdx: number;
    toIdx: number;
    dir: 1 | -1;
    corner: Vec2;
    drag: Vec2;
    animating: boolean;
    dragging: boolean;
    animStart: number;
    animDuration: number;
    snapBack: boolean;
    w: number;
    h: number;
  }>({
    fromIdx: 0,
    toIdx: 0,
    dir: 1,
    corner: { x: 1, y: 1 },
    drag: { x: 1, y: 1 },
    animating: false,
    dragging: false,
    animStart: 0,
    animDuration: 760,
    snapBack: false,
    w: 340,
    h: 430,
  });

  const ctaLabel = lang === "es" ? "Ver servicio +" : "View service +";

  // Preload all 5 service images
  useEffect(() => {
    let cancelled = false;
    pages.forEach((p) => {
      if (loadedImagesRef.current.has(p.image)) return;
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        if (!cancelled) setReadyCount((c) => c + 1);
      };
      img.src = p.image;
      loadedImagesRef.current.set(p.image, img);
    });
    return () => {
      cancelled = true;
    };
  }, [pages]);

  const drawFrame = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const st = stateRef.current;
      ctx.clearRect(0, 0, w, h);

      const fromPage = pages[st.fromIdx];
      const toPage = pages[st.toIdx];
      const fromImg = loadedImagesRef.current.get(fromPage.image);
      const toImg = loadedImagesRef.current.get(toPage.image);

      if (!st.animating && !st.dragging) {
        drawServicePage(ctx, fromImg, fromPage, w, h, ctaLabel);

        // Tactile ivory dog-ear corner hint on bottom-right
        const hintGrad = ctx.createLinearGradient(w - 46, h - 46, w, h);
        hintGrad.addColorStop(0, "rgba(230,212,190,0)");
        hintGrad.addColorStop(1, "rgba(230,212,190,0.34)");
        ctx.fillStyle = hintGrad;
        ctx.beginPath();
        ctx.moveTo(w, h - 42);
        ctx.lineTo(w - 42, h);
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        return;
      }

      const C = st.corner;
      const A = st.drag;
      const dx = C.x - A.x;
      const dy = C.y - A.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 2) {
        drawServicePage(ctx, fromImg, fromPage, w, h, ctaLabel);
        return;
      }

      const n: Vec2 = { x: dx / dist, y: dy / dist };
      const M: Vec2 = { x: (C.x + A.x) / 2, y: (C.y + A.y) / 2 };

      const pageRect: Vec2[] = [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h },
      ];

      const keptPoly = clipPolygonHalfPlane(pageRect, M, n, true);
      const peeledPoly = clipPolygonHalfPlane(pageRect, M, n, false);
      const curledFlapPoly = peeledPoly.map((p) => reflectPoint(p, M, n));

      // 1. Underlying next page
      drawServicePage(ctx, toImg, toPage, w, h, ctaLabel);

      // 2. Cast shadow onto underlying page
      if (peeledPoly.length >= 3) {
        ctx.save();
        ctx.beginPath();
        peeledPoly.forEach((p, idx) =>
          idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
        );
        ctx.closePath();
        ctx.clip();

        const shadowLen = Math.min(w * 0.3, dist * 0.36 + 22);
        const underGrad = ctx.createLinearGradient(
          M.x,
          M.y,
          M.x + n.x * shadowLen,
          M.y + n.y * shadowLen
        );
        underGrad.addColorStop(0, "rgba(0,0,0,0.58)");
        underGrad.addColorStop(0.45, "rgba(0,0,0,0.22)");
        underGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = underGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 3. Kept portion of current page
      if (keptPoly.length >= 3) {
        ctx.save();
        ctx.beginPath();
        keptPoly.forEach((p, idx) =>
          idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
        );
        ctx.closePath();
        ctx.clip();

        drawServicePage(ctx, fromImg, fromPage, w, h, ctaLabel);

        const backShadowLen = Math.min(w * 0.24, dist * 0.28 + 16);
        const keptGrad = ctx.createLinearGradient(
          M.x,
          M.y,
          M.x - n.x * backShadowLen,
          M.y - n.y * backShadowLen
        );
        keptGrad.addColorStop(0, "rgba(0,0,0,0.34)");
        keptGrad.addColorStop(0.5, "rgba(0,0,0,0.10)");
        keptGrad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = keptGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // 4. Curled back-of-page flap with warm editorial paper sheen
      if (curledFlapPoly.length >= 3) {
        ctx.save();
        ctx.beginPath();
        curledFlapPoly.forEach((p, idx) =>
          idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
        );
        ctx.closePath();
        ctx.clip();

        const a11 = 1 - 2 * n.x * n.x;
        const a12 = -2 * n.x * n.y;
        const a22 = 1 - 2 * n.y * n.y;
        const tx = M.x - (a11 * M.x + a12 * M.y);
        const ty = M.y - (a12 * M.x + a22 * M.y);

        ctx.save();
        ctx.transform(a11, a12, a12, a22, tx, ty);
        drawServicePage(ctx, fromImg, fromPage, w, h, ctaLabel);
        ctx.restore();

        ctx.fillStyle = "rgba(244, 243, 239, 0.56)";
        ctx.fillRect(0, 0, w, h);

        const curlDepth = Math.min(w * 0.36, dist * 0.48);
        const sheenGrad = ctx.createLinearGradient(
          M.x,
          M.y,
          M.x - n.x * curlDepth,
          M.y - n.y * curlDepth
        );
        sheenGrad.addColorStop(0, "rgba(20,19,20,0.32)");
        sheenGrad.addColorStop(0.16, "rgba(255,255,255,0.52)");
        sheenGrad.addColorStop(0.45, "rgba(230,212,190,0.22)");
        sheenGrad.addColorStop(1, "rgba(20,19,20,0.22)");
        ctx.fillStyle = sheenGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.restore();
      }
    },
    [pages, ctaLabel]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stateRef.current.w = w;
      stateRef.current.h = h;
    };

    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    const tick = (now: number) => {
      const st = stateRef.current;
      const { w, h } = st;

      if (st.animating) {
        const raw = Math.min(1, (now - st.animStart) / st.animDuration);
        const t =
          raw < 0.5
            ? 4 * raw * raw * raw
            : 1 - Math.pow(-2 * raw + 2, 3) / 2;

        if (st.snapBack) {
          st.drag = {
            x: st.drag.x + (st.corner.x - st.drag.x) * 0.22,
            y: st.drag.y + (st.corner.y - st.drag.y) * 0.22,
          };
          if (Math.hypot(st.drag.x - st.corner.x, st.drag.y - st.corner.y) < 2) {
            st.animating = false;
            st.snapBack = false;
          }
        } else {
          const cornerX = st.dir === 1 ? w : 0;
          const cornerY = h;
          st.corner = { x: cornerX, y: cornerY };

          const endX = st.dir === 1 ? -w * 1.05 : w * 2.05;
          const lift = Math.sin(t * Math.PI) * h * 0.34;
          st.drag = {
            x: cornerX + (endX - cornerX) * t,
            y: cornerY - lift - t * h * 0.08,
          };

          if (raw >= 1) {
            st.fromIdx = st.toIdx;
            st.animating = false;
          }
        }
      }

      drawFrame(ctx, w, h);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [drawFrame, readyCount]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    pointerDownInfoRef.current = { x, y, moved: false };
    const st = stateRef.current;

    const fromRight = x > rect.width * 0.42;
    const dir: 1 | -1 = fromRight ? 1 : -1;
    const baseIdx = st.animating ? st.toIdx : activeIdx;
    const nextIdx = (baseIdx + dir + pages.length) % pages.length;

    st.fromIdx = baseIdx;
    st.toIdx = nextIdx;
    st.dir = dir;
    st.corner = { x: fromRight ? rect.width : 0, y: rect.height };
    st.drag = { x: st.corner.x, y: st.corner.y };
    st.dragging = true;
    st.animating = false;
    st.snapBack = false;
    canvas.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.dragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (
      Math.hypot(
        x - pointerDownInfoRef.current.x,
        y - pointerDownInfoRef.current.y
      ) > 10
    ) {
      pointerDownInfoRef.current.moved = true;
      st.drag = { x, y };
    }
  };

  const handlePointerUp = () => {
    const st = stateRef.current;
    if (!st.dragging) return;
    st.dragging = false;

    // Clean tap without drag -> open the current service!
    if (!pointerDownInfoRef.current.moved) {
      st.animating = false;
      onOpenService(pages[activeIdx].id);
      return;
    }

    const travel = Math.abs(st.drag.x - st.corner.x);
    if (travel > st.w * 0.18) {
      st.animating = true;
      st.snapBack = false;
      st.animStart = performance.now();
      st.animDuration = 480;
      setActiveIdx(st.toIdx);
    } else {
      st.animating = true;
      st.snapBack = true;
      st.animStart = performance.now();
      st.animDuration = 320;
    }
  };

  const currentService = pages[activeIdx];

  return (
    <div className="flex flex-col items-center w-full max-w-[400px] mx-auto select-none">
      {/* Book stack depth wrapper */}
      <div className="relative w-full aspect-[4/5] shadow-[0_24px_55px_rgba(0,0,0,0.28)]">
        {/* Stacked paper edges on right side for authentic book thickness */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-1.5 top-2 bottom-2 w-1.5 bg-[#e5e2db] border-y border-r border-black/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-3 top-3.5 bottom-3.5 w-1.5 bg-[#d9d5cc] border-y border-r border-black/15"
        />

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={currentService.title}
          className="relative z-10 block h-full w-full touch-pan-y cursor-grab active:cursor-grabbing"
        />
      </div>

      {/* Subtle editorial swipe cue only (no 01/05 bar or extra buttons) */}
      <p className="mt-6 font-mono text-[10px] tracking-[0.22em] uppercase text-[#665a48] text-center">
        {lang === "es" ? "← DESLIZA LA PÁGINA PARA EXPLORAR →" : "← PEEL THE PAGE TO EXPLORE →"}
      </p>
    </div>
  );
}
