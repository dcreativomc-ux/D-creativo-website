"use client";

import React, { useEffect, useRef, useState } from "react";

interface FingerSparksCanvasProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  scrollProgressRef: React.MutableRefObject<number>;
  onFirstBurst?: () => void;
  onBurst?: () => void;
  onVisibilityChange?: (visible: boolean) => void;
}

interface Point {
  x: number;
  y: number;
}

interface BranchBolt {
  points: Point[];
  color: "white" | "ivory";
}

interface BoltSnapshot {
  whiteMain: Point[];
  ivoryMain: Point[];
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
  color: "white" | "ivory";
}

const LEFT_HAND_META = {
  aspect: 807 / 410,
  tipNormX: 0.9886,
  tipNormY: 0.7448,
  yOffsetFactor: 0.18,
};

const RIGHT_HAND_META = {
  aspect: 829 / 450,
  tipNormX: 0.0058,
  tipNormY: 0.3405,
  yOffsetFactor: 0.68,
};

/**
 * Computes fingertip coordinates purely from container dimensions and scroll progress (zero DOM reflows).
 */
function computeFingertips(
  w: number,
  h: number,
  progress: number
): { left: Point; right: Point } {
  const eased = 1 - Math.pow(1 - progress, 3);
  const inv = 1 - eased;
  const scale = 1 + inv * 0.18;
  const shiftXFrac = inv * 0.1;
  const shiftYFrac = inv * 0.025;

  let handW: number;
  if (w < 640) {
    handW = w * 0.38;
  } else if (w < 768) {
    handW = w * 0.42;
  } else {
    handW = w * 0.44;
  }
  const handH = h;

  const getLocal = (meta: typeof LEFT_HAND_META, isRight: boolean) => {
    let drawW = handW;
    let drawH = drawW / meta.aspect;
    if (drawH > handH * 0.92) {
      drawH = handH * 0.92;
      drawW = drawH * meta.aspect;
    }
    const destX = isRight ? handW - drawW : 0;
    const destY = Math.max(0, handH - drawH) * meta.yOffsetFactor;
    return {
      lx: destX + drawW * meta.tipNormX,
      ly: destY + drawH * meta.tipNormY,
    };
  };

  const l = getLocal(LEFT_HAND_META, false);
  const r = getLocal(RIGHT_HAND_META, true);

  // Left hand has origin-left (x=0, y=h/2)
  const leftX = handW * shiftXFrac + l.lx * scale;
  const leftY = handH * 0.5 + (l.ly - handH * 0.5) * scale - handH * shiftYFrac;

  // Right hand has origin-right (x=w, y=h/2)
  const rightOriginX = w;
  const rightLocalFromOrigin = r.lx - handW;
  const rightX = rightOriginX - handW * shiftXFrac + rightLocalFromOrigin * scale;
  const rightY = handH * 0.5 + (r.ly - handH * 0.5) * scale + handH * shiftYFrac;

  return {
    left: { x: leftX, y: leftY },
    right: { x: rightX, y: rightY },
  };
}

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

function generateSnapshot(left: Point, right: Point, isMobile: boolean): BoltSnapshot {
  const span = Math.max(16, Math.hypot(right.x - left.x, right.y - left.y));
  const maxDisp = Math.min(isMobile ? 24 : 44, span * 0.25);
  const archDir = Math.random() > 0.5 ? 1 : -1;

  const whiteMain = buildJaggedBolt(
    left.x,
    left.y,
    right.x,
    right.y,
    maxDisp,
    5,
    archDir * maxDisp * 0.35
  );
  const ivoryMain = buildJaggedBolt(
    left.x,
    left.y,
    right.x,
    right.y,
    maxDisp * 0.95,
    5,
    -archDir * maxDisp * 0.35
  );

  const branches: BranchBolt[] = [];
  const addForks = (source: Point[], color: "white" | "ivory") => {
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

  addForks(whiteMain, "white");
  addForks(ivoryMain, "ivory");

  return { whiteMain, ivoryMain, branches };
}

export default function FingerSparksCanvas({
  containerRef,
  scrollProgressRef,
  onFirstBurst,
  onBurst,
  onVisibilityChange,
}: FingerSparksCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const onFirstBurstRef = useRef(onFirstBurst);
  const onBurstRef = useRef(onBurst);
  const onVisibilityChangeRef = useRef(onVisibilityChange);

  useEffect(() => {
    onFirstBurstRef.current = onFirstBurst;
    onBurstRef.current = onBurst;
    onVisibilityChangeRef.current = onVisibilityChange;
  }, [onFirstBurst, onBurst, onVisibilityChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setIsVisible(entry.isIntersecting);
          onVisibilityChangeRef.current?.(entry.isIntersecting);
        });
      },
      { threshold: 0.65 }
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
    const cycleDuration = 2400;
    let cycleTimer = cycleDuration - 600;
    let burstDuration = 520;
    let hasFiredFirstBurst = false;
    let hasFiredCurrentBurst = false;
    let currentSnapshot: BoltSnapshot | null = null;
    let prevSnapshot: BoltSnapshot | null = null;
    let lastProgress = -1;
    const particles: SparkParticle[] = [];

    let cachedW = container.clientWidth;
    let cachedH = container.clientHeight;

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cachedW = container.clientWidth;
      cachedH = container.clientHeight;
      if (cachedW === 0 || cachedH === 0) return;
      canvas.width = Math.floor(cachedW * dpr);
      canvas.height = Math.floor(cachedH * dpr);
      canvas.style.width = `${cachedW}px`;
      canvas.style.height = `${cachedH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    // Fast multi-pass glow without CPU-expensive shadowBlur
    const strokeBoltFast = (
      pts: Point[],
      haloColor: string,
      coreColor: string,
      width: number,
      alpha: number
    ) => {
      if (pts.length < 2 || alpha <= 0.02) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Soft wide halo
      ctx.globalAlpha = alpha * 0.22;
      ctx.strokeStyle = haloColor;
      ctx.lineWidth = width * 4.5;
      ctx.stroke();

      // Medium glow
      ctx.globalAlpha = alpha * 0.5;
      ctx.lineWidth = width * 2.1;
      ctx.stroke();

      // Crisp inner core
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = width * 0.8;
      ctx.stroke();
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
      ctx.globalAlpha = 1;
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
        hasFiredCurrentBurst = false;
        burstDuration = 420 + Math.random() * 220;
      }

      let burstEnvelope = 0;
      if (cycleTimer >= cycleDuration) {
        const t = (cycleTimer - cycleDuration) / burstDuration;
        burstEnvelope = Math.sin(t * Math.PI);
        if (!hasFiredFirstBurst && t >= 0.15) {
          hasFiredFirstBurst = true;
          onFirstBurstRef.current?.();
        }
        if (!hasFiredCurrentBurst && t >= 0.12) {
          hasFiredCurrentBurst = true;
          onBurstRef.current?.();
        }
      }

      const progress = scrollProgressRef.current;
      const progressChanged = Math.abs(progress - lastProgress) > 0.002;
      lastProgress = progress;

      ctx.clearRect(0, 0, cachedW, cachedH);

      const { left, right } = computeFingertips(cachedW, cachedH, progress);
      const isMobile = cachedW < 640;

      if (burstEnvelope > 0.02 && (!currentSnapshot || elapsedSinceRegen >= 145 || progressChanged)) {
        prevSnapshot = currentSnapshot;
        currentSnapshot = generateSnapshot(left, right, isMobile);
        if (elapsedSinceRegen >= 145) {
          elapsedSinceRegen = 0;
          if (particles.length < 18) {
            const count = isMobile ? 1 : 2;
            for (let k = 0; k < count; k++) {
              const t = 0.18 + Math.random() * 0.64;
              particles.push({
                x: left.x + (right.x - left.x) * t + (Math.random() - 0.5) * 10,
                y: left.y + (right.y - left.y) * t + (Math.random() - 0.5) * 12,
                vx: (Math.random() - 0.5) * 0.65,
                vy: (Math.random() - 0.5) * 0.65 - 0.15,
                life: 0,
                maxLife: 22 + Math.random() * 18,
                size: isMobile ? 1.2 : 1.6,
                color: Math.random() > 0.5 ? "white" : "ivory",
              });
            }
          }
        }
      }

      const fadeIn = Math.min(1, elapsedSinceRegen / 85);
      const fadeOut = Math.max(0, 1 - elapsedSinceRegen / 105);

      const drawSnapshot = (snap: BoltSnapshot, alphaMult: number) => {
        strokeBoltFast(snap.whiteMain, "#ffffff", "#ffffff", isMobile ? 1.2 : 1.45, 0.8 * alphaMult);
        strokeBoltFast(snap.ivoryMain, "#e6d4be", "#f1e4d4", isMobile ? 1.25 : 1.55, 0.85 * alphaMult);
        for (const br of snap.branches) {
          if (br.color === "white") {
            strokeBoltFast(br.points, "#ffffff", "#ffffff", 0.7, 0.45 * alphaMult);
          } else {
            strokeBoltFast(br.points, "#e6d4be", "#f1e4d4", 0.75, 0.55 * alphaMult);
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

      const pulse = 0.82 + Math.sin(now * 0.005) * 0.18;
      const glowRadius = isMobile ? 20 : Math.min(48, Math.max(30, cachedW * 0.02));
      drawBloom(
        left.x,
        left.y,
        glowRadius,
        `rgba(255, 255, 255, ${0.42 * pulse})`,
        `rgba(255, 255, 255, ${0.16 * pulse})`
      );
      drawBloom(
        right.x,
        right.y,
        glowRadius,
        `rgba(241, 228, 212, ${0.46 * pulse})`,
        `rgba(230, 212, 190, ${0.2 * pulse})`
      );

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
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color === "white" ? "#ffffff" : "#e6d4be";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [isVisible, containerRef, scrollProgressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-15"
    />
  );
}
