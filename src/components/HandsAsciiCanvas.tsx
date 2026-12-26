"use client";

import React, { useEffect, useRef, useState } from "react";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface HandsAsciiCanvasProps {
  imageSrc: string;
  align?: "left" | "right";
  color?: "ivory" | "white";
  cellSize?: number;
  className?: string;
}

interface AsciiPoint {
  x: number;
  y: number;
  char: string;
  brightness: number;
  baseAlpha: number;
}

export default function HandsAsciiCanvas({
  imageSrc,
  align = "left",
  color = "ivory",
  cellSize = 7.5,
  className = "",
}: HandsAsciiCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const { colorMode, togglePalette } = useColorPalette();
  const colorModeRef = useRef(colorMode);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  const densityChars = [
    " ", "·", "•", "⚹", "+", "✱", "◇", "❖", "✦", "✱", "✧", "❖", "⚹"
  ];

  // IntersectionObserver to only compute & animate when footer is in viewport
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(entry.isIntersecting);
        });
      },
      { threshold: 0.05 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let isRunning = true;
    let needsRedraw = true;

    let cachedPoints: AsciiPoint[] = [];
    let lastWidth = 0;
    let lastHeight = 0;
    let currentCellSize = cellSize;
    let renderedColorMode = colorModeRef.current;
    let colorWave: {
      fromMode: 0 | 1;
      toMode: 0 | 1;
      originX: number;
      originY: number;
      radius: number;
      maxRadius: number;
      speed: number;
      seed: number;
    } | null = null;
    let lastClickOrigin: { x: number; y: number } | null = null;

    const img = new Image();
    img.src = imageSrc;

    const offscreenCanvas = document.createElement("canvas");
    const offscreenCtx = offscreenCanvas.getContext("2d", { willReadFrequently: true });

    let mouseX = -1000;
    let mouseY = -1000;

    const computePoints = (targetWidth: number, targetHeight: number) => {
      if (!img.complete || img.naturalWidth === 0 || !offscreenCtx) return;

      const imgAspect = img.naturalWidth / img.naturalHeight;
      let drawWidth = targetWidth;
      let drawHeight = drawWidth / imgAspect;

      if (drawHeight > targetHeight * 0.92) {
        drawHeight = targetHeight * 0.92;
        drawWidth = drawHeight * imgAspect;
      }

      // Align image horizontally
      let destX = 0;
      if (align === "right") {
        destX = targetWidth - drawWidth;
      }

      // Vertical offset to make the two hands meet harmoniously at the center
      const extraH = Math.max(0, targetHeight - drawHeight);
      let destY = extraH * 0.5;
      if (align === "left") {
        destY = extraH * 0.18; // Left hand sits higher so its descending finger aligns
      } else {
        destY = extraH * 0.68; // Right hand sits lower so its ascending finger aligns
      }

      const effectiveCellSize =
        targetWidth < 260
          ? Math.max(5, cellSize * 0.68)
          : targetWidth > 680
          ? Math.min(cellSize * 1.65, cellSize * (targetWidth / 640))
          : cellSize;
      currentCellSize = effectiveCellSize;
      const cols = Math.floor(drawWidth / effectiveCellSize);
      const rows = Math.floor(drawHeight / effectiveCellSize);

      if (cols <= 0 || rows <= 0) return;

      offscreenCanvas.width = cols;
      offscreenCanvas.height = rows;
      offscreenCtx.clearRect(0, 0, cols, rows);
      offscreenCtx.drawImage(img, 0, 0, cols, rows);

      const imgData = offscreenCtx.getImageData(0, 0, cols, rows);
      const data = imgData.data;

      const points: AsciiPoint[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = (r * cols + c) * 4;
          const red = data[idx];
          const green = data[idx + 1];
          const blue = data[idx + 2];
          const alpha = data[idx + 3];

          // Ignore transparent / near transparent pixels
          if (alpha < 30) continue;

          const brightness = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
          if (brightness < 0.06) continue;

          const charIndex = Math.min(
            Math.floor(brightness * densityChars.length),
            densityChars.length - 1
          );
          const char = densityChars[charIndex];
          if (!char || char === " ") continue;

          const posX = destX + c * effectiveCellSize + effectiveCellSize / 2;
          const posY = destY + r * effectiveCellSize + effectiveCellSize / 2;

          points.push({
            x: posX,
            y: posY,
            char,
            brightness,
            baseAlpha: Math.min(1, Math.max(0.25, brightness * 1.2)),
          });
        }
      }

      cachedPoints = points;
      needsRedraw = true;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
      needsRedraw = true;
    };

    const handleMouseLeave = () => {
      mouseX = -1000;
      mouseY = -1000;
      needsRedraw = true;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      lastClickOrigin = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      togglePalette();
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    container.addEventListener("pointerdown", handlePointerDown);

    const render = () => {
      if (!isRunning) return;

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
          computePoints(targetWidth, targetHeight);
        }

        if (!colorWave && renderedColorMode !== colorModeRef.current) {
          const originX = lastClickOrigin?.x ?? (align === "left" ? targetWidth * 0.85 : targetWidth * 0.15);
          const originY = lastClickOrigin?.y ?? targetHeight * 0.48;
          lastClickOrigin = null;
          const maxRadius = Math.hypot(
            Math.max(originX, targetWidth - originX),
            Math.max(originY, targetHeight - originY)
          ) * 1.18;
          colorWave = {
            fromMode: renderedColorMode,
            toMode: colorModeRef.current,
            originX,
            originY,
            radius: 0,
            maxRadius,
            // Fast crisp ripple (~320-400ms total instead of ~1s)
            speed: Math.max(24, maxRadius / 22),
            seed: Math.random() * Math.PI * 2,
          };
          needsRedraw = true;
        }

        if (colorWave) {
          colorWave.radius += colorWave.speed;
          needsRedraw = true;
          if (colorWave.radius > colorWave.maxRadius) {
            renderedColorMode = colorWave.toMode;
            colorWave = null;
          }
        }

        if (needsRedraw && cachedPoints.length > 0) {
          ctx.clearRect(0, 0, targetWidth, targetHeight);
          ctx.font = `500 ${currentCellSize}px var(--font-dm-mono), monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          const mouseRadius = 65;
          const isWhite = (color === "white") !== Boolean(renderedColorMode);
          const baseColor = isWhite
            ? { r: 255, g: 255, b: 255 }
            : { r: 230, g: 212, b: 190 };
          const hoverColor = isWhite
            ? { r: 230, g: 212, b: 190 }
            : { r: 255, g: 255, b: 255 };

          for (let i = 0; i < cachedPoints.length; i++) {
            const pt = cachedPoints[i];
            const dx = mouseX - pt.x;
            const dy = mouseY - pt.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            let posX = pt.x;
            let posY = pt.y;
            let alpha = pt.baseAlpha;
            let r = baseColor.r;
            let g = baseColor.g;
            let b = baseColor.b;

            if (colorWave) {
              const rdx = pt.x - colorWave.originX;
              const rdy = pt.y - colorWave.originY;
              const rd = Math.sqrt(rdx * rdx + rdy * rdy) || 1;
              const rang = Math.atan2(rdy, rdx);
              // Exact irregular organic shockwave contour from HeroThinkerUnified bulb-land ripple
              const wob =
                Math.sin(rang * 3 + 1.7 + colorWave.seed) * 0.1 +
                Math.sin(rang * 7 + 0.4 + colorWave.seed) * 0.06 +
                Math.sin(rang * 13 + colorWave.seed) * 0.03;
              const waveFront = colorWave.radius * (1 + wob);
              const ringW = Math.max(28, currentCellSize * 8.5);
              const ringT = Math.min(1, colorWave.radius / Math.max(1, colorWave.maxRadius));
              const ringFade = 1 - Math.max(0, Math.min(1, (ringT - 0.55) / 0.45));
              const dR = (rd - waveFront) / ringW;
              const crest = Math.exp(-dR * dR) * ringFade;

              if (rd <= waveFront) {
                const targetIsWhite = (color === "white") !== Boolean(colorWave.toMode);
                const targetColor = targetIsWhite
                  ? { r: 255, g: 255, b: 255 }
                  : { r: 230, g: 212, b: 190 };
                r = targetColor.r;
                g = targetColor.g;
                b = targetColor.b;
              }
              if (crest > 0.02) {
                posX += (rdx / rd) * crest * 11;
                posY += (rdy / rd) * crest * 11;
                alpha = Math.min(1, alpha + crest * 0.5);
                r = Math.min(255, Math.round(r + (255 - r) * crest * 0.65));
                g = Math.min(255, Math.round(g + (240 - g) * crest * 0.58));
                b = Math.min(255, Math.round(b + (200 - b) * crest * 0.4));
              }
            }

            if (dist < mouseRadius) {
              const hoverFactor = 1 - dist / mouseRadius;
              alpha = Math.min(1, pt.baseAlpha + hoverFactor * 0.45);
              posX += (dx / (dist || 1)) * -3.5 * hoverFactor;
              posY += (dy / (dist || 1)) * -3.5 * hoverFactor;
              const colorBlend = Math.min(1, hoverFactor * 1.35);
              r = Math.round(r * (1 - colorBlend) + hoverColor.r * colorBlend);
              g = Math.round(g * (1 - colorBlend) + hoverColor.g * colorBlend);
              b = Math.round(b * (1 - colorBlend) + hoverColor.b * colorBlend);
            }
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            ctx.fillText(pt.char, posX, posY);
          }

          if (mouseX < 0 || mouseY < 0) {
            needsRedraw = false;
          }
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
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      container.removeEventListener("pointerdown", handlePointerDown);
      cancelAnimationFrame(animationFrameId);
    };
  }, [imageSrc, align, color, cellSize, isVisible, togglePalette]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full select-none pointer-events-auto cursor-pointer ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
