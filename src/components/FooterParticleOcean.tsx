"use client";

import React, { useEffect, useRef } from "react";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface FooterParticleOceanProps {
  /** Ref to the parent <footer> element so scroll/pointer/ceiling bounds match the full footer box */
  footerRef: React.RefObject<HTMLElement | null>;
  /** Incrementing trigger (e.g. pressing D keycap) to inject a splash impulse into the ocean */
  splashTrigger?: number;
  className?: string;
}

const VERTEX_SHADER = `#version 300 es
precision highp float;

// Unit quad vertices (-1..1)
layout(location = 0) in vec2 aQuad;
// Per-instance packed data:
// aInstA: x=posX(px), y=posY(px), z=angle(rad), w=size(px)
// aInstB: x=shapeId(0..4), y=tint(0..1), z=speedNorm(0..1), w=alphaScale(0..1)
layout(location = 1) in vec4 aInstA;
layout(location = 2) in vec4 aInstB;

uniform vec2 uResolution; // CSS pixels

out vec2 vLocal;
out float vShape;
out float vTint;
out float vSpeed;
out float vAlpha;

void main() {
  float c = cos(aInstA.z);
  float s = sin(aInstA.z);
  vec2 rotated = vec2(
    aQuad.x * c - aQuad.y * s,
    aQuad.x * s + aQuad.y * c
  );

  vec2 pixelPos = aInstA.xy + rotated * (aInstA.w * 0.5);
  vec2 ndc = (pixelPos / max(uResolution, vec2(1.0))) * 2.0 - 1.0;
  ndc.y = -ndc.y; // Top-left CSS pixel origin

  gl_Position = vec4(ndc, 0.0, 1.0);
  vLocal = aQuad;
  vShape = aInstB.x;
  vTint = aInstB.y;
  vSpeed = aInstB.z;
  vAlpha = aInstB.w;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vLocal;
in float vShape;
in float vTint;
in float vSpeed;
in float vAlpha;

uniform float uColorMix; // 0 = warm ivory dominant (#e6d4be), 1 = pure white dominant (#ffffff)

out vec4 fragColor;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

// Equilateral triangle centered at origin (Inigo Quilez exact SDF)
float sdEquilateralTriangle(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) {
    p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
  }
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

void main() {
  vec2 p = vLocal;
  float d = 1.0;

  if (vShape < 0.5) {
    // 0: Crisp circle
    d = length(p) - 0.66;
  } else if (vShape < 1.5) {
    // 1: Crisp square / diamond
    d = sdBox(p, vec2(0.56, 0.56));
  } else if (vShape < 2.5) {
    // 2: Equilateral triangle
    d = sdEquilateralTriangle(p + vec2(0.0, 0.08), 0.68);
  } else if (vShape < 3.5) {
    // 3: Crisp architectural plus (+)
    float hBar = sdBox(p, vec2(0.72, 0.21));
    float vBar = sdBox(p, vec2(0.21, 0.72));
    d = min(hBar, vBar);
  } else {
    // 4: Crisp architectural cross (x)
    vec2 rp = vec2(p.x - p.y, p.x + p.y) * 0.70710678;
    float hBar = sdBox(rp, vec2(0.72, 0.21));
    float vBar = sdBox(rp, vec2(0.21, 0.72));
    d = min(hBar, vBar);
  }

  float aa = max(fwidth(d), 0.045);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  if (mask < 0.01) discard;

  // D-CREATIVO dark luxury palette: warm ivory (#e6d4be) + crisp pure white (#ffffff)
  vec3 warmIvory = vec3(0.902, 0.831, 0.745);
  vec3 softStone = vec3(0.66, 0.61, 0.55);
  vec3 pureWhite = vec3(0.98, 0.98, 0.99);

  // Mix based on per-particle tint & active palette mode
  vec3 basePalette = mix(
    mix(softStone, warmIvory, smoothstep(0.0, 0.75, vTint)),
    mix(warmIvory, pureWhite, smoothstep(0.15, 0.85, vTint)),
    0.45 + 0.45 * uColorMix
  );

  // Fast splashing crests & ceiling impacts gleam bright white like sea foam
  vec3 col = mix(basePalette, pureWhite, clamp(vSpeed * 0.85, 0.0, 0.88));
  float alpha = mask * (0.72 + 0.26 * vSpeed) * vAlpha;

  fragColor = vec4(col, alpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("FooterParticleOcean shader error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function FooterParticleOcean({
  footerRef,
  splashTrigger = 0,
  className = "",
}: FooterParticleOceanProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { colorMode } = useColorPalette();
  const colorModeRef = useRef(colorMode);
  const externalSplashRef = useRef(0);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    if (splashTrigger > 0) {
      externalSplashRef.current += 1;
    }
  }, [splashTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const footerEl = footerRef.current;
    if (!canvas || !footerEl) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let isVisible = false;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? false;
      },
      { rootMargin: "180px" }
    );
    observer.observe(footerEl);

    // WebGL2 instanced renderer (falls back to Canvas2D if unavailable)
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    });
    const ctx2d = !gl ? canvas.getContext("2d") : null;

    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let quadBuf: WebGLBuffer | null = null;
    let instBuf: WebGLBuffer | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uColorMixLoc: WebGLUniformLocation | null = null;

    // Responsive particle budget for rock-solid 60-120fps on every device
    const vwInit = window.innerWidth;
    const N = vwInit >= 1200 ? 1050 : vwInit >= 768 ? 720 : 440;

    // Flat typed arrays (zero per-frame GC allocations)
    const px = new Float32Array(N);
    const py = new Float32Array(N);
    const vx = new Float32Array(N);
    const vy = new Float32Array(N);
    const angle = new Float32Array(N);
    const vAngle = new Float32Array(N);
    const shapeId = new Float32Array(N);
    const pSize = new Float32Array(N);
    const tint = new Float32Array(N);
    const density = new Float32Array(N);
    const nearDensity = new Float32Array(N);

    // Packed per-instance GPU upload buffer (8 floats per particle: aInstA + aInstB)
    const instData = new Float32Array(N * 8);

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (vs && fs) {
        program = gl.createProgram();
        if (program) {
          gl.attachShader(program, vs);
          gl.attachShader(program, fs);
          gl.linkProgram(program);
          if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.warn("FooterParticleOcean link error:", gl.getProgramInfoLog(program));
            program = null;
          }
        }
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }

      if (program) {
        vao = gl.createVertexArray();
        gl.bindVertexArray(vao);

        quadBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          gl.STATIC_DRAW
        );
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        instBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
        gl.bufferData(gl.ARRAY_BUFFER, instData.byteLength, gl.DYNAMIC_DRAW);

        const stride = 8 * 4;
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 0);
        gl.vertexAttribDivisor(1, 1);

        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 4 * 4);
        gl.vertexAttribDivisor(2, 1);

        gl.bindVertexArray(null);

        uResLoc = gl.getUniformLocation(program, "uResolution");
        uColorMixLoc = gl.getUniformLocation(program, "uColorMix");

        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
    }

    // Spatial hash grid for O(N) fluid neighbor interaction
    const H = vwInit >= 768 ? 27.5 : 24.5; // Fluid smoothing radius
    const H2 = H * H;
    const INV_H = 1 / H;
    let gridCols = 1;
    let gridRows = 1;
    let cellHead = new Int32Array(1);
    const cellNext = new Int32Array(N);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let initialized = false;

    const initParticles = (w: number, h: number) => {
      const restDepth = Math.min(h * 0.34, vwInit >= 768 ? 285 : 210);
      const startY = h - restDepth;

      for (let i = 0; i < N; i++) {
        const colFrac = (i % 50) / 50;
        px[i] = 14 + ((colFrac + Math.random() * 0.04) % 1) * Math.max(20, w - 28);
        py[i] = startY + Math.random() * Math.max(20, restDepth - 12);
        vx[i] = (Math.random() - 0.5) * 35;
        vy[i] = (Math.random() - 0.5) * 20;
        angle[i] = Math.random() * Math.PI * 2;
        vAngle[i] = (Math.random() - 0.5) * 1.4;
        shapeId[i] = i % 5; // Even distribution of circle, square, triangle, +, ×
        pSize[i] = (vwInit >= 768 ? 10.5 : 9.0) + Math.random() * 4.5;
        tint[i] = Math.random();
      }
      initialized = true;
    };

    const syncBounds = () => {
      const rect = footerEl.getBoundingClientRect();
      const nextW = Math.max(1, Math.floor(rect.width));
      const nextH = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (nextW !== width || nextH !== height) {
        const prevW = width || nextW;
        const prevH = height || nextH;
        width = nextW;
        height = nextH;

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        if (gl) {
          gl.viewport(0, 0, canvas.width, canvas.height);
        } else if (ctx2d) {
          ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        gridCols = Math.max(1, Math.ceil(width * INV_H) + 1);
        gridRows = Math.max(1, Math.ceil(height * INV_H) + 1);
        const needed = gridCols * gridRows;
        if (cellHead.length < needed) {
          cellHead = new Int32Array(needed);
        }

        if (!initialized) {
          initParticles(width, height);
        } else {
          // Rescale particle positions proportionally on window resize
          const sx = width / prevW;
          const sy = height / prevH;
          for (let i = 0; i < N; i++) {
            px[i] = Math.min(width - 10, Math.max(10, px[i] * sx));
            py[i] = Math.min(height - 10, Math.max(10, py[i] * sy));
          }
        }
      }
    };

    syncBounds();

    // Scroll, wheel, touch, and pointer impulse accumulators
    let lastScrollY = window.scrollY;
    let pendingScrollImpulse = 0; // Positive = scrolling down -> surge water UPWARD toward ceiling!
    let scrollWavePhase = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerVx = 0;
    let pointerVy = 0;
    let lastTouchY: number | null = null;

    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastScrollY;
      lastScrollY = y;
      if (!isVisible) return;
      // Inject responsive upward fluid surge proportional to scroll speed
      pendingScrollImpulse = Math.max(-1650, Math.min(1650, pendingScrollImpulse + dy * 5.8));
    };

    const onWheel = (e: WheelEvent) => {
      if (!isVisible) return;
      // Even when already at the very bottom of the page, scrolling wheel sloshes waves straight up to the ceiling!
      const dy = Math.max(-140, Math.min(140, e.deltaY));
      pendingScrollImpulse = Math.max(-1650, Math.min(1650, pendingScrollImpulse + dy * 5.2));
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isVisible) return;
      const rect = footerEl.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (nx >= 0 && nx <= rect.width && ny >= 0 && ny <= rect.height) {
        if (pointerX > -5000) {
          pointerVx = Math.max(-900, Math.min(900, (nx - pointerX) * 28));
          pointerVy = Math.max(-900, Math.min(900, (ny - pointerY) * 28));
        }
        pointerX = nx;
        pointerY = ny;
      } else {
        pointerX = -9999;
        pointerY = -9999;
        pointerVx = 0;
        pointerVy = 0;
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) lastTouchY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isVisible || !e.touches[0]) return;
      const ty = e.touches[0].clientY;
      if (lastTouchY !== null) {
        const dy = lastTouchY - ty; // Swiping up (scrolling down) -> positive
        pendingScrollImpulse = Math.max(-2000, Math.min(2000, pendingScrollImpulse + dy * 16));
      }
      lastTouchY = ty;
    };

    const onTouchEnd = () => {
      lastTouchY = null;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("resize", syncBounds, { passive: true });

    let smoothColorMix = colorModeRef.current;
    let lastTime = performance.now();
    let rafId = 0;

    // Fluid constants tuned for lively liquid ocean + true ceiling-reaching hydraulic splashes
    const GRAVITY = 960;
    const REST_DENSITY = 2.65;
    const STIFFNESS = 195;
    const NEAR_STIFFNESS = 340;
    const VISCOSITY = 0.042;
    const CEILING_Y = 8;
    const SIDE_PAD = 8;

    // Apply scroll/wheel/keycap hydraulic wave impulses once per frame before physics sub-steps
    const applyFrameImpulses = () => {
      const w = width;
      const h = height;

      const impulse = pendingScrollImpulse;
      pendingScrollImpulse *= 0.56;
      if (Math.abs(pendingScrollImpulse) < 1) pendingScrollImpulse = 0;

      const hasImpulse = Math.abs(impulse) > 6;
      if (hasImpulse) {
        scrollWavePhase += Math.sign(impulse) * 0.28;
      }

      const doKeySplash = externalSplashRef.current > 0;
      if (doKeySplash) externalSplashRef.current = 0;

      if (!hasImpulse && !doKeySplash) return;

      for (let i = 0; i < N; i++) {
        const xNorm = px[i] / Math.max(1, w);

        if (hasImpulse) {
          // Multi-crest organic wave profile so water surges in dramatic plumes rather than a rigid slab
          const crestProfile =
            0.72 +
            0.48 * Math.sin(xNorm * Math.PI * 2.8 + scrollWavePhase) +
            0.30 * Math.cos(xNorm * Math.PI * 5.0 - scrollWavePhase * 1.35) +
            (tint[i] - 0.5) * 0.28;

          if (impulse > 0) {
            // Upward hydraulic launch strong enough to surge & slam into the top ceiling!
            vy[i] -= impulse * 0.88 * Math.max(0.25, crestProfile);
            vx[i] += Math.cos(xNorm * Math.PI * 2.8 + scrollWavePhase) * impulse * 0.24;
            vAngle[i] += (tint[i] - 0.5) * impulse * 0.014;
          } else {
            // Counter-wave ripple when scrolling back up
            vy[i] -= impulse * 0.34 * Math.max(0.2, crestProfile);
            vx[i] += Math.sin(xNorm * Math.PI * 3.8 + scrollWavePhase) * Math.abs(impulse) * 0.26;
          }
        }

        if (doKeySplash) {
          const dxk = px[i] - w * 0.82;
          const dyk = py[i] - h * 0.68;
          const dk = Math.hypot(dxk, dyk) + 1;
          if (dk < 460) {
            const kForce = (1 - dk / 460) * 840;
            vx[i] += (dxk / dk) * kForce * 0.65;
            vy[i] -= kForce * 1.25;
            vAngle[i] += (tint[i] - 0.5) * 10;
          }
        }
      }
    };

    const stepPhysics = (dt: number, elapsed: number) => {
      const w = width;
      const h = height;
      const floorY = h - 8;

      // 1. Continuous forces (gravity, ambient ocean waves, cursor wake)
      const ptrActive = pointerX > -5000;
      const ptrRadius = 96;
      const ptrRadius2 = ptrRadius * ptrRadius;

      for (let i = 0; i < N; i++) {
        let ax = 0;
        let ay = GRAVITY;

        // Continuous organic ocean swell (keeps water visibly alive & wavy like Image 3!)
        const xNorm = px[i] / Math.max(1, w);
        const yFrac = py[i] / Math.max(1, h);
        const surfaceWeight = Math.max(0.15, 1.0 - (1.0 - yFrac) * 0.6);

        const wave1 = Math.sin(xNorm * 8.5 + elapsed * 1.9);
        const wave2 = Math.cos(xNorm * 13.0 - elapsed * 1.35);
        ax += (wave1 * 62 + wave2 * 38) * surfaceWeight;
        ay += Math.sin(xNorm * 6.2 + elapsed * 2.4) * 95 * surfaceWeight;

        // Interactive cursor wake paddle
        if (ptrActive) {
          const dxm = px[i] - pointerX;
          const dym = py[i] - pointerY;
          const d2 = dxm * dxm + dym * dym;
          if (d2 < ptrRadius2 && d2 > 0.001) {
            const dist = Math.sqrt(d2);
            const factor = 1 - dist / ptrRadius;
            vx[i] += (pointerVx * 0.34 + (dxm / dist) * 280) * factor * dt * 8;
            vy[i] += (pointerVy * 0.34 + (dym / dist) * 280) * factor * dt * 8;
            vAngle[i] += factor * 0.35 * (pointerVx >= 0 ? 1 : -1);
          }
        }

        vx[i] = (vx[i] + ax * dt) * 0.993;
        vy[i] = (vy[i] + ay * dt) * 0.995;

        // Clamp max speed so surging plumes reach the ceiling crisply without tunneling
        const sp2 = vx[i] * vx[i] + vy[i] * vy[i];
        const maxSp = 1950;
        if (sp2 > maxSp * maxSp) {
          const s = maxSp / Math.sqrt(sp2);
          vx[i] *= s;
          vy[i] *= s;
        }

        px[i] += vx[i] * dt;
        py[i] += vy[i] * dt;
        angle[i] += vAngle[i] * dt;
        vAngle[i] *= 0.965;
      }

      pointerVx *= 0.7;
      pointerVy *= 0.7;

      // 2. Rebuild O(N) flat spatial hash grid
      const totalCells = gridCols * gridRows;
      cellHead.fill(-1, 0, totalCells);

      for (let i = 0; i < N; i++) {
        let cx = Math.floor(px[i] * INV_H);
        let cy = Math.floor(py[i] * INV_H);
        if (cx < 0) cx = 0;
        else if (cx >= gridCols) cx = gridCols - 1;
        if (cy < 0) cy = 0;
        else if (cy >= gridRows) cy = gridRows - 1;
        const cellIdx = cy * gridCols + cx;
        cellNext[i] = cellHead[cellIdx];
        cellHead[cellIdx] = i;
      }

      // 3. Double-Density Relaxation (Incompressibility + Liquid Cohesion + Viscosity)
      density.fill(0);
      nearDensity.fill(0);

      // Pass A: Compute density & near-density
      for (let i = 0; i < N; i++) {
        const xi = px[i];
        const yi = py[i];
        const cx = Math.max(0, Math.min(gridCols - 1, Math.floor(xi * INV_H)));
        const cy = Math.max(0, Math.min(gridRows - 1, Math.floor(yi * INV_H)));

        const minX = cx > 0 ? cx - 1 : 0;
        const maxX = cx < gridCols - 1 ? cx + 1 : gridCols - 1;
        const minY = cy > 0 ? cy - 1 : 0;
        const maxY = cy < gridRows - 1 ? cy + 1 : gridRows - 1;

        for (let gy = minY; gy <= maxY; gy++) {
          const rowOff = gy * gridCols;
          for (let gx = minX; gx <= maxX; gx++) {
            let j = cellHead[rowOff + gx];
            while (j !== -1) {
              if (j > i) {
                const dx = px[j] - xi;
                const dy = py[j] - yi;
                const d2 = dx * dx + dy * dy;
                if (d2 < H2 && d2 > 0.0001) {
                  const q = 1 - Math.sqrt(d2) * INV_H;
                  const q2 = q * q;
                  const q3 = q2 * q;
                  density[i] += q2;
                  density[j] += q2;
                  nearDensity[i] += q3;
                  nearDensity[j] += q3;
                }
              }
              j = cellNext[j];
            }
          }
        }
      }

      // Pass B: Apply pressure displacement & fluid viscosity
      const dt2 = dt * dt;
      for (let i = 0; i < N; i++) {
        const xi = px[i];
        const yi = py[i];
        const pi = STIFFNESS * (density[i] - REST_DENSITY);
        const pni = NEAR_STIFFNESS * nearDensity[i];

        const cx = Math.max(0, Math.min(gridCols - 1, Math.floor(xi * INV_H)));
        const cy = Math.max(0, Math.min(gridRows - 1, Math.floor(yi * INV_H)));

        const minX = cx > 0 ? cx - 1 : 0;
        const maxX = cx < gridCols - 1 ? cx + 1 : gridCols - 1;
        const minY = cy > 0 ? cy - 1 : 0;
        const maxY = cy < gridRows - 1 ? cy + 1 : gridRows - 1;

        for (let gy = minY; gy <= maxY; gy++) {
          const rowOff = gy * gridCols;
          for (let gx = minX; gx <= maxX; gx++) {
            let j = cellHead[rowOff + gx];
            while (j !== -1) {
              if (j > i) {
                const dx = px[j] - xi;
                const dy = py[j] - yi;
                const d2 = dx * dx + dy * dy;
                if (d2 < H2 && d2 > 0.0001) {
                  const dist = Math.sqrt(d2);
                  const q = 1 - dist * INV_H;
                  const pj = STIFFNESS * (density[j] - REST_DENSITY);
                  const pnj = NEAR_STIFFNESS * nearDensity[j];

                  // Symmetric average pressure prevents explosion & keeps smooth fluid waves
                  const press = (pi + pj) * 0.5 * q + (pni + pnj) * 0.5 * q * q;
                  const disp = Math.min(6.0, Math.max(-2.2, press * dt2));
                  const nx = dx / dist;
                  const ny = dy / dist;

                  const dpx = nx * disp;
                  const dpy = ny * disp;

                  px[i] -= dpx;
                  py[i] -= dpy;
                  px[j] += dpx;
                  py[j] += dpy;

                  // Velocity correction from relaxation + viscous cohesion
                  const invDt = 0.52 / Math.max(0.004, dt);
                  vx[i] -= dpx * invDt;
                  vy[i] -= dpy * invDt;
                  vx[j] += dpx * invDt;
                  vy[j] += dpy * invDt;

                  const rvx = vx[j] - vx[i];
                  const rvy = vy[j] - vy[i];
                  const visc = VISCOSITY * q;
                  vx[i] += rvx * visc;
                  vy[i] += rvy * visc;
                  vx[j] -= rvx * visc;
                  vy[j] -= rvy * visc;

                  // Fluid vorticity spins the geometric shapes naturally
                  const spin = (rvx * ny - rvy * nx) * 0.0022 * q;
                  vAngle[i] += spin;
                  vAngle[j] -= spin;
                }
              }
              j = cellNext[j];
            }
          }
        }
      }

      // 4. Container Wall & Top Ceiling Collision Physics!
      for (let i = 0; i < N; i++) {
        // Left & Right walls
        if (px[i] < SIDE_PAD) {
          px[i] = SIDE_PAD;
          vx[i] = Math.abs(vx[i]) * 0.45;
        } else if (px[i] > w - SIDE_PAD) {
          px[i] = w - SIDE_PAD;
          vx[i] = -Math.abs(vx[i]) * 0.45;
        }

        // Bottom ocean floor
        if (py[i] > floorY) {
          py[i] = floorY;
          vy[i] = -Math.abs(vy[i]) * 0.22;
          vx[i] *= 0.96;
        }

        // TOP CEILING COLLISION: energetic liquid splash ricochet along the upper roof!
        if (py[i] < CEILING_Y) {
          const impact = Math.abs(vy[i]);
          py[i] = CEILING_Y;
          vy[i] = impact * 0.44 + 45;
          // Splash spray deflects horizontally along the ceiling
          const sprayDir = vx[i] === 0 ? (tint[i] > 0.5 ? 1 : -1) : Math.sign(vx[i]);
          vx[i] += sprayDir * impact * 0.36;
          vAngle[i] += sprayDir * Math.min(12, impact * 0.015);
        }
      }
    };

    const startTime = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (!isVisible) {
        lastTime = now;
        return;
      }

      syncBounds();
      if (width <= 1 || height <= 1) return;

      const rawDt = Math.min(0.032, Math.max(0.004, (now - lastTime) * 0.001));
      lastTime = now;
      const elapsed = (now - startTime) * 0.001;

      if (!prefersReducedMotion) {
        applyFrameImpulses();
        // 2 lightweight sub-steps for crisp, stable incompressible liquid physics
        const subDt = rawDt * 0.5;
        stepPhysics(subDt, elapsed);
        stepPhysics(subDt, elapsed + subDt);
      }

      smoothColorMix += (colorModeRef.current - smoothColorMix) * 0.08;

      if (gl && program && vao && instBuf) {
        // Pack instance buffer once per frame (~33KB upload)
        for (let i = 0; i < N; i++) {
          const o = i * 8;
          const speed = Math.hypot(vx[i], vy[i]);
          const speedNorm = Math.min(1, speed / 540);
          // Slightly soften opacity only when splashing behind upper form zone so text stays effortlessly legible
          const topZoneFade = py[i] < height * 0.45 ? 0.55 + 0.45 * (py[i] / Math.max(1, height * 0.45)) : 1.0;

          instData[o] = px[i];
          instData[o + 1] = py[i];
          instData[o + 2] = angle[i];
          instData[o + 3] = pSize[i];
          instData[o + 4] = shapeId[i];
          instData[o + 5] = tint[i];
          instData[o + 6] = speedNorm;
          instData[o + 7] = topZoneFade;
        }

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(program);
        gl.uniform2f(uResLoc, width, height);
        gl.uniform1f(uColorMixLoc, smoothColorMix);

        gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData);

        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N);
        gl.bindVertexArray(null);
      } else if (ctx2d) {
        // Crisp Canvas2D fallback if WebGL2 is unavailable
        ctx2d.clearRect(0, 0, width, height);
        for (let i = 0; i < N; i++) {
          const s = pSize[i] * 0.42;
          const isWhite = smoothColorMix > 0.5 || tint[i] > 0.65;
          ctx2d.fillStyle = isWhite ? "rgba(255,255,255,0.82)" : "rgba(230,212,190,0.82)";
          ctx2d.save();
          ctx2d.translate(px[i], py[i]);
          ctx2d.rotate(angle[i]);
          const kind = shapeId[i];
          if (kind === 0) {
            ctx2d.beginPath();
            ctx2d.arc(0, 0, s * 0.85, 0, Math.PI * 2);
            ctx2d.fill();
          } else if (kind === 1) {
            ctx2d.fillRect(-s * 0.75, -s * 0.75, s * 1.5, s * 1.5);
          } else if (kind === 2) {
            ctx2d.beginPath();
            ctx2d.moveTo(0, -s);
            ctx2d.lineTo(s * 0.9, s * 0.8);
            ctx2d.lineTo(-s * 0.9, s * 0.8);
            ctx2d.closePath();
            ctx2d.fill();
          } else {
            ctx2d.fillRect(-s, -s * 0.28, s * 2, s * 0.56);
            ctx2d.fillRect(-s * 0.28, -s, s * 0.56, s * 2);
          }
          ctx2d.restore();
        }
      }
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("resize", syncBounds);
      if (gl) {
        if (quadBuf) gl.deleteBuffer(quadBuf);
        if (instBuf) gl.deleteBuffer(instBuf);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [footerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
}
