"use client";

import React, { useEffect, useRef } from "react";
import { usePreloader } from "@/context/PreloaderContext";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface AsciiCanvasProps {
  imageSrc?: string;
  cellSize?: number;
  className?: string;
  /** Horizontally center the Thinker sculpture within a full-viewport hero container */
  alignCenter?: boolean;
  /** Optional scroll progress (0..1) from HeroSection to coordinate bulb warm glow & spark cleanup */
  scrollProgressRef?: React.MutableRefObject<number>;
  /** Optional ref updated with exact bulb center & radius in container px for ambient light halo & explosion */
  bulbAnchorRef?: React.MutableRefObject<{ cx: number; cy: number; r: number }>;
  /** Optional ref synced with whether the user toggled the Edison bulb ON/OFF by clicking it */
  bulbOnRef?: React.MutableRefObject<boolean>;
}

interface AsciiPoint {
  x: number;
  y: number;
  origX: number;
  origY: number;
  col: number;
  row: number;
  baseChar: string;
  currentChar: string;
  brightness: number;
  baseAlpha: number;
  colorR: number;
  colorG: number;
  colorB: number;
  glitchTimer: number;
  isWordSlot?: boolean;
  wordIndex?: number;
  isBulb?: boolean;
}

interface ColorRGB {
  r: number;
  g: number;
  b: number;
}

interface RippleWave {
  id: number;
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
  heat: number; // 1.0 (hot) -> 0.0 (cooled out)
  onFloor: boolean;
  lit: boolean; // true = warm yellow/amber, false = unlit white/ivory
}

// Warm ivory and pure white form the interactive ASCII palette.
const COLOR_PALETTE: ColorRGB[] = [
  { r: 230, g: 212, b: 190 }, // 1. Marfil cálido (#E6D4BE)
  { r: 255, g: 255, b: 255 }, // 2. Blanco puro (#FFFFFF)
];

const MATRIX_GLYPHS = [
  "✧", "✱", "✧", "✱", "▪", "❖", "✦", "✧", "⚹", "◇", "◆", "•", "·", "+", "*", "¤", "÷", "×", "▰", "▱"
];

const EMBED_WORD = "D-CREATIVO";

// Density symbols from light to dark (100% original Thinker ramp)
const DENSITY_CHARS = [
  " ", "·", "•", "⚹", "+", "✱", "◇", "❖", "✦", "✱", "✧", "❖", "⚹"
];

export default function AsciiCanvas({
  imageSrc = "/thinker-bulb.jpg",
  cellSize = 6.5,
  className = "",
  alignCenter = false,
  scrollProgressRef,
  bulbAnchorRef,
  bulbOnRef,
}: AsciiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isLoading } = usePreloader();
  const { colorMode, togglePalette } = useColorPalette();
  const colorModeRef = useRef(colorMode);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    if (isLoading) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let isRunning = true;
    let isInViewport = true;

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
        if (!isInViewport) {
          // Never leave frozen sparks behind when scrolled off-screen
          activeSparks.length = 0;
        }
      },
      { rootMargin: "140px" }
    );
    visibilityObserver.observe(container);

    let cachedPoints: AsciiPoint[] = [];
    let lastWidth = 0;
    let lastHeight = 0;
    let activeCellSize = cellSize;
    let maxCols = 0;
    let maxRows = 0;

    const activeWaves: RippleWave[] = [];
    const matrixStreams: MatrixStream[] = [];
    const activeSparks: BulbSpark[] = [];
    let bodyGrid: Uint8Array | null = null;
    let gridMeta = { cols: 0, rows: 0, cell: 1, destX: 0, destY: 0, floorY: 0 };
    let appliedColorMode = colorModeRef.current;
    let hasPendingColorWave = false;
    let bulbGlowProgress = 0;
    let isBulbOn = bulbOnRef ? bulbOnRef.current : true;
    let bulbBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0, centerX: 0, centerY: 0, radius: 0 };
    let figureBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };

    const img = new Image();
    img.src = imageSrc;

    const offscreenCanvas = document.createElement("canvas");
    const offscreenCtx = offscreenCanvas.getContext("2d", { willReadFrequently: true });

    let mouseX = -1000;
    let mouseY = -1000;

    const startTime = performance.now();

    // Calm, slow Matrix Rain streams
    const initMatrixStreams = (numCols: number) => {
      matrixStreams.length = 0;
      const count = Math.min(24, Math.floor(numCols * 0.28));
      for (let i = 0; i < count; i++) {
        matrixStreams.push({
          col: Math.floor(Math.random() * numCols),
          y: Math.random() * 80 - 40,
          speed: 0.08 + Math.random() * 0.12, // Calm, smooth fall
          length: 6 + Math.floor(Math.random() * 8),
        });
      }
    };

    const computePoints = (targetWidth: number, targetHeight: number) => {
      if (!img.complete || img.naturalWidth === 0 || !offscreenCtx) return;

      const topReserve = alignCenter ? Math.max(62, Math.min(78, targetHeight * 0.08)) : 8;
      const bottomReserve = alignCenter ? 0 : 8;
      const availableHeight = Math.max(100, targetHeight - topReserve - bottomReserve);
      const availableWidth = alignCenter
        ? targetWidth >= 1024
          ? Math.min(targetWidth * 0.72, 1120)
          : targetWidth >= 640
          ? Math.min(targetWidth * 0.94, 660)
          : targetWidth * 0.98
        : targetWidth;

      const imgAspect = img.naturalWidth / img.naturalHeight;
      let drawHeight = availableHeight;
      let drawWidth = drawHeight * imgAspect;

      if (drawWidth > availableWidth) {
        drawWidth = availableWidth;
        drawHeight = drawWidth / imgAspect;
      }

      const destX = alignCenter
        ? (targetWidth - drawWidth) * 0.5
        : Math.max(0, (targetWidth - drawWidth) * 0.35);
      // Anchor flush with the very bottom edge when centered in the Hero (ZERO bottom padding/gap!)
      const destY = alignCenter
        ? targetHeight - drawHeight
        : topReserve + (availableHeight - drawHeight) * 0.5;

      // Maintain consistent glyph resolution on narrow/portrait viewports (iPad vertical & phone)
      // so the bulb and filament preserve the exact same shape as on landscape/desktop.
      const minCols = 86;
      const effectiveCellSize = Math.min(cellSize, Math.max(3.0, drawWidth / minCols));
      activeCellSize = effectiveCellSize;
      const cols = Math.floor(drawWidth / effectiveCellSize);
      const rows = Math.floor(drawHeight / effectiveCellSize);

      maxCols = cols;
      maxRows = rows;

      if (cols <= 0 || rows <= 0) return;

      offscreenCanvas.width = cols;
      offscreenCanvas.height = rows;
      offscreenCtx.clearRect(0, 0, cols, rows);
      offscreenCtx.drawImage(img, 0, 0, cols, rows);

      const imgData = offscreenCtx.getImageData(0, 0, cols, rows);
      const data = imgData.data;

      const points: AsciiPoint[] = [];
      const baseCol = COLOR_PALETTE[colorModeRef.current];

      // Embed D-CREATIVO on the stone pedestal base of the statue
      const centerRow = Math.floor(rows * 0.88);
      const centerCol = Math.floor(cols * 0.42);
      const startCol = centerCol - Math.floor(EMBED_WORD.length / 2);
      const endCol = startCol + EMBED_WORD.length - 1;

      // Track bulb bounds for smooth hover detection
      let bulbMinX = Infinity;
      let bulbMaxX = -Infinity;
      let bulbMinY = Infinity;
      let bulbMaxY = -Infinity;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isWord = r === centerRow && c >= startCol && c <= endCol;
          // The light bulb, glowing filament and socket are strictly in the upper region
          const isBulb = (r / rows < 0.345) && (c / cols >= 0.48 && c / cols <= 0.85);

          const idx = (r * cols + c) * 4;
          const red = data[idx];
          const green = data[idx + 1];
          const blue = data[idx + 2];
          const alpha = data[idx + 3];

          let brightness = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;

          if (!isWord) {
            if (alpha < 20) continue;
            // Lower cutoff inside the bulb so thin outer edges never get clipped on smaller screens
            if (brightness < (isBulb ? 0.012 : 0.028)) continue;
          } else {
            brightness = Math.max(0.2, brightness);
          }

          // Gentle gamma curve to bring out bronze muscles and glowing bulb filament
          brightness = Math.min(1, Math.pow(brightness, 0.82) * 1.18);

          const charIndex = Math.min(
            Math.floor(brightness * DENSITY_CHARS.length),
            DENSITY_CHARS.length - 1
          );
          const char = DENSITY_CHARS[charIndex] || ".";

          const posX = destX + c * effectiveCellSize + effectiveCellSize / 2;
          const posY = destY + r * effectiveCellSize + effectiveCellSize / 2;

          if (isBulb) {
            if (posX < bulbMinX) bulbMinX = posX;
            if (posX > bulbMaxX) bulbMaxX = posX;
            if (posY < bulbMinY) bulbMinY = posY;
            if (posY > bulbMaxY) bulbMaxY = posY;
          }

          points.push({
            x: posX,
            y: posY,
            origX: posX,
            origY: posY,
            col: c,
            row: r,
            baseChar: char,
            currentChar: char,
            brightness,
            baseAlpha: Math.min(1, Math.max(0.28, brightness * 1.15)),
            colorR: baseCol.r,
            colorG: baseCol.g,
            colorB: baseCol.b,
            glitchTimer: 0,
            isWordSlot: isWord,
            wordIndex: isWord ? c - startCol : undefined,
            isBulb,
          });
        }
      }

      if (bulbMinX < Infinity) {
        // Compute brightness-weighted centroid of the bulb glass dome (excluding lower metal socket)
        let wSum = 0;
        let wxSum = 0;
        let wySum = 0;
        for (let i = 0; i < points.length; i++) {
          const pt = points[i];
          if (pt.isBulb && pt.row / rows < 0.285 && pt.brightness > 0.22) {
            const w = pt.brightness * pt.brightness;
            wSum += w;
            wxSum += pt.origX * w;
            wySum += pt.origY * w;
          }
        }
        const glassCx = wSum > 0 ? wxSum / wSum : (bulbMinX + bulbMaxX) * 0.5;
        const glassCy = wSum > 0 ? wySum / wSum : (bulbMinY + bulbMaxY) * 0.5;

        bulbBounds = {
          minX: bulbMinX,
          maxX: bulbMaxX,
          minY: bulbMinY,
          maxY: bulbMaxY,
          centerX: glassCx,
          centerY: glassCy,
          radius: Math.max(bulbMaxX - bulbMinX, bulbMaxY - bulbMinY) * 0.54,
        };
        if (bulbAnchorRef) {
          bulbAnchorRef.current = {
            cx: bulbBounds.centerX,
            cy: bulbBounds.centerY,
            r: bulbBounds.radius,
          };
        }
      }

      // Track overall Thinker bounding box so off-figure clicks start the ripple instantly
      let fMinX = Infinity;
      let fMaxX = -Infinity;
      let fMinY = Infinity;
      let fMaxY = -Infinity;
      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        if (pt.origX < fMinX) fMinX = pt.origX;
        if (pt.origX > fMaxX) fMaxX = pt.origX;
        if (pt.origY < fMinY) fMinY = pt.origY;
        if (pt.origY > fMaxY) fMaxY = pt.origY;
      }
      if (fMinX < Infinity) {
        figureBounds = { minX: fMinX, maxX: fMaxX, minY: fMinY, maxY: fMaxY };
      }

      // Build fast O(1) collision grid for the Thinker's silhouette (head, shoulders, back)
      const solidGrid = new Uint8Array(cols * rows);
      let maxBodyY = destY + rows * effectiveCellSize - 4;
      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        if (!pt.isBulb && pt.brightness > 0.14) {
          solidGrid[pt.row * cols + pt.col] = 1;
          if (pt.origY > maxBodyY) maxBodyY = pt.origY;
        }
      }
      bodyGrid = solidGrid;
      gridMeta = {
        cols,
        rows,
        cell: effectiveCellSize,
        destX,
        destY,
        floorY: Math.min(targetHeight - 6, maxBodyY),
      };

      cachedPoints = points;
      initMatrixStreams(cols);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    };

    const handleMouseLeave = () => {
      mouseX = -1000;
      mouseY = -1000;
    };

    // Crisp, immediate fluid wave propagation (no lag when clicking far from Thinker)
    const triggerWaveAt = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      const pxOff = 0;
      const pyOff = 0;
      let clickX = clientX - rect.left - pxOff;
      let clickY = clientY - rect.top - pyOff;

      clickX = Math.max(0, Math.min(rect.width, clickX));
      clickY = Math.max(0, Math.min(rect.height, clickY));

      // Check if the user clicked directly on the Edison bulb to toggle it ON / OFF
      const clickedBulb =
        bulbBounds.radius > 0 &&
        (Math.hypot(clickX - bulbBounds.centerX, clickY - bulbBounds.centerY) <= bulbBounds.radius * 1.18 ||
          (clickX >= bulbBounds.minX - 18 &&
            clickX <= bulbBounds.maxX + 18 &&
            clickY >= bulbBounds.minY - 24 &&
            clickY <= bulbBounds.maxY + 18));

      if (clickedBulb) {
        isBulbOn = !isBulbOn;
        if (bulbOnRef) bulbOnRef.current = isBulbOn;
      } else {
        // Only change global ASCII palette when clicking outside the bulb switch
        const nextColor = COLOR_PALETTE[(colorModeRef.current + 1) % COLOR_PALETTE.length];
        togglePalette();

        // Pre-advance radius to nearest point on the Thinker so far clicks hit immediately with zero lag
        const clampedX = Math.max(figureBounds.minX, Math.min(figureBounds.maxX, clickX));
        const clampedY = Math.max(figureBounds.minY, Math.min(figureBounds.maxY, clickY));
        const minDistToFigure = Math.hypot(clickX - clampedX, clickY - clampedY);
        const startRadius = Math.max(0, minDistToFigure - 18);
        const maxR = Math.hypot(rect.width, rect.height) * 1.35;

        activeWaves.push({
          id: Date.now() + Math.random(),
          x: clickX,
          y: clickY,
          radius: startRadius,
          maxRadius: maxR,
          speed: 17.5, // Fast, silky wave sweep
          toColor: nextColor,
        });
        hasPendingColorWave = true;
      }

      if (clickedBulb && cachedPoints.length > 0) {
        const bulbPts = cachedPoints.filter((p) => p.isBulb && p.brightness > 0.18);
        const spawnCount = Math.min(26, bulbPts.length);
        for (let s = 0; s < spawnCount; s++) {
          if (activeSparks.length >= 90) activeSparks.shift();
          const src = bulbPts[Math.floor(Math.random() * bulbPts.length)];
          const angle = Math.atan2(src.origY - bulbBounds.centerY, src.origX - bulbBounds.centerX);
          const speed = 0.7 + Math.random() * 1.4;
          activeSparks.push({
            x: src.origX,
            y: src.origY,
            vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 1.4,
            vy: Math.sin(angle) * speed * 0.6 - Math.random() * 1.6,
            char: src.baseChar || "*",
            heat: 1.0,
            onFloor: false,
            lit: isBulbOn,
          });
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (scrollProgressRef) {
        const sp = scrollProgressRef.current;
        if (sp < 0.38 || sp > 0.72) return;
      }
      e.stopPropagation();
      triggerWaveAt(e.clientX, e.clientY);
    };

    const handleGlobalPointerDown = (e: PointerEvent) => {
      if (scrollProgressRef) {
        const sp = scrollProgressRef.current;
        if (sp < 0.38 || sp > 0.72) return;
      }
      const rect = container.getBoundingClientRect();
      if (
        e.clientX >= rect.left - 40 &&
        e.clientX <= rect.right + 40 &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        const target = e.target as HTMLElement | null;
        if (
          target?.tagName === "BUTTON" ||
          target?.tagName === "A" ||
          target?.closest("button") ||
          target?.closest("a")
        ) {
          return;
        }
        triggerWaveAt(e.clientX, e.clientY);
      }
    };

    container.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerdown", handleGlobalPointerDown);

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mouseleave", handleMouseLeave);

    const render = () => {
      if (!isRunning) return;

      if (!isInViewport) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const spVal = scrollProgressRef ? scrollProgressRef.current : 0.55;
      const isInteractiveNow = !scrollProgressRef || (spVal >= 0.38 && spVal <= 0.72);
      if (isInteractiveNow) {
        if (container.getAttribute("title") !== "Haz clic para expandir una onda de color") {
          container.setAttribute("title", "Haz clic para expandir una onda de color");
        }
      } else if (container.hasAttribute("title")) {
        container.removeAttribute("title");
      }

      // Clear any residual sparks immediately when scrolling outside the Thinker showcase window!
      if (scrollProgressRef && (spVal < 0.32 || spVal > 0.78)) {
        if (activeSparks.length > 0) activeSparks.length = 0;
        if (lastWidth > 0 && lastHeight > 0) {
          ctx.clearRect(0, 0, lastWidth, lastHeight);
        }
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetWidth = Math.floor(rect.width);
      const targetHeight = Math.floor(rect.height);

      if (targetWidth > 0 && targetHeight > 0) {
        if (targetWidth !== lastWidth || targetHeight !== lastHeight) {
          lastWidth = targetWidth;
          lastHeight = targetHeight;
          canvas.width = targetWidth * dpr;
          canvas.height = targetHeight * dpr;
          canvas.style.width = `${targetWidth}px`;
          canvas.style.height = `${targetHeight}px`;
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.scale(dpr, dpr);
          activeSparks.length = 0;
          computePoints(targetWidth, targetHeight);
        }

        if (cachedPoints.length === 0 && img.complete && img.naturalWidth > 0) {
          computePoints(targetWidth, targetHeight);
        }

        if (cachedPoints.length > 0) {
          ctx.clearRect(0, 0, targetWidth, targetHeight);
          ctx.font = `600 ${activeCellSize}px var(--font-geist-mono), monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          const pxOff = 0;
          const pyOff = 0;

          if (appliedColorMode !== colorModeRef.current) {
            if (!hasPendingColorWave) {
              activeWaves.push({
                id: Date.now() + Math.random(),
                x: targetWidth * 0.5,
                y: targetHeight * 0.5,
                radius: 0,
                maxRadius: Math.hypot(targetWidth, targetHeight),
                speed: 12,
                toColor: COLOR_PALETTE[colorModeRef.current],
              });
            }
            appliedColorMode = colorModeRef.current;
            hasPendingColorWave = false;
          }

          const mouseRadius = 105;
          const waveWidth = 90; // Wide liquid wave ripple
          const hoverColor = COLOR_PALETTE[(colorModeRef.current + 1) % COLOR_PALETTE.length];

          // 1. Update active color shockwaves
          for (let w = activeWaves.length - 1; w >= 0; w--) {
            const wave = activeWaves[w];
            wave.radius += wave.speed;
            if (wave.radius > wave.maxRadius) {
              for (let i = 0; i < cachedPoints.length; i++) {
                cachedPoints[i].colorR = wave.toColor.r;
                cachedPoints[i].colorG = wave.toColor.g;
                cachedPoints[i].colorB = wave.toColor.b;
              }
              activeWaves.splice(w, 1);
            }
          }

          // 2. Update Matrix Rain Streams (slow and smooth)
          for (let s = 0; s < matrixStreams.length; s++) {
            const stream = matrixStreams[s];
            stream.y += stream.speed;
            if (stream.y > maxRows + stream.length) {
              stream.y = -Math.random() * 25;
              stream.col = Math.floor(Math.random() * maxCols);
              stream.speed = 0.08 + Math.random() * 0.12;
              stream.length = 6 + Math.floor(Math.random() * 8);
            }
          }

          // Periodic D-CREATIVO embed cycle: 6.0 seconds total, active for 3.2 seconds
          const now = performance.now();
          const cycleTime = ((now - startTime) / 1000) % 6.0;
          const isWordActive = cycleTime < 3.4;

          // Hover detection for the Edison bulb (foco)
          let isHoveringBulb = false;
          if (mouseX >= 0 && mouseY >= 0 && bulbBounds.radius > 0) {
            const adjX = mouseX - pxOff;
            const adjY = mouseY - pyOff;
            const distToBulb = Math.hypot(adjX - bulbBounds.centerX, adjY - bulbBounds.centerY);
            if (
              distToBulb <= bulbBounds.radius ||
              (adjX >= bulbBounds.minX - 16 &&
                adjX <= bulbBounds.maxX + 16 &&
                adjY >= bulbBounds.minY - 24 &&
                adjY <= bulbBounds.maxY + 15)
            ) {
              isHoveringBulb = true;
            }
          }

          // Coquette warm golden illumination as soon as the Thinker forms (only when bulb is turned ON!)
          let formedBulbGlow = 0;
          if (scrollProgressRef && isBulbOn) {
            if (spVal >= 0.40 && spVal <= 0.72) {
              const rampIn = Math.min(1, (spVal - 0.40) / 0.08);
              const preExplodeBoost = spVal > 0.62 ? Math.min(0.25, ((spVal - 0.62) / 0.08) * 0.25) : 0;
              const breathe = 0.80 + Math.sin(now * 0.0045) * 0.08;
              formedBulbGlow = Math.min(1.0, rampIn * breathe + preExplodeBoost);
            }
          }

          // Smooth warm glow transition (organic incandescent heating/cooling; off when bulb switched off)
          const targetBulbGlow = isBulbOn ? Math.max(isHoveringBulb ? 1.0 : 0.0, formedBulbGlow) : 0.0;
          bulbGlowProgress += (targetBulbGlow - bulbGlowProgress) * 0.12;

          // 3. Render ASCII Points with Matrix stream & hover dynamics (100% original Thinker!)
          const numPoints = cachedPoints.length;
          for (let i = 0; i < numPoints; i++) {
            const pt = cachedPoints[i];
            let posX = pt.origX + pxOff;
            let posY = pt.origY + pyOff;
            let alpha = pt.baseAlpha;
            let r = pt.colorR;
            let g = pt.colorG;
            let b = pt.colorB;
            let displayChar = pt.currentChar;

            // Check Matrix rain stream
            for (let s = 0; s < matrixStreams.length; s++) {
              const stream = matrixStreams[s];
              if (stream.col === pt.col) {
                const distY = pt.row - stream.y;
                if (distY >= 0 && distY <= stream.length) {
                  // Head of stream: glowing glyph
                  if (distY < 1.4) {
                    alpha = 1.0;
                    displayChar = MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];
                    r = Math.min(255, r + 80);
                    g = Math.min(255, g + 80);
                    b = Math.min(255, b + 80);
                  } else if (distY < 4) {
                    alpha = Math.min(1, alpha + 0.3);
                  }
                  break;
                }
              }
            }

            // Subtle random glyph mutation (reduced frequency for calm Matrix flow)
            if (pt.glitchTimer > 0) {
              pt.glitchTimer--;
              if (pt.glitchTimer === 0) {
                pt.currentChar = pt.baseChar;
              }
            } else if (Math.random() < 0.0015) {
              pt.currentChar = MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];
              pt.glitchTimer = 10 + Math.floor(Math.random() * 20);
            }

            // Embedded "D-CREATIVO" strictly as pure ASCII characters on the pedestal
            if (pt.isWordSlot && typeof pt.wordIndex === "number") {
              if (isWordActive) {
                if (cycleTime < 0.35 || cycleTime > 3.0) {
                  displayChar = Math.random() > 0.4 ? EMBED_WORD[pt.wordIndex] : MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];
                } else {
                  displayChar = EMBED_WORD[pt.wordIndex];
                }
                alpha = 1.0;
                r = 255;
                g = 255;
                b = 255;
              } else {
                displayChar = pt.baseChar || ".";
                alpha = 0.35;
              }
            }

            // Apply active ripple wave effects
            for (let w = 0; w < activeWaves.length; w++) {
              const wave = activeWaves[w];
              const wdx = pt.origX - wave.x;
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
                const normDelta = delta / waveWidth; // -1 to 1
                const crestForce = Math.sin((1 - Math.abs(normDelta)) * Math.PI * 0.5);
                const displacement = crestForce * 6.5;

                const dirX = wdx / (dist || 1);
                const dirY = wdy / (dist || 1);
                posX += dirX * displacement;
                posY += dirY * displacement;

                // Fluid cross-fade color blending as wave washes through
                const blend = (normDelta + 1) * 0.5; // 0 to 1
                r = Math.round(pt.colorR * blend + wave.toColor.r * (1 - blend));
                g = Math.round(pt.colorG * blend + wave.toColor.g * (1 - blend));
                b = Math.round(pt.colorB * blend + wave.toColor.b * (1 - blend));

                alpha = Math.min(1, alpha + crestForce * 0.45);
              }
            }

            // Brush the statue with the opposite palette color while preserving the wave motion.
            if (mouseX >= 0 && mouseY >= 0) {
              const dx = mouseX - (pt.origX + pxOff);
              const dy = mouseY - (pt.origY + pyOff);
              const dist = Math.sqrt(dx * dx + dy * dy);

              if (dist < mouseRadius) {
                const hoverFactor = 1 - dist / mouseRadius;
                alpha = Math.min(1, alpha + hoverFactor * 0.45);
                posX += (dx / (dist || 1)) * -4.0 * hoverFactor;
                posY += (dy / (dist || 1)) * -4.0 * hoverFactor;
                const colorBlend = Math.min(1, hoverFactor * 1.35);
                r = Math.round(r * (1 - colorBlend) + hoverColor.r * colorBlend);
                g = Math.round(g * (1 - colorBlend) + hoverColor.g * colorBlend);
                b = Math.round(b * (1 - colorBlend) + hoverColor.b * colorBlend);
              }
            }

            // Warm incandescent golden-amber glow when cursor is hovering over the bulb (foco)
            if (pt.isBulb && bulbGlowProgress > 0.002) {
              const p = bulbGlowProgress;
              const br = pt.brightness;
              let yR: number;
              let yG: number;
              let yB: number;

              if (br > 0.60) {
                // Core filament: brilliant incandescent warm golden-yellow
                const t = (br - 0.60) / 0.40;
                yR = 255;
                yG = Math.round(235 + t * 20); // 235 -> 255
                yB = Math.round(75 + t * 95);  // 75 -> 170 (luminous warm core)
              } else if (br > 0.25) {
                // Filament coils & inner glass: rich amber gold
                const t = (br - 0.25) / 0.35;
                yR = 255;
                yG = Math.round(180 + t * 55); // 180 -> 235
                yB = Math.round(15 + t * 60);  // 15 -> 75
              } else {
                // Outer glass perimeter & ambient warm halo
                const t = Math.max(0, br / 0.25);
                yR = Math.round(240 + t * 15); // 240 -> 255
                yG = Math.round(140 + t * 40); // 140 -> 180
                yB = Math.round(5 + t * 10);   // 5 -> 15
              }

              // Smoothly blend from active ivory or white to the incandescent bulb glow.
              r = Math.round(r * (1 - p) + yR * p);
              g = Math.round(g * (1 - p) + yG * p);
              b = Math.round(b * (1 - p) + yB * p);

              // Organic filament shimmer when illuminated
              if (br > 0.45) {
                const shimmer = Math.sin(now * 0.008 + pt.row * 0.35 + pt.col * 0.2) * 0.05;
                alpha = Math.min(1.0, alpha + p * 0.28 + shimmer);
              } else {
                alpha = Math.min(1.0, alpha + p * 0.16);
              }
            }

            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            ctx.fillText(displayChar, posX, posY);
          }
        }
      }

      // Simulate and render intelligent lightbulb sparks with Thinker silhouette collision
      if (activeSparks.length > 0) {
        for (let s = activeSparks.length - 1; s >= 0; s--) {
          const sp = activeSparks[s];

          if (!sp.onFloor) {
            sp.vy += 0.42; // Crisp gravity so sparks cascade down naturally
            sp.vx *= 0.985;
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.heat -= 0.014; // Strictly cool down every frame (never infinite!)

            // Check collision with the Thinker's head, shoulders, and back
            if (bodyGrid && gridMeta.cols > 0) {
              const col = Math.floor((sp.x - gridMeta.destX) / gridMeta.cell);
              const row = Math.floor((sp.y - gridMeta.destY) / gridMeta.cell);
              if (col >= 2 && col < gridMeta.cols - 2 && row >= 0 && row < gridMeta.rows) {
                if (bodyGrid[row * gridMeta.cols + col] === 1 && sp.vy > 0) {
                  // Sample wider 2-cell slope so sparks roll cleanly OUT of concave neck/shoulder pockets!
                  const leftSolid =
                    (bodyGrid[row * gridMeta.cols + (col - 1)] === 1 ? 1 : 0) +
                    (bodyGrid[row * gridMeta.cols + (col - 2)] === 1 ? 1 : 0);
                  const rightSolid =
                    (bodyGrid[row * gridMeta.cols + (col + 1)] === 1 ? 1 : 0) +
                    (bodyGrid[row * gridMeta.cols + (col + 2)] === 1 ? 1 : 0);
                  const slideDir =
                    leftSolid > rightSolid ? 1 : rightSolid > leftSolid ? -1 : sp.vx >= 0 ? 1 : -1;

                  sp.y -= gridMeta.cell * 0.65;
                  sp.vy = -Math.abs(sp.vy) * 0.26 - 0.55;
                  sp.vx = sp.vx * 0.5 + slideDir * (1.25 + Math.random() * 1.1);
                  // Strictly decrease heat on bounce (NEVER Math.max clamp upward!)
                  sp.heat -= 0.04;
                }
              }
            }

            // Floor collision where the character cuts off
            if (sp.y >= gridMeta.floorY) {
              sp.y = gridMeta.floorY;
              sp.vy = -sp.vy * 0.06;
              sp.vx *= 0.72;
              if (Math.abs(sp.vy) < 0.8) {
                sp.vy = 0;
                sp.onFloor = true;
              }
            }
          } else {
            // Settle and cool down briskly on the floor
            sp.x += sp.vx;
            sp.vx *= 0.82;
            sp.heat -= 0.028;
          }

          if (sp.heat <= 0 || sp.y > targetHeight + 40 || sp.x < -40 || sp.x > targetWidth + 40) {
            activeSparks.splice(s, 1);
            continue;
          }

          // Color by remaining heat: warm yellow/amber when bulb is ON, cool ivory/white when bulb is OFF
          let sr = 255;
          let sg = 255;
          let sb = 255;
          if (sp.lit) {
            sg = 238;
            sb = 100;
            if (sp.heat <= 0.35) {
              const t = sp.heat / 0.35;
              sr = Math.round(160 + t * 95);
              sg = Math.round(55 + t * 110);
              sb = Math.round(20 + t * 25);
            } else if (sp.heat <= 0.7) {
              const t = (sp.heat - 0.35) / 0.35;
              sr = 255;
              sg = Math.round(165 + t * 73);
              sb = Math.round(45 + t * 55);
            }
          } else {
            // Unlit glass/ivory shards matching active palette
            const activeCol = COLOR_PALETTE[colorModeRef.current];
            sr = activeCol.r;
            sg = activeCol.g;
            sb = activeCol.b;
          }

          const sAlpha = Math.min(1, sp.heat * 2.4);
          ctx.fillStyle = `rgba(${sr}, ${sg}, ${sb}, ${sAlpha})`;
          ctx.fillText(sp.char, sp.x, sp.y);
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    img.onload = () => {
      const rect = container.getBoundingClientRect();
      computePoints(Math.floor(rect.width), Math.floor(rect.height));
    };

    if (img.complete) {
      const rect = container.getBoundingClientRect();
      computePoints(Math.floor(rect.width), Math.floor(rect.height));
    }

    render();

    return () => {
      isRunning = false;
      visibilityObserver.disconnect();
      container.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerdown", handleGlobalPointerDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, [imageSrc, cellSize, isLoading, togglePalette, alignCenter, scrollProgressRef, bulbAnchorRef, bulbOnRef]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full select-none pointer-events-auto cursor-pointer transition-opacity duration-700 ease-out ${isLoading ? "opacity-0" : "opacity-100"
        } ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
