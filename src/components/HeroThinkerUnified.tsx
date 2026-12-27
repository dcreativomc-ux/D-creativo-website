"use client";

import React, { useEffect, useRef } from "react";
import { usePreloader } from "@/context/PreloaderContext";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface HeroThinkerUnifiedProps {
  imageSrc?: string;
  cellSize?: number;
  scrollProgressRef: React.MutableRefObject<number>;
  bulbOnRef: React.MutableRefObject<boolean>;
  /** Written every frame: screen-space origin of the final blast wave (so DOM text can react) */
  blastOriginRef?: React.MutableRefObject<{ x: number; y: number }>;
  className?: string;
}

interface UnifiedPoint {
  origX: number;
  origY: number;
  col: number;
  row: number;
  baseChar: string;
  currentChar: string;
  floatChar: string;
  brightness: number;
  baseAlpha: number;
  isBulb: boolean;
  colorR: number;
  colorG: number;
  colorB: number;
  glitchTimer: number;
  // Smooth organic floating anchor (Act 1)
  anchorX: number;
  anchorY: number;
  wanderAmpX: number;
  wanderAmpY: number;
  freqX: number;
  freqY: number;
  phaseX: number;
  phaseY: number;
  isFloater: boolean;
  isWordmarkSource: boolean;
  convergeDelay: number;
  floatColor: ColorRGB;
  // Bulb explosion wave trajectory (Act 3)
  normDistB: number;
  exitDelay: number;
  blastDirX: number;
  blastDirY: number;
  blastSpeed: number;
  blastGrav: number;
  // Y-axis spin depth (scrollytelling Act 4) — pseudo-thickness, 0 for the bulb
  depthZ: number;
  // Per-particle personality for the magnetic shift-left swarm
  rndA: number;
  rndB: number;
  rndC: number;
  // Physical mouse-push momentum (matches SocialParticleChamber feel, bounded to viewport)
  dispX: number;
  dispY: number;
  velX: number;
  velY: number;
}

interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  toColor: ColorRGB;
}

interface MatrixStream {
  col: number;
  y: number;
  speed: number;
  length: number;
}

interface BulbSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: string;
  heat: number;
  onFloor: boolean;
}

const COLOR_PALETTE: ColorRGB[] = [
  { r: 230, g: 212, b: 190 }, // #e6d4be
  { r: 255, g: 255, b: 255 }, // #ffffff
];

// Mysterious mixed floating cloud tones (champagne + cool misty white + soft silver)
const YELLOW_GLINT: ColorRGB = { r: 255, g: 224, b: 92 };

const MYSTERY_PALETTE: ColorRGB[] = [
  { r: 230, g: 212, b: 190 }, // #e6d4be champagne
  { r: 242, g: 241, b: 237 }, // #f2f1ed soft ivory-white
  { r: 200, g: 202, b: 200 }, // #c8cac8 misty silver
  { r: 255, g: 255, b: 255 }, // #ffffff pure glint
];

const DENSITY_CHARS = [
  " ", "·", "•", "⚹", "+", "✱", "◇", "❖", "✦", "✱", "✧", "❖", "⚹",
];
const MATRIX_GLYPHS = ["·", "•", "✦", "✱", "✧", "❖", "◇", "⚹", "+"];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Single-canvas unified Thinker engine:
 * Act 1 (floating calm ASCII particles with hover swirl) ->
 * Act 2 (rock-solid centered Thinker with matrix shimmer, ripple wave, click-to-toggle bulb & falling sparks) ->
 * Act 3 (seamless explosion straight from the EXACT SAME particles — ZERO engine swap, ZERO flicker, ZERO 1px shift!).
 */
export default function HeroThinkerUnified({
  imageSrc = "/Thinkerr.jpeg",
  cellSize = 6.5,
  scrollProgressRef,
  bulbOnRef,
  blastOriginRef,
  className = "",
}: HeroThinkerUnifiedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { isLoading } = usePreloader();
  const { colorMode, togglePalette } = useColorPalette();
  const colorModeRef = useRef(colorMode);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageSrc;

    const offscreen = document.createElement("canvas");
    const offCtx = offscreen.getContext("2d", { willReadFrequently: true });

    let points: UnifiedPoint[] = [];
    let bodyGrid: Uint8Array | null = null;
    let gridMeta = { cols: 0, rows: 0, cell: cellSize, destX: 0, destY: 0, floorY: 0 };
    let bulbBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0, centerX: 0, centerY: 0, radius: 0 };
    let activeCellSize = cellSize;
    let maxCols = 0;
    // Spin pivot of the Thinker body (bulb never spins) + figure height
    let spin = { cx: 0, cy: 0, focal: 1, drawH: 0 };
    const bulbQueue: { x: number; y: number; style: string; ch: string }[] = [];
    const frontQueue: { x: number; y: number; style: string; ch: string }[] = [];
    let maxRows = 0;

    let pointerX = -9999;
    let pointerY = -9999;
    let pointerVelX = 0;
    let pointerVelY = 0;
    let pointerActive = false;

    const activeWaves: RippleWave[] = [];
    const activeSparks: BulbSpark[] = [];
    const matrixStreams: MatrixStream[] = [];
    let appliedColorMode = colorModeRef.current;
    let hasPendingColorWave = false;
    let bulbGlowProgress = bulbOnRef.current ? 1 : 0;

    // Current horizontal offset of the Thinker + bulb (so clicks/hover follow what is actually visible)
    let liveShift = 0;
    let lastW = 0;
    let lastH = 0;
    let isInViewport = true;

    const initMatrixStreams = (numCols: number) => {
      matrixStreams.length = 0;
      const count = Math.max(8, Math.floor(numCols * 0.14));
      for (let i = 0; i < count; i++) {
        matrixStreams.push({
          col: Math.floor(Math.random() * Math.max(1, numCols)),
          y: Math.random() * 80 - 40,
          speed: 0.08 + Math.random() * 0.12,
          length: 6 + Math.floor(Math.random() * 8),
        });
      }
    };

    const computePoints = (w: number, h: number) => {
      if (!img.complete || img.naturalWidth === 0 || !offCtx) return;

      const topReserve = w < 640 ? Math.max(36, h * 0.045) : Math.max(66, Math.min(82, h * 0.085));
      const availH = Math.max(120, h - topReserve);
      // Generous responsive scaling across mobile, tablet, and desktop monitors
      const availW =
        w >= 1024 ? Math.min(w * 0.72, 1180) : w >= 640 ? Math.min(w * 0.94, 660) : w * 1.18;

      const imgAspect = img.naturalWidth / img.naturalHeight;
      let drawH = availH;
      let drawW = drawH * imgAspect;
      if (drawW > availW) {
        drawW = availW;
        drawH = drawW / imgAspect;
      }

      const destX = Math.round((w - drawW) * 0.5);
      const destY = Math.round(h - drawH);

      const minCols = 86;
      const effCell = Math.min(cellSize, Math.max(3.0, drawW / minCols));
      activeCellSize = effCell;

      const cols = Math.floor(drawW / effCell);
      const rows = Math.floor(drawH / effCell);
      if (cols <= 0 || rows <= 0) return;

      maxCols = cols;
      maxRows = rows;

      offscreen.width = cols;
      offscreen.height = rows;
      offCtx.clearRect(0, 0, cols, rows);
      offCtx.drawImage(img, 0, 0, cols, rows);
      const data = offCtx.getImageData(0, 0, cols, rows).data;

      const baseCol = COLOR_PALETTE[colorModeRef.current];
      const raw: {
        posX: number;
        posY: number;
        col: number;
        row: number;
        char: string;
        brightness: number;
        isBulb: boolean;
      }[] = [];

      let bulbMinX = Infinity;
      let bulbMaxX = -Infinity;
      let bulbMinY = Infinity;
      let bulbMaxY = -Infinity;

      for (let r = 0; r < rows; r++) {
        const isBulb = r < rows * 0.34;
        for (let c = 0; c < cols; c++) {
          const i = (r * cols + c) * 4;
          const alpha = data[i + 3];
          if (alpha < 20) continue;

          let brightness = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
          if (brightness < (isBulb ? 0.012 : 0.028)) continue;
          brightness = Math.min(1, Math.pow(brightness, 0.82) * 1.18);

          const charIndex = Math.min(
            Math.floor(brightness * DENSITY_CHARS.length),
            DENSITY_CHARS.length - 1
          );
          const ch = DENSITY_CHARS[charIndex] || "·";
          if (ch === " ") continue;

          const posX = destX + c * effCell + effCell * 0.5;
          const posY = destY + r * effCell + effCell * 0.5;

          if (isBulb) {
            if (posX < bulbMinX) bulbMinX = posX;
            if (posX > bulbMaxX) bulbMaxX = posX;
            if (posY < bulbMinY) bulbMinY = posY;
            if (posY > bulbMaxY) bulbMaxY = posY;
          }

          raw.push({ posX, posY, col: c, row: r, char: ch, brightness, isBulb });
        }
      }

      const bulbCx = bulbMinX < Infinity ? (bulbMinX + bulbMaxX) * 0.5 : destX + drawW * 0.65;
      const bulbCy = bulbMinY < Infinity ? (bulbMinY + bulbMaxY) * 0.5 : destY + drawH * 0.18;
      const bulbRad =
        bulbMinX < Infinity ? Math.max(bulbMaxX - bulbMinX, bulbMaxY - bulbMinY) * 0.56 : 60;

      bulbBounds = {
        minX: bulbMinX < Infinity ? bulbMinX : bulbCx - bulbRad,
        maxX: bulbMaxX > -Infinity ? bulbMaxX : bulbCx + bulbRad,
        minY: bulbMinY < Infinity ? bulbMinY : bulbCy - bulbRad,
        maxY: bulbMaxY > -Infinity ? bulbMaxY : bulbCy + bulbRad,
        centerX: bulbCx,
        centerY: bulbCy,
        radius: bulbRad,
      };

      let bodyMinX = Infinity;
      let bodyMaxX = -Infinity;
      let bodyMinY = Infinity;
      let bodyMaxY2 = -Infinity;
      for (let i = 0; i < raw.length; i++) {
        const rp = raw[i];
        if (rp.isBulb) continue;
        if (rp.posX < bodyMinX) bodyMinX = rp.posX;
        if (rp.posX > bodyMaxX) bodyMaxX = rp.posX;
        if (rp.posY < bodyMinY) bodyMinY = rp.posY;
        if (rp.posY > bodyMaxY2) bodyMaxY2 = rp.posY;
      }
      spin = {
        cx: bodyMinX < Infinity ? (bodyMinX + bodyMaxX) * 0.5 : destX + drawW * 0.5,
        cy: bodyMinY < Infinity ? (bodyMinY + bodyMaxY2) * 0.5 : destY + drawH * 0.6,
        focal: Math.max(1, drawW * 2.6),
        drawH,
      };
      const thickness = bodyMaxX > bodyMinX ? (bodyMaxX - bodyMinX) * 0.2 : drawW * 0.16;

      // O(1) silhouette collision grid so falling bulb sparks slide smoothly off the Thinker
      const solidGrid = new Uint8Array(cols * rows);
      let maxBodyY = destY + rows * effCell - 4;
      for (let i = 0; i < raw.length; i++) {
        const pt = raw[i];
        if (!pt.isBulb && pt.brightness > 0.14) {
          solidGrid[pt.row * cols + pt.col] = 1;
          if (pt.posY > maxBodyY) maxBodyY = pt.posY;
        }
      }
      bodyGrid = solidGrid;
      gridMeta = {
        cols,
        rows,
        cell: effCell,
        destX,
        destY,
        floorY: Math.min(h - 6, maxBodyY),
      };

      const rand = mulberry32(2026);
      const randZ = mulberry32(7701); // separate PRNG: does not disturb the original particle layout
      const rndM = mulberry32(9137); // swarm personality
      const minDim = Math.min(w, h);

      points = raw.map((rp, idx) => {
        const isWide = rand() < 0.24;
        const isWordmarkSource = false;

        // Beehive gravity-axis distribution: fill full width/height on portrait mobile AND desktop!
        const angle = rand() * Math.PI * 2;
        const radNorm = Math.pow(rand(), w < h ? 0.56 : 0.72);
        const rx =
          w < h
            ? isWide
              ? w * 0.45
              : w * 0.36
            : (isWide ? minDim * 0.68 : minDim * 0.44) * ((w / Math.max(1, h)) * 0.76);
        const ry =
          w < h
            ? isWide
              ? h * 0.42
              : h * 0.32
            : isWide
              ? minDim * 0.48
              : minDim * 0.36;

        const padX = w < h ? 18 : 0;
        const padY = w < h ? 18 : 0;
        const anchorX = Math.max(padX, Math.min(w - padX, w * 0.5 + Math.cos(angle) * radNorm * rx));
        const anchorY = Math.max(padY, Math.min(h - padY, h * 0.45 + Math.sin(angle) * radNorm * ry));

        const heightNorm = 1 - rp.row / Math.max(1, rows);
        const convergeDelay = rp.isBulb
          ? 0.16 + rand() * 0.14
          : Math.min(0.24, heightNorm * 0.14 + rand() * 0.10);

        // Seamless destructive wave radiating outward from the lightbulb
        const dxB = rp.posX - bulbCx;
        const dyB = rp.posY - bulbCy;
        const distB = Math.hypot(dxB, dyB);
        const normDistB = Math.min(1, distB / Math.max(1, drawH * 0.92));

        const exitDelay = rp.isBulb
          ? rand() * 0.04
          : 0.04 + normDistB * 0.32 + rand() * 0.08;

        const blastAngle = Math.atan2(dyB, dxB) + (rand() - 0.5) * (rp.isBulb ? 1.3 : 0.85);
        const blastSpeed = rp.isBulb ? 290 + rand() * 440 : 155 + rand() * 270;

        // Mysterious mixed color per floating particle (champagne, ivory-white, misty silver, glint)
        const cRoll = rand();
        const yellowRoll = randZ();
        const floatColor =
          rp.isBulb || yellowRoll < 0
            ? YELLOW_GLINT
            : cRoll < 0.48
            ? MYSTERY_PALETTE[0]
            : cRoll < 0.74
            ? MYSTERY_PALETTE[1]
            : cRoll < 0.9
            ? MYSTERY_PALETTE[2]
            : MYSTERY_PALETTE[3];

        return {
          origX: rp.posX,
          origY: rp.posY,
          col: rp.col,
          row: rp.row,
          baseChar: rp.char,
          currentChar: rp.char,
          floatChar: MATRIX_GLYPHS[Math.floor(rand() * MATRIX_GLYPHS.length)],
          brightness: rp.brightness,
          baseAlpha: Math.min(1, Math.max(0.28, rp.brightness * 1.15)),
          isBulb: rp.isBulb,
          colorR: baseCol.r,
          colorG: baseCol.g,
          colorB: baseCol.b,
          glitchTimer: 0,
          anchorX,
          anchorY,
          wanderAmpX: (isWide ? 42 : 24) + rand() * 44,
          wanderAmpY: (isWide ? 36 : 22) + rand() * 38,
          freqX: 0.28 + rand() * 0.38,
          freqY: 0.26 + rand() * 0.36,
          phaseX: rand() * Math.PI * 2,
          phaseY: rand() * Math.PI * 2,
          isFloater: idx % 2 === 0 || isWide || isWordmarkSource || rp.isBulb,
          isWordmarkSource,
          convergeDelay,
          floatColor,
          rndA: rndM(),
          rndB: rndM(),
          rndC: rndM(),
          dispX: 0,
          dispY: 0,
          velX: 0,
          velY: 0,
          normDistB,
          exitDelay,
          blastDirX: Math.cos(blastAngle),
          blastDirY: Math.sin(blastAngle),
          blastSpeed,
          blastGrav: rp.isBulb ? 210 + rand() * 230 : 35 + rand() * 80,
          depthZ: rp.isBulb ? (randZ() - 0.5) * Math.max(10, (bulbMaxX - bulbMinX) * 0.14) : (randZ() - 0.5) * 2 * thickness * (0.45 + rp.brightness * 0.55),
        };
      });

      initMatrixStreams(cols);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (pointerActive && pointerX > -9000) {
        pointerVelX = Math.max(-60, Math.min(60, nx - pointerX));
        pointerVelY = Math.max(-60, Math.min(60, ny - pointerY));
      }
      pointerX = nx;
      pointerY = ny;
      pointerActive = true;
    };

    const onPointerLeave = () => {
      pointerActive = false;
      pointerX = -9999;
      pointerY = -9999;
      pointerVelX = 0;
      pointerVelY = 0;
    };

    const triggerClick = (clientX: number, clientY: number) => {
      const sp = scrollProgressRef.current;
      if (sp < 0.3 || sp > 0.9) return;

      const rect = container.getBoundingClientRect();
      const clickX = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const clickY = Math.max(0, Math.min(rect.height, clientY - rect.top));

      const clickedBulb =
        bulbBounds.radius > 0 &&
        (Math.hypot(clickX - (bulbBounds.centerX + liveShift), clickY - bulbBounds.centerY) <=
          bulbBounds.radius * 1.25 ||
          (clickX >= bulbBounds.minX + liveShift - 18 &&
            clickX <= bulbBounds.maxX + liveShift + 18 &&
            clickY >= bulbBounds.minY - 24 &&
            clickY <= bulbBounds.maxY + 18));

      if (clickedBulb) {
        bulbOnRef.current = !bulbOnRef.current;
        const bulbPts = points.filter((p) => p.isBulb && p.brightness > 0.16);
        const spawnCount = Math.min(44, bulbPts.length);
        for (let s = 0; s < spawnCount; s++) {
          if (activeSparks.length >= 110) activeSparks.shift();
          const src = bulbPts[Math.floor(Math.random() * bulbPts.length)];
          const angle = Math.atan2(src.origY - bulbBounds.centerY, src.origX - bulbBounds.centerX);
          const speed = 1.5 + Math.random() * 2.3;
          activeSparks.push({
            x: src.origX + liveShift,
            y: src.origY,
            vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 2.0,
            vy: Math.sin(angle) * speed * 0.45 - Math.random() * 1.5,
            char: src.baseChar || "*",
            heat: 0.98,
            onFloor: false,
          });
        }
        return;
      }

      const nextColor = COLOR_PALETTE[(colorModeRef.current + 1) % COLOR_PALETTE.length];
      togglePalette();
      activeWaves.push({
        x: clickX,
        y: clickY,
        radius: 0,
        maxRadius: Math.hypot(rect.width, rect.height) * 1.35,
        speed: 10.5,
        toColor: nextColor,
      });
      hasPendingColorWave = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      triggerClick(e.clientX, e.clientY);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "160px" }
    );
    observer.observe(container);

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave, { passive: true });

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!isInViewport) return;

      const rect = container.getBoundingClientRect();
      const w = Math.floor(rect.width);
      const h = Math.floor(rect.height);
      if (w <= 1 || h <= 1) return;

      if (w !== lastW || h !== lastH) {
        lastW = w;
        lastH = h;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        activeSparks.length = 0;
        computePoints(w, h);
      }

      if (points.length === 0 && img.complete && img.naturalWidth > 0) {
        computePoints(w, h);
      }
      if (points.length === 0) return;

      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      const sp = scrollProgressRef.current;

      // Single continuous timeline on ONE canvas -> 0.00% flicker, 0.00px shift, 0.00% model swap!
      // Scrollytelling timeline: Foco 0.30-0.50 | Thinker + spin 0.50-0.78 | Climax blast 0.78-0.94
      if (sp >= 0.985) {
        ctx.clearRect(0, 0, w, h);
        return;
      }
      const bulbAssembleT = smoothstep(0.25, 0.36, sp);
      const assembleT = smoothstep(0.44, 0.555, sp); // body (fast)
      const exitGlobalT = smoothstep(0.9, 0.995, sp);
      const rotT = smoothstep(0.54, 0.72, sp);
      // Thinker stays steady once formed; only the lightbulb gently spins as it lands
      const bulbAngLand = (1 - smoothstep(0.47, 0.56, sp)) * Math.PI * 2;
      const narrow = w < 700;
      // Giant bulb (Foco) -> falls onto the head with a "pum" at ~0.56
      const landRaw = clamp01((sp - 0.47) / 0.09);
      const landE = landRaw * landRaw * landRaw;
      const bulbH = Math.max(1, bulbBounds.maxY - bulbBounds.minY);
      const bulbW = Math.max(1, bulbBounds.maxX - bulbBounds.minX);
      const bigS = Math.max(1.3, Math.min(2.7, (h * (narrow ? 0.42 : 0.5)) / bulbH, (w * (narrow ? 0.72 : 0.3)) / bulbW));
      // Scroll-linked life while the giant bulb waits: it breathes, drifts and tilts as you scroll
      const breathe = 1 + (0.05 * Math.sin(sp * 70) + 0.025 * Math.sin(elapsed * 1.6)) * (1 - landE);
      const bulbScale = bigS * breathe + (1 - bigS * breathe) * landE;
      const bigCx =
        (narrow ? w * 0.5 : w * 0.7) + (Math.sin(sp * 38) * w * 0.018 + (sp - 0.36) * w * 0.05) * (1 - landE);
      const bigCy = (narrow ? h * 0.32 : h * 0.48) + Math.cos(sp * 52) * h * 0.018 * (1 - landE);
      const bulbCx2 = bigCx + (bulbBounds.centerX - bigCx) * landE;
      const bulbCy2 = bigCy + (bulbBounds.centerY - bigCy) * landE;
      const impact = Math.exp(-Math.pow((sp - 0.565) / 0.012, 2));
      bulbQueue.length = 0;
      // Gentle turn on the bulb only; the Thinker body remains still
      const bulbAng =
        bulbAngLand + Math.sin(rotT * Math.PI * 2) * 0.35 + Math.sin(sp * 46) * 0.22 * (1 - landE);
      const bCos = Math.cos(bulbAng);
      const bSin = Math.sin(bulbAng);
      const spinning = false;
      const spinCos = 1;
      const spinSin = 0;
      const floatDim =
        1 - 0.35 * smoothstep(0.1, 0.2, sp) - 0.3 * smoothstep(0.27, 0.4, sp);
      // ONE irregular shockwave (same feel as the click ripple) when the bulb lands on the head
      const ringT = clamp01((sp - 0.556) / 0.045);
      const ringOn = ringT > 0 && ringT < 1;
      const ringR = ringT * spin.drawH * 1.35;
      const ringW = Math.max(40, activeCellSize * 11);
      const ringFade = 1 - smoothstep(0.55, 1, ringT);
      // Gentle scroll-linked body sway while the Thinker holds still
      const hold = smoothstep(0.58, 0.62, sp) * (1 - smoothstep(0.7, 0.73, sp));
      frontQueue.length = 0;
      // Magnetic swarm shift-left (0.72 - 0.83) + bulb flicker (0.80 - 0.90)
      const moveBase = smoothstep(0.72, 0.83, sp);
      const shiftX = narrow ? 0 : -w * 0.26;
      liveShift = shiftX * moveBase;
      const flick = smoothstep(0.8, 0.9, sp);
      const flickWave =
        0.5 + 0.5 * (0.6 * Math.sin(elapsed * 9) + 0.4 * Math.sin(elapsed * 15.7 + 1.1));
      const flickDip = Math.pow(Math.max(0, Math.sin(elapsed * 3.1)), 6);
      const flickOn = flickWave > 0.4 ? 1 : 0;
      const flickMul = 1 - flick * ((1 - flickWave) * 0.6 + flickDip * 0.28);
      if (blastOriginRef) {
        blastOriginRef.current.x = narrow ? w * 0.5 : bulbBounds.centerX + shiftX;
        blastOriginRef.current.y = narrow ? Math.max(120, h - bulbBounds.centerY) : bulbBounds.centerY;
      }

      ctx.clearRect(0, 0, w, h);

      // Warm halo behind the giant bulb so "Todo empieza con una idea" really reads
      const haloK = bulbAssembleT * (1 - landE) * (0.55 + 0.45 * bulbGlowProgress);
      if (haloK > 0.02 && sp < 0.6) {
        const gr = bulbH * bulbScale * 0.95;
        const pulseG = 0.82 + 0.18 * Math.sin(elapsed * 2.6);
        const grad = ctx.createRadialGradient(bulbCx2, bulbCy2, gr * 0.05, bulbCx2, bulbCy2, gr);
        grad.addColorStop(0, `rgba(255,224,110,${(0.32 * haloK * pulseG).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(255,196,80,${(0.1 * haloK * pulseG).toFixed(3)})`);
        grad.addColorStop(1, "rgba(255,196,80,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(bulbCx2 - gr, bulbCy2 - gr, gr * 2, gr * 2);
      }

      ctx.font = `500 ${activeCellSize}px var(--font-dm-mono), monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      // Sync global palette switch (e.g. pressing D key)
      if (appliedColorMode !== colorModeRef.current) {
        if (!hasPendingColorWave) {
          activeWaves.push({
            x: w * 0.5,
            y: h * 0.5,
            radius: 0,
            maxRadius: Math.hypot(w, h),
            speed: 13,
            toColor: COLOR_PALETTE[colorModeRef.current],
          });
        }
        appliedColorMode = colorModeRef.current;
        hasPendingColorWave = false;
      }

      for (let wi = activeWaves.length - 1; wi >= 0; wi--) {
        const wave = activeWaves[wi];
        wave.radius += wave.speed;
        if (wave.radius > wave.maxRadius) {
          for (let i = 0; i < points.length; i++) {
            points[i].colorR = wave.toColor.r;
            points[i].colorG = wave.toColor.g;
            points[i].colorB = wave.toColor.b;
          }
          activeWaves.splice(wi, 1);
        }
      }

      // Advance matrix rain only while Thinker is formed
      const formedWeight = Math.max(assembleT, bulbAssembleT * 0.5) * (1 - exitGlobalT);
      if (formedWeight > 0.35) {
        for (let s = 0; s < matrixStreams.length; s++) {
          const st = matrixStreams[s];
          st.y += st.speed;
          if (st.y > maxRows + st.length) {
            st.y = -Math.random() * 25;
            st.col = Math.floor(Math.random() * Math.max(1, maxCols));
            st.speed = 0.08 + Math.random() * 0.12;
            st.length = 6 + Math.floor(Math.random() * 8);
          }
        }
      }

      const targetBulbGlow = bulbOnRef.current ? 1.0 : 0.0;
      bulbGlowProgress += (targetBulbGlow - bulbGlowProgress) * 0.14;

      const waveWidth = 90;
      const pointerSpeed = Math.hypot(pointerVelX, pointerVelY);
      const pvX = pointerVelX;
      const pvY = pointerVelY;
      pointerVelX *= 0.84;
      pointerVelY *= 0.84;

      for (let i = 0; i < points.length; i++) {
        const pt = points[i];

        const ptAssembleT = pt.isBulb ? bulbAssembleT : assembleT;
        const span = Math.max(0.24, 1 - pt.convergeDelay);
        const localClamped = clamp01((ptAssembleT - pt.convergeDelay) / span);
        const invL = 1 - localClamped;
        const formT = 1 - invL * invL * invL;
        const floatWeight = 1 - formT;

        let x = pt.origX;
        let y = pt.origY;
        let alpha = pt.baseAlpha;
        let r = pt.colorR;
        let g = pt.colorG;
        let b = pt.colorB;
        let displayChar = pt.currentChar;
        let depthShade = 0;
        let isFront = false;

        // Y-axis spin of the formed silhouette (bulb stays put above the head)
        let formX = pt.origX;
        let formY = pt.origY;
        if (spinning && !pt.isBulb) {
          const relX = pt.origX - spin.cx;
          const rzv = -relX * spinSin + pt.depthZ * spinCos;
          const rxv = relX * spinCos + pt.depthZ * spinSin;
          const persp = 1 + (rzv - pt.depthZ) / spin.focal;
          formX = spin.cx + rxv * persp;
          formY = spin.cy + (pt.origY - spin.cy) * persp;
          depthShade = Math.max(-1, Math.min(1, rzv / Math.max(1, spin.focal * 0.16)));
          isFront = rzv >= 0;
        }
        if (pt.isBulb) {
          const lx = pt.origX - bulbBounds.centerX;
          const xr = lx * bCos + pt.depthZ * bSin;
          const zr = -lx * bSin + pt.depthZ * bCos;
          const bp = 1 + (zr - pt.depthZ) / spin.focal;
          formX = bulbCx2 + xr * bulbScale * bp;
          formY = bulbCy2 + (pt.origY - bulbBounds.centerY) * bulbScale * bp;
          depthShade = Math.max(-1, Math.min(1, zr / Math.max(1, spin.focal * 0.1)));
        }
        x = formX;
        y = formY;

        // 1. Beehive gravity-axis floating cloud & real D-CREATIVO pixel-stream -> converges into Thinker coordinates
        if (floatWeight > 0.002) {
          let fx = pt.anchorX;
          let fy = pt.anchorY;

          if (pt.isWordmarkSource) {
            // Wordmark-origin particles stay anchored along D-CREATIVO letters until scroll lifts them right into the Thinker!
            const shimmerX = Math.sin(elapsed * 1.2 + pt.phaseX) * 3.5 * floatWeight;
            const shimmerY = Math.cos(elapsed * 1.1 + pt.phaseY) * 2.5 * floatWeight;
            fx += shimmerX;
            fy += shimmerY;
          } else {
            // Living beehive gentle elliptical orbital weave around the central gravity axis
            const relX = pt.anchorX - w * 0.5;
            const relY = pt.anchorY - h * 0.45;
            const orbAng =
              elapsed * (0.09 + (pt.phaseX % 0.06)) * (pt.col % 2 === 0 ? 1 : -1) * (w < h ? 0.16 : 0.45);
            const cO = Math.cos(orbAng);
            const sO = Math.sin(orbAng);
            fx =
              w * 0.5 +
              (relX * cO - relY * sO) +
              Math.sin(elapsed * pt.freqX + pt.phaseX) * pt.wanderAmpX;
            fy =
              h * 0.45 +
              (relX * sO + relY * cO) +
              Math.cos(elapsed * pt.freqY + pt.phaseY) * pt.wanderAmpY;
          }

          let mx = fx;
          let my = fy;
          if (!prefersReducedMotion && pt.isFloater && !pt.isWordmarkSource) {
            const curX = fx + pt.dispX;
            const curY = fy + pt.dispY;
            if (pointerActive && pointerX > -9000) {
              const dx = curX - pointerX;
              const dy = curY - pointerY;
              const rad = 175;
              const d2 = dx * dx + dy * dy;
              if (d2 < rad * rad && d2 > 0.5) {
                const dist = Math.sqrt(d2);
                const f = 1 - dist / rad;
                const f2 = f * f;
                const dragPower = Math.min(2.0, pointerSpeed * 0.08);
                const push = (1.6 + dragPower * 4.4) * f2;
                const swirl = (pt.col % 2 === 0 ? 1 : -1) * f2 * (0.7 + dragPower * 1.1);
                pt.velX += (dx / dist) * push + (-dy / dist) * swirl + pvX * 0.24 * f2;
                pt.velY += (dy / dist) * push + (dx / dist) * swirl + pvY * 0.24 * f2;
              }
            }
            // Gentle spring return + fluid damping (exact SocialParticleChamber feel)
            pt.velX = (pt.velX - pt.dispX * 0.022) * 0.88;
            pt.velY = (pt.velY - pt.dispY * 0.022) * 0.88;
            pt.dispX += pt.velX;
            pt.dispY += pt.velY;

            mx = fx + pt.dispX;
            my = fy + pt.dispY;

            // Soft elastic edge bounce only when pushed near the border (never stacks into a wall!)
            const edgePad = 14;
            if (mx < edgePad) {
              mx = edgePad + (edgePad - mx) * 0.25;
              pt.velX = Math.abs(pt.velX) * 0.5;
            } else if (mx > w - edgePad) {
              mx = w - edgePad - (mx - (w - edgePad)) * 0.25;
              pt.velX = -Math.abs(pt.velX) * 0.5;
            }
            if (my < edgePad) {
              my = edgePad + (edgePad - my) * 0.25;
              pt.velY = Math.abs(pt.velY) * 0.5;
            } else if (my > h - edgePad) {
              my = h - edgePad - (my - (h - edgePad)) * 0.25;
              pt.velY = -Math.abs(pt.velY) * 0.5;
            }
          }

          x = mx * floatWeight + formX * formT;
          y = my * floatWeight + formY * formT;

          // Blend mysterious mixed floating color (champagne / ivory-white / silver) smoothly into Thinker color
          r = Math.round(pt.floatColor.r * floatWeight + r * formT);
          g = Math.round(pt.floatColor.g * floatWeight + g * formT);
          b = Math.round(pt.floatColor.b * floatWeight + b * formT);

          const baseFloatVis = (pt.isBulb ? 1 : floatDim) * (pt.isWordmarkSource
            ? Math.min(0.95, smoothstep(0.01, 0.14, sp) * 0.92)
            : pt.isFloater
            ? 0.42 + 0.34 * (0.5 + 0.5 * Math.sin(elapsed * 0.9 + pt.phaseX))
            : 0);
          alpha = pt.baseAlpha * (baseFloatVis * floatWeight + formT);
          if (floatWeight > 0.48) displayChar = pt.floatChar;
        }

        // 2. While formed: matrix shimmer, click ripple waves, hover brush, and toggleable bulb glow
        if (formT > 0.5 && exitGlobalT < 0.85) {
          if (pt.glitchTimer > 0) {
            pt.glitchTimer--;
            if (pt.glitchTimer === 0) pt.currentChar = pt.baseChar;
          } else if (Math.random() < 0.0014) {
            pt.currentChar = MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];
            pt.glitchTimer = 10 + Math.floor(Math.random() * 18);
          }

          for (let s = 0; s < matrixStreams.length; s++) {
            const st = matrixStreams[s];
            if (st.col === pt.col) {
              const distY = st.y - pt.row;
              if (distY >= 0 && distY < st.length) {
                if (distY < 1.3) {
                  r = Math.min(255, r + 65);
                  g = Math.min(255, g + 65);
                  b = Math.min(255, b + 65);
                  alpha = Math.min(1, alpha + 0.35);
                } else if (distY < 4) {
                  alpha = Math.min(1, alpha + 0.22);
                }
                break;
              }
            }
          }

          for (let wi = 0; wi < activeWaves.length; wi++) {
            const wave = activeWaves[wi];
            const wdx = pt.origX + liveShift - wave.x;
            const wdy = pt.origY - wave.y;
            const dist = Math.sqrt(wdx * wdx + wdy * wdy);
            const delta = dist - wave.radius;

            if (dist <= wave.radius) {
              r = wave.toColor.r;
              g = wave.toColor.g;
              b = wave.toColor.b;
              pt.colorR = r;
              pt.colorG = g;
              pt.colorB = b;
            }
            if (Math.abs(delta) < waveWidth) {
              const normDelta = delta / waveWidth;
              const crestForce = Math.sin((1 - Math.abs(normDelta)) * Math.PI * 0.5);
              x += (wdx / (dist || 1)) * crestForce * 6;
              y += (wdy / (dist || 1)) * crestForce * 6;
              alpha = Math.min(1, alpha + crestForce * 0.4);
            }
          }

          // Single irregular ripple from the landed bulb across the Thinker
          if (ringOn && !pt.isBulb) {
            const rdx = pt.origX - bulbBounds.centerX;
            const rdy = pt.origY - bulbBounds.centerY;
            const rd = Math.sqrt(rdx * rdx + rdy * rdy) || 1;
            const rang = Math.atan2(rdy, rdx);
            const wob =
              Math.sin(rang * 3 + 1.7) * 0.1 + Math.sin(rang * 7 + 0.4) * 0.06 + Math.sin(rang * 13) * 0.03;
            const dR = (rd - ringR * (1 + wob)) / ringW;
            const crest = Math.exp(-dR * dR) * ringFade;
            if (crest > 0.02) {
              x += (rdx / rd) * crest * 11;
              y += (rdy / rd) * crest * 11;
              alpha = Math.min(1, alpha + crest * 0.5);
              r = Math.min(255, Math.round(r + (255 - r) * crest * 0.65));
              g = Math.min(255, Math.round(g + (240 - g) * crest * 0.58));
              b = Math.min(255, Math.round(b + (200 - b) * crest * 0.4));
            }
          }

          if (pt.isBulb && bulbGlowProgress > 0.005) {
            const p = bulbGlowProgress;
            const br = pt.brightness;
            const yR = br > 0.25 ? 255 : Math.round(240 + (br / 0.25) * 15);
            const yG =
              br > 0.6
                ? Math.round(235 + ((br - 0.6) / 0.4) * 20)
                : br > 0.25
                ? Math.round(180 + ((br - 0.25) / 0.35) * 55)
                : Math.round(140 + (br / 0.25) * 40);
            const yB =
              br > 0.6
                ? Math.round(75 + ((br - 0.6) / 0.4) * 95)
                : br > 0.25
                ? Math.round(15 + ((br - 0.25) / 0.35) * 60)
                : Math.round(5 + (br / 0.25) * 10);

            r = Math.round(r * (1 - p) + yR * p);
            g = Math.round(g * (1 - p) + yG * p);
            b = Math.round(b * (1 - p) + yB * p);
            alpha = Math.min(1, alpha + p * (br > 0.45 ? 0.26 : 0.14));
          }
        }

        // Calm scroll-linked sway of the formed Thinker (so it never feels frozen while reading)
        if (hold > 0.001 && formT > 0.5 && !pt.isBulb) {
          x += Math.sin(sp * 60 + pt.row * 0.09) * 1.7 * hold;
          y += Math.cos(sp * 48 + pt.col * 0.07) * 1.1 * hold;
        }

        if (moveBase > 0.001) {
          // Magnetic swarm: every particle has its own personality. A few "leaders" fly ahead and
          // arrive first; the rest are yanked after them irregularly, like loose pieces on a magnet.
          const isLeader = pt.rndA < 0.16;
          const dl = isLeader ? pt.rndB * 0.14 : 0.16 + pt.rndB * 0.5;
          const dur = isLeader ? 0.38 : 0.34;
          const mt = clamp01((moveBase - dl) / dur);
          const me = isLeader
            ? 1 - Math.pow(1 - mt, 3)
            : mt * mt * mt * (mt * (mt * 6 - 15) + 10);
          const inFlight = Math.sin(Math.PI * mt);
          const ca = (pt.rndC - 0.5) * 2;
          const arcY = ca * (40 + pt.rndA * 90) * inFlight;
          const wobX = Math.sin(elapsed * 7 + pt.phaseX * 3) * 9 * inFlight;
          const wobY = Math.cos(elapsed * 6 + pt.phaseY * 3) * 7 * inFlight;
          if (narrow) {
            // Mobile: magnetic swarm flies UP and flips upside-down so the bulb hangs above the bottom slogan
            const flipTargetY = h - formY;
            const flipTargetX = w - formX;
            x += (flipTargetX - formX) * me + ca * (28 + pt.rndA * 48) * inFlight + wobX;
            y += (flipTargetY - formY) * me + wobY;
          } else {
            const overshoot = isLeader ? -inFlight * w * 0.03 : 0;
            x += shiftX * me + wobX + overshoot;
            y += arcY + wobY;
          }
          if (inFlight > 0.12) {
            alpha = Math.min(1, alpha + inFlight * 0.35);
            displayChar = MATRIX_GLYPHS[(pt.col + pt.row + Math.floor(elapsed * 16)) % MATRIX_GLYPHS.length];
            r = Math.min(255, Math.round(r + (255 - r) * inFlight * 0.42));
            g = Math.min(255, Math.round(g + (244 - g) * inFlight * 0.38));
            b = Math.min(255, Math.round(b + (220 - b) * inFlight * 0.3));
          }
        }
        if (pt.isBulb && flick > 0.01) {
          alpha *= flickMul;
          if (flickOn) {
            r = 255;
            g = Math.min(255, g + 22);
          }
        }

        // 3. Destructive shockwave rippling outward through the EXACT SAME ASCII particles (zero fake overlay!)
        if (exitGlobalT > 0.001) {
          const waveFront = exitGlobalT * 1.18;
          const waveCrest = Math.exp(-Math.pow((pt.normDistB - waveFront) * 8.5, 2));

          const exSpan = Math.max(0.28, 1 - pt.exitDelay);
          const exLocal = clamp01((exitGlobalT - pt.exitDelay) / exSpan);
          const exEase = exLocal * exLocal * (3 - 2 * exLocal);

          x += pt.blastDirX * (pt.blastSpeed * exEase + waveCrest * 18);
          y += pt.blastDirY * (pt.blastSpeed * exEase + waveCrest * 14) + pt.blastGrav * exLocal * exLocal;

          // Particles caught on the breaking wave crest briefly flicker & shift into bright fractured glyphs
          if (waveCrest > 0.25) {
            displayChar = MATRIX_GLYPHS[(pt.col + pt.row + Math.floor(elapsed * 22)) % MATRIX_GLYPHS.length];
            r = Math.min(255, Math.round(r + (255 - r) * waveCrest * 0.75));
            g = Math.min(255, Math.round(g + (248 - g) * waveCrest * 0.7));
            b = Math.min(255, Math.round(b + (225 - b) * waveCrest * 0.65));
          }

          alpha *= Math.max(0, 1 - exLocal * 1.12);
        }

        if (depthShade !== 0 && formT > 0.5) {
          alpha *= 1 + depthShade * 0.28; // far side dims, near side brightens
        }
        if (pt.isBulb && bulbScale > 1.25 && formT > 0.3) {
          alpha = Math.min(1, alpha * 1.3 + 0.14);
        }
        if (pt.isBulb && impact > 0.02) {
          alpha = Math.min(1, alpha + impact * 0.5);
          r = 255;
          g = Math.min(255, g + impact * 60);
          b = Math.min(255, b + impact * 120);
        }
        if (alpha <= 0.015) continue;
        const style = `rgba(${r}, ${g}, ${b}, ${Math.min(1, alpha).toFixed(3)})`;
        if (pt.isBulb && formT > 0.02 && bulbScale > 1.02) {
          const bigCh =
            bulbScale > 1.25 && formT > 0.5
              ? pt.brightness > 0.55
                ? "✦"
                : pt.brightness > 0.32
                ? "✱"
                : "+"
              : displayChar;
          bulbQueue.push({ x, y, style, ch: bigCh });
          continue;
        }
        if (isFront) {
          // Cheap Z-sort: far half drawn immediately, near half flushed after
          frontQueue.push({ x, y, style, ch: displayChar });
          continue;
        }
        ctx.fillStyle = style;
        ctx.fillText(displayChar, x, y);
      }
      if (bulbQueue.length > 0) {
        const bigMix = clamp01((bulbScale - 1) / 1.0);
        ctx.font = `500 ${(activeCellSize * bulbScale * (1 + 0.3 * bigMix)).toFixed(1)}px var(--font-dm-mono), monospace`;
        for (let q = 0; q < bulbQueue.length; q++) {
          const f = bulbQueue[q];
          ctx.fillStyle = f.style;
          ctx.fillText(f.ch, f.x, f.y);
        }
        ctx.font = `500 ${activeCellSize}px var(--font-dm-mono), monospace`;
      }
      for (let q = 0; q < frontQueue.length; q++) {
        const f = frontQueue[q];
        ctx.fillStyle = f.style;
        ctx.fillText(f.ch, f.x, f.y);
      }

      // Render cascading lightbulb click sparks (always cool on bounce -> never stick!)
      if (activeSparks.length > 0) {
        for (let s = activeSparks.length - 1; s >= 0; s--) {
          const spk = activeSparks[s];

          if (!spk.onFloor) {
            spk.vy += 0.38;
            spk.vx *= 0.985;
            spk.x += spk.vx;
            spk.y += spk.vy;
            spk.heat -= 0.022;

            if (bodyGrid && gridMeta.cols > 0) {
              const col = Math.floor((spk.x - liveShift - gridMeta.destX) / gridMeta.cell);
              const row = Math.floor((spk.y - gridMeta.destY) / gridMeta.cell);
              if (col >= 1 && col < gridMeta.cols - 1 && row >= 0 && row < gridMeta.rows) {
                if (bodyGrid[row * gridMeta.cols + col] === 1 && spk.vy > 0) {
                  const leftSolid = bodyGrid[row * gridMeta.cols + (col - 1)] === 1 ? 1 : 0;
                  const rightSolid = bodyGrid[row * gridMeta.cols + (col + 1)] === 1 ? 1 : 0;
                  const slideDir =
                    leftSolid > rightSolid
                      ? 1
                      : rightSolid > leftSolid
                      ? -1
                      : spk.x >= gridMeta.destX + gridMeta.cols * gridMeta.cell * 0.5
                      ? 1
                      : -1;
                  spk.y -= gridMeta.cell * 0.65;
                  spk.vy = -Math.abs(spk.vy) * 0.2;
                  spk.vx = slideDir * (1.5 + Math.random() * 0.9);
                  spk.heat -= 0.08;
                }
              }
            }

            if (spk.y >= gridMeta.floorY) {
              spk.y = gridMeta.floorY;
              spk.vy = -spk.vy * 0.06;
              spk.vx *= 0.72;
              if (Math.abs(spk.vy) < 0.8) {
                spk.vy = 0;
                spk.onFloor = true;
              }
            }
          } else {
            spk.x += spk.vx;
            spk.vx *= 0.82;
            spk.heat -= 0.028;
          }

          if (spk.heat <= 0 || spk.y > h + 40 || spk.x < -40 || spk.x > w + 40) {
            activeSparks.splice(s, 1);
            continue;
          }

          // Color by remaining heat (golden-amber when bulb is ON, cool white/silver when OFF)
          let sr = 255;
          let sg = 238;
          let sb = 100;
          if (!bulbOnRef.current) {
            const lum = Math.round(170 + Math.min(1, spk.heat) * 85);
            sr = lum;
            sg = lum;
            sb = lum;
          } else if (spk.heat <= 0.35) {
            const t = spk.heat / 0.35;
            sr = Math.round(160 + t * 95);
            sg = Math.round(55 + t * 110);
            sb = Math.round(20 + t * 25);
          } else if (spk.heat <= 0.7) {
            const t = (spk.heat - 0.35) / 0.35;
            sr = 255;
            sg = Math.round(165 + t * 73);
            sb = Math.round(45 + t * 55);
          }

          ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${Math.min(1, spk.heat * 2.4).toFixed(3)})`;
          ctx.fillText(spk.char, spk.x, spk.y);
        }
      }
    };

    img.onload = () => {
      const rect = container.getBoundingClientRect();
      computePoints(Math.floor(rect.width), Math.floor(rect.height));
    };

    if (img.complete) {
      const rect = container.getBoundingClientRect();
      computePoints(Math.floor(rect.width), Math.floor(rect.height));
    }

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [imageSrc, cellSize, scrollProgressRef, bulbOnRef, blastOriginRef, togglePalette]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full select-none pointer-events-auto cursor-pointer transition-opacity duration-700 ease-out ${
        isLoading ? "opacity-0" : "opacity-100"
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
