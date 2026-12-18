"use client";

import React, { useEffect, useRef, useState } from "react";

interface FingerSparksCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  leftHandRef: React.RefObject<HTMLDivElement | null>;
  rightHandRef: React.RefObject<HTMLDivElement | null>;
}

interface Point {
  x: number;
  y: number;
}

interface BranchBolt {
  points: Point[];
  color: "blue" | "yellow";
}

interface BoltSnapshot {
  blueMain: Point[];
  yellowMain: Point[];
  branches: BranchBolt[];
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: "blue" | "yellow";
}

// Exact normalized fingertip coordinates & aspect ratios from the hand source images
const LEFT_HAND_META = {
  aspect: 807 / 410,
  tipNormX: 0.9886,
  tipNormY: 0.7448,
  align: "left" as const,
  yOffsetFactor: 0.18,
};

const RIGHT_HAND_META = {
  aspect: 829 / 450,
  tipNormX: 0.0058,
  tipNormY: 0.3405,
  align: "right" as const,
  yOffsetFactor: 0.68,
};

/**
 * Replicates HandsAsciiCanvas layout math to find the exact screen position of a fingertip.
 */
function getFingertipScreenPos(
  handEl: HTMLElement | null,
  containerRect: DOMRect,
  meta: typeof LEFT_HAND_META | typeof RIGHT_HAND_META
): Point | null {
  if (!handEl) return null;
  const targetWidth = handEl.clientWidth;
  const targetHeight = handEl.clientHeight;
  if (targetWidth <= 0 || targetHeight <= 0) return null;

  let drawWidth = targetWidth;
  let drawHeight = drawWidth / meta.aspect;

  if (drawHeight > targetHeight * 0.92) {
    drawHeight = targetHeight * 0.92;
    drawWidth = drawHeight * meta.aspect;
  }

  const destX = meta.align === "right" ? targetWidth - drawWidth : 0;
  const extraH = Math.max(0, targetHeight - drawHeight);
  const destY = extraH * meta.yOffsetFactor;

  const localX = destX + drawWidth * meta.tipNormX;
  const localY = destY + drawHeight * meta.tipNormY;

  const handRect = handEl.getBoundingClientRect();
  return {
    x: handRect.left - containerRect.left + (localX / targetWidth) * handRect.width,
    y: handRect.top - containerRect.top + (localY / targetHeight) * handRect.height,
  };
}

/**
 * Builds an irregular jagged lightning bolt between two points using midpoint displacement.
 */
function buildJaggedBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  depth: number,
  archBias = 0
): Point[] {
  let points: Point[] = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];

  let curDisp = displace;
  for (let d = 0; d < depth; d++) {
    const next: Point[] = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const jitter = (Math.random() - 0.5) * 2 * curDisp + (d === 0 ? archBias : 0);
      next.push({ x: mx + nx * jitter, y: my + ny * jitter });
      next.push(b);
    }
    points = next;
    curDisp *= 0.58;
  }

  return points;
}

function generateSnapshot(
  left: Point,
  right: Point,
  isMobile: boolean
): BoltSnapshot {
  const span = Math.max(16, Math.hypot(right.x - left.x, right.y - left.y));
  const maxDisp = Math.min(isMobile ? 24 : 44, span * 0.25);

  // Two distinct intertwined bolts (one electric blue, one golden yellow) with opposite initial arch
  const archDir = Math.random() > 0.5 ? 1 : -1;
  const blueMain = buildJaggedBolt(
    left.x,
    left.y,
    right.x,
    right.y,
    maxDisp,
    5,
    archDir * maxDisp * 0.35
  );
  const yellowMain = buildJaggedBolt(
    left.x,
    left.y,
    right.x,
    right.y,
    maxDisp * 0.95,
    5,
    -archDir * maxDisp * 0.35
  );

  // Create organic offshoot forks branching out from middle vertices
  const branches: BranchBolt[] = [];
  const addForks = (source: Point[], color: "blue" | "yellow") => {
    const startIdx = Math.floor(source.length * 0.22);
    const endIdx = Math.floor(source.length * 0.78);
    const forkCount = isMobile ? 1 : 2;

    for (let f = 0; f < forkCount; f++) {
      if (endIdx <= startIdx) continue;
      const idx = startIdx + Math.floor(Math.random() * (endIdx - startIdx));
      const origin = source[idx];
      const angle = (Math.random() > 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.85);
      const length = Math.min(isMobile ? 26 : 52, span * (0.14 + Math.random() * 0.14));
      const endX = origin.x + Math.cos(angle) * length * (Math.random() > 0.5 ? 1 : -1) * 0.6;
      const endY = origin.y + Math.sin(angle) * length;

      branches.push({
        points: buildJaggedBolt(origin.x, origin.y, endX, endY, length * 0.35, 3),
        color,
      });
    }
  };

  addForks(blueMain, "blue");
  addForks(yellowMain, "yellow");

  return { blueMain, yellowMain, branches };
}

export default function FingerSparksCanvas({
  containerRef,
  leftHandRef,
  rightHandRef,
}: FingerSparksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setIsVisible(entry.isIntersecting));
      },
      { threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  useEffect(() => {
    if (!isVisible) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsedSinceRegen = 999;
    let cycleTimer = 0;
    let cycleDuration = 2600; // Wait between sparks (ms)
    let burstDuration = 520;  // How long each spark burst lasts (ms)
    let currentSnapshot: BoltSnapshot | null = null;
    let prevSnapshot: BoltSnapshot | null = null;
    let lastLeft: Point | null = null;
    let lastRight: Point | null = null;
    const particles: SparkParticle[] = [];

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    const strokeBolt = (
      pts: Point[],
      glowColor: string,
      coreColor: string,
      width: number,
      blur: number,
      alpha: number
    ) => {
      if (pts.length < 2 || alpha <= 0.02) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Colored outer glow pass
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = width * 2.2;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = blur;
      ctx.stroke();

      // Bright inner core pass
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = width * 0.75;
      ctx.shadowBlur = blur * 0.4;
      ctx.stroke();
      ctx.restore();
    };

    const drawBloom = (
      x: number,
      y: number,
      radius: number,
      innerColor: string,
      midColor: string
    ) => {
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.35, midColor);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    const render = (now: number) => {
      const dt = Math.min(64, now - lastTime);
      lastTime = now;
      elapsedSinceRegen += dt;
      cycleTimer += dt;

      if (cycleTimer >= cycleDuration + burstDuration) {
        cycleTimer = 0;
        cycleDuration = 2200 + Math.random() * 1600;
        burstDuration = 420 + Math.random() * 240;
      }

      // 0 when resting, 0..1 envelope during the brief spark burst
      let burstEnvelope = 0;
      if (cycleTimer >= cycleDuration) {
        const t = (cycleTimer - cycleDuration) / burstDuration;
        burstEnvelope = Math.sin(t * Math.PI);
      }

      const w = container.clientWidth;
      const h = container.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const containerRect = container.getBoundingClientRect();
      const left = getFingertipScreenPos(leftHandRef.current, containerRect, LEFT_HAND_META);
      const right = getFingertipScreenPos(rightHandRef.current, containerRect, RIGHT_HAND_META);

      if (left && right) {
        const isMobile = w < 640;
        const regenIntervalMs = 155; // Deliberate, readable electrical pulse (~6.5Hz)

        // Check if hands shifted significantly during scroll so bolts stay locked to fingertips
        const moved =
          !lastLeft ||
          !lastRight ||
          Math.hypot(left.x - lastLeft.x, left.y - lastLeft.y) > 3 ||
          Math.hypot(right.x - lastRight.x, right.y - lastRight.y) > 3;

        if (!currentSnapshot || elapsedSinceRegen >= regenIntervalMs || moved) {
          prevSnapshot = currentSnapshot;
          currentSnapshot = generateSnapshot(left, right, isMobile);
          if (elapsedSinceRegen >= regenIntervalMs) {
            elapsedSinceRegen = 0;

            // Emit subtle blue & yellow sparks along the active arc
            if (particles.length < 24) {
              const burstCount = isMobile ? 2 : 3;
              for (let k = 0; k < burstCount; k++) {
                const t = 0.15 + Math.random() * 0.7;
                particles.push({
                  x: left.x + (right.x - left.x) * t + (Math.random() - 0.5) * 10,
                  y: left.y + (right.y - left.y) * t + (Math.random() - 0.5) * 14,
                  vx: (Math.random() - 0.5) * 0.7,
                  vy: (Math.random() - 0.5) * 0.7 - 0.15,
                  life: 0,
                  maxLife: 24 + Math.random() * 22,
                  size: isMobile ? 1.3 : 1.7,
                  color: Math.random() > 0.5 ? "blue" : "yellow",
                });
              }
            }
          }
          lastLeft = left;
          lastRight = right;
        }

        // Crossfade between previous & current snapshot for silky organic motion
        const fadeIn = Math.min(1, elapsedSinceRegen / 90);
        const fadeOut = Math.max(0, 1 - elapsedSinceRegen / 110);

        const drawSnapshot = (snap: BoltSnapshot, alphaMult: number) => {
          // Pure White bolt (matches left hand)
          strokeBolt(
            snap.blueMain,
            "#ffffff",
            "#ffffff",
            isMobile ? 1.2 : 1.5,
            isMobile ? 12 : 20,
            0.78 * alphaMult
          );

          // Warm Ivory / Champagne bolt (matches right hand & brand accent)
          strokeBolt(
            snap.yellowMain,
            "#e6d4be",
            "#f1e4d4",
            isMobile ? 1.25 : 1.6,
            isMobile ? 14 : 22,
            0.85 * alphaMult
          );

          // Fork branches
          for (const br of snap.branches) {
            if (br.color === "blue") {
              strokeBolt(br.points, "#ffffff", "#ffffff", 0.7, 8, 0.45 * alphaMult);
            } else {
              strokeBolt(br.points, "#e6d4be", "#f1e4d4", 0.75, 10, 0.55 * alphaMult);
            }
          }
        };

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        if (burstEnvelope > 0.02) {
          if (prevSnapshot && fadeOut > 0.05) {
            drawSnapshot(prevSnapshot, fadeOut * 0.45 * burstEnvelope);
          }
          if (currentSnapshot) {
            drawSnapshot(currentSnapshot, (0.55 + fadeIn * 0.45) * burstEnvelope);
          }
        }

        // Ambient fingertip illumination (Pure White on left hand, Warm Ivory on right hand)
        const pulse = 0.82 + Math.sin(now * 0.005) * 0.18;
        const glowRadius = isMobile ? 22 : 34;
        drawBloom(
          left.x,
          left.y,
          glowRadius,
          `rgba(255, 255, 255, ${0.48 * pulse})`,
          `rgba(255, 255, 255, ${0.2 * pulse})`
        );
        drawBloom(
          right.x,
          right.y,
          glowRadius,
          `rgba(241, 228, 212, ${0.52 * pulse})`,
          `rgba(230, 212, 190, ${0.26 * pulse})`
        );

        // Update & draw drifting white/ivory sparks
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life++;
          if (p.life >= p.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          const alpha = Math.sin((p.life / p.maxLife) * Math.PI) * 0.85;
          ctx.fillStyle =
            p.color === "blue"
              ? `rgba(255, 255, 255, ${alpha})`
              : `rgba(230, 212, 190, ${alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isVisible, containerRef, leftHandRef, rightHandRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-15"
    />
  );
}
