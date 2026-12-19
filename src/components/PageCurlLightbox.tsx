"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

interface PageCurlLightboxProps {
  images: string[];
  currentIndex: number;
  title: string;
  lang: "es" | "en";
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

type Vec2 = { x: number; y: number };

/** Clip a convex polygon against the half-plane (P - M) · n <= 0 (when keepNegative=true) or >= 0 */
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

/** Reflect a point P across the crease line passing through M with unit normal n */
function reflectPoint(P: Vec2, M: Vec2, n: Vec2): Vec2 {
  const d = (P.x - M.x) * n.x + (P.y - M.y) * n.y;
  return { x: P.x - 2 * d * n.x, y: P.y - 2 * d * n.y };
}

/** Draw an image with object-cover framing inside (0, 0, w, h) */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number
) {
  if (!img.complete || img.naturalWidth === 0) return;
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

/**
 * Self-contained, zero-dependency physical book page-curl lightbox.
 * Implements exact perpendicular-bisector corner-peel geometry (Sutherland–Hodgman clipping +
 * reflected back-of-page texture + cylindrical paper highlight + cast shadow) at 60fps.
 */
export default function PageCurlLightbox({
  images,
  currentIndex,
  title,
  lang,
  onChangeIndex,
  onClose,
}: PageCurlLightboxProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [readyCount, setReadyCount] = useState(0);

  // Active curl animation / interactive drag state
  const stateRef = useRef<{
    fromIdx: number;
    toIdx: number;
    dir: 1 | -1; // 1 = peel from bottom-right (next), -1 = peel from bottom-left (prev)
    corner: Vec2;
    drag: Vec2;
    animating: boolean;
    dragging: boolean;
    progress: number;
    animStart: number;
    animDuration: number;
    snapBack: boolean;
    w: number;
    h: number;
  }>({
    fromIdx: currentIndex,
    toIdx: currentIndex,
    dir: 1,
    corner: { x: 1, y: 1 },
    drag: { x: 1, y: 1 },
    animating: false,
    dragging: false,
    progress: 0,
    animStart: 0,
    animDuration: 780,
    snapBack: false,
    w: 800,
    h: 560,
  });

  // Preload all gallery images cleanly
  useEffect(() => {
    let cancelled = false;
    images.forEach((src) => {
      if (loadedImagesRef.current.has(src)) return;
      const img = new window.Image();
      img.decoding = "async";
      img.onload = () => {
        if (!cancelled) setReadyCount((c) => c + 1);
      };
      img.src = src;
      loadedImagesRef.current.set(src, img);
    });
    return () => {
      cancelled = true;
    };
  }, [images]);

  // Sync external currentIndex changes if not currently animating
  useEffect(() => {
    if (!stateRef.current.animating && !stateRef.current.dragging) {
      stateRef.current.fromIdx = currentIndex;
      stateRef.current.toIdx = currentIndex;
    }
  }, [currentIndex]);

  const startTurn = useCallback(
    (dir: 1 | -1) => {
      if (images.length <= 1) return;
      const st = stateRef.current;
      // If already turning, finish previous turn cleanly first
      const baseIdx = st.animating ? st.toIdx : currentIndex;
      const nextIdx = (baseIdx + dir + images.length) % images.length;
      st.fromIdx = baseIdx;
      st.toIdx = nextIdx;
      st.dir = dir;
      st.animating = true;
      st.dragging = false;
      st.snapBack = false;
      st.progress = 0;
      st.animStart = performance.now();
      st.animDuration = 820;
      onChangeIndex(nextIdx);
    },
    [currentIndex, images.length, onChangeIndex]
  );

  // Lock background page scroll while lightbox is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  // Keyboard shortcuts: Escape, ArrowLeft, ArrowRight
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") startTurn(1);
      else if (e.key === "ArrowLeft") startTurn(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, startTurn]);

  // Render a single frame of the physical corner-peel page curl
  const drawFrame = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      const st = stateRef.current;
      ctx.clearRect(0, 0, w, h);

      const fromImg = loadedImagesRef.current.get(images[st.fromIdx]);
      const toImg = loadedImagesRef.current.get(images[st.toIdx]);

      // Idle flat page with crisp subtle paper border
      if (!st.animating && !st.dragging) {
        if (fromImg) {
          drawImageCover(ctx, fromImg, w, h);
        }
        // Subtle hint dog-ear highlight on bottom-right corner when multiple images exist
        if (images.length > 1) {
          const hintGrad = ctx.createLinearGradient(w - 46, h - 46, w, h);
          hintGrad.addColorStop(0, "rgba(255,255,255,0)");
          hintGrad.addColorStop(1, "rgba(230,212,190,0.22)");
          ctx.fillStyle = hintGrad;
          ctx.beginPath();
          ctx.moveTo(w, h - 42);
          ctx.lineTo(w - 42, h);
          ctx.lineTo(w, h);
          ctx.closePath();
          ctx.fill();
        }
        return;
      }

      const C = st.corner;
      const A = st.drag;
      const dx = C.x - A.x;
      const dy = C.y - A.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 2) {
        if (fromImg) drawImageCover(ctx, fromImg, w, h);
        return;
      }

      // Unit normal pointing from kept page toward peeled corner C
      const n: Vec2 = { x: dx / dist, y: dy / dist };
      // Midpoint of C -> A defines the perpendicular fold axis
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

      // 1. Draw the NEXT (underlying) page revealed underneath the peeled corner
      if (toImg) {
        drawImageCover(ctx, toImg, w, h);
      } else {
        ctx.fillStyle = "#191819";
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Soft cast shadow falling from the lifting page onto the underlying next page
      if (peeledPoly.length >= 3) {
        ctx.save();
        ctx.beginPath();
        peeledPoly.forEach((p, idx) =>
          idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
        );
        ctx.closePath();
        ctx.clip();

        const shadowLen = Math.min(w * 0.28, dist * 0.35 + 24);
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

      // 3. Draw the KEPT (still flat) portion of the current page
      if (keptPoly.length >= 3) {
        ctx.save();
        ctx.beginPath();
        keptPoly.forEach((p, idx) =>
          idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
        );
        ctx.closePath();
        ctx.clip();

        if (fromImg) {
          drawImageCover(ctx, fromImg, w, h);
        }

        // Subtle shadow cast by the curled flap onto the flat part of the page
        const backShadowLen = Math.min(w * 0.22, dist * 0.28 + 18);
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

      // 4. Draw the CURLED BACK-OF-PAGE FLAP with mirrored image + cylindrical specular sheen!
      if (curledFlapPoly.length >= 3) {
        ctx.save();
        ctx.beginPath();
        curledFlapPoly.forEach((p, idx) =>
          idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
        );
        ctx.closePath();
        ctx.clip();

        // Exact 2D Householder reflection transform across the crease line (M, n)
        const a11 = 1 - 2 * n.x * n.x;
        const a12 = -2 * n.x * n.y;
        const a22 = 1 - 2 * n.y * n.y;
        const tx = M.x - (a11 * M.x + a12 * M.y);
        const ty = M.y - (a12 * M.x + a22 * M.y);

        ctx.save();
        ctx.transform(a11, a12, a12, a22, tx, ty);
        if (fromImg) {
          drawImageCover(ctx, fromImg, w, h);
        }
        ctx.restore();

        // Warm editorial paper backing tint so the curled underside feels tactile like magazine paper
        ctx.fillStyle = "rgba(244, 243, 239, 0.52)";
        ctx.fillRect(0, 0, w, h);

        // Cylindrical paper highlight & curve shading along the fold
        const curlDepth = Math.min(w * 0.36, dist * 0.48);
        const sheenGrad = ctx.createLinearGradient(
          M.x,
          M.y,
          M.x - n.x * curlDepth,
          M.y - n.y * curlDepth
        );
        sheenGrad.addColorStop(0, "rgba(20,19,20,0.32)");
        sheenGrad.addColorStop(0.16, "rgba(255,255,255,0.48)");
        sheenGrad.addColorStop(0.45, "rgba(230,212,190,0.18)");
        sheenGrad.addColorStop(1, "rgba(20,19,20,0.22)");
        ctx.fillStyle = sheenGrad;
        ctx.fillRect(0, 0, w, h);

        ctx.restore();
      }
    },
    [images]
  );

  // Main 60fps animation & resize loop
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
        // Smooth editorial ease-in-out curve
        const t =
          raw < 0.5
            ? 4 * raw * raw * raw
            : 1 - Math.pow(-2 * raw + 2, 3) / 2;

        if (st.snapBack) {
          // Spring corner gently back to rest
          const startX = st.drag.x;
          const startY = st.drag.y;
          st.drag = {
            x: startX + (st.corner.x - startX) * 0.22,
            y: startY + (st.corner.y - startY) * 0.22,
          };
          if (Math.hypot(st.drag.x - st.corner.x, st.drag.y - st.corner.y) < 2) {
            st.animating = false;
            st.snapBack = false;
          }
        } else {
          // Natural curved arc peeling from bottom-right (dir=1) or bottom-left (dir=-1)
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

  // Interactive corner drag (mouse + touch) so the user can literally peel a corner by hand!
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (images.length <= 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const st = stateRef.current;

    const fromRight = x > rect.width * 0.5;
    const dir: 1 | -1 = fromRight ? 1 : -1;
    const baseIdx = st.animating ? st.toIdx : currentIndex;
    const nextIdx = (baseIdx + dir + images.length) % images.length;

    st.fromIdx = baseIdx;
    st.toIdx = nextIdx;
    st.dir = dir;
    st.corner = { x: fromRight ? rect.width : 0, y: rect.height };
    st.drag = { x, y };
    st.dragging = true;
    st.animating = false;
    st.snapBack = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (!st.dragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(-rect.width * 0.8, Math.min(rect.width * 1.8, e.clientX - rect.left));
    const y = Math.max(rect.height * 0.12, Math.min(rect.height, e.clientY - rect.top));
    st.drag = { x, y };
  };

  const handlePointerUp = () => {
    const st = stateRef.current;
    if (!st.dragging) return;
    st.dragging = false;

    const travelRatio = Math.abs(st.corner.x - st.drag.x) / Math.max(1, st.w);
    if (travelRatio > 0.28) {
      // Complete the page turn smoothly!
      st.animating = true;
      st.snapBack = false;
      st.animStart = performance.now() - Math.min(0.65, travelRatio * 0.5) * 650;
      st.animDuration = 650;
      onChangeIndex(st.toIdx);
    } else {
      // Gently let the corner fall back flat
      st.animating = true;
      st.snapBack = true;
      st.animStart = performance.now();
      st.animDuration = 350;
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#141314]/96 backdrop-blur-md p-4 sm:p-8 select-none"
    >
      {/* Close button */}
      <button
        type="button"
        onClick={onClose}
        aria-label={lang === "es" ? "Cerrar imagen" : "Close image"}
        className="fixed top-5 right-5 z-20 grid size-11 place-items-center bg-[#e6d4be] text-[#141314] cursor-pointer hover:bg-white transition-colors"
      >
        <X className="size-5" />
      </button>

      {/* Desktop Prev / Next arrows (hidden on mobile so they never overlap the photo or corner-drag) */}
      {images.length > 1 && (
        <>
          <button
            type="button"
            aria-label={lang === "es" ? "Imagen anterior" : "Previous image"}
            onClick={(e) => {
              e.stopPropagation();
              startTurn(-1);
            }}
            className="hidden sm:grid fixed left-5 top-1/2 -translate-y-1/2 z-20 size-11 place-items-center bg-white/15 text-white hover:bg-[#e6d4be] hover:text-[#141314] transition-colors cursor-pointer"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label={lang === "es" ? "Siguiente imagen" : "Next image"}
            onClick={(e) => {
              e.stopPropagation();
              startTurn(1);
            }}
            className="hidden sm:grid fixed right-5 top-1/2 -translate-y-1/2 z-20 size-11 place-items-center bg-white/15 text-white hover:bg-[#e6d4be] hover:text-[#141314] transition-colors cursor-pointer"
          >
            <ChevronRight className="size-5" />
          </button>
        </>
      )}

      {/* Physical Page-Curl Book Stage (responsive in both portrait & landscape mobile) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[min(92vw,72rem)] aspect-[4/3] max-h-[calc(100svh-120px)] shadow-[0_32px_90px_rgba(0,0,0,0.65)] bg-[#191819]"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="block size-full touch-none cursor-grab active:cursor-grabbing"
        />
      </div>

      {/* Caption + page counter (+ compact mobile arrows underneath photo so they never block the image) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-4 flex items-center gap-3 sm:gap-4 font-mono text-[11px] tracking-[0.16em] text-[#e6d4be]/85 uppercase"
      >
        {images.length > 1 && (
          <button
            type="button"
            aria-label={lang === "es" ? "Imagen anterior" : "Previous image"}
            onClick={() => startTurn(-1)}
            className="grid sm:hidden size-9 place-items-center bg-white/15 text-white active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-4" />
          </button>
        )}
        <span>
          0{currentIndex + 1} / 0{images.length}
        </span>
        <span className="hidden sm:inline opacity-40">—</span>
        <span className="hidden sm:inline text-white/75">
          {lang === "es"
            ? "Arrastra una esquina o usa las flechas"
            : "Drag a corner or use the arrows"}
        </span>
        {images.length > 1 && (
          <button
            type="button"
            aria-label={lang === "es" ? "Siguiente imagen" : "Next image"}
            onClick={() => startTurn(1)}
            className="grid sm:hidden size-9 place-items-center bg-white/15 text-white active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronRight className="size-4" />
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
