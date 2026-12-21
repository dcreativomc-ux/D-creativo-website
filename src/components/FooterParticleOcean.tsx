"use client";

import React, { useEffect, useRef } from "react";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface FooterParticleOceanProps {
  /** Ref to the parent <footer> element so bounds, visible screen ceiling, and pointer match accurately */
  footerRef: React.RefObject<HTMLElement | null>;
  /** Incrementing trigger (e.g. pressing D keycap) to send a splash wave through the ocean */
  splashTrigger?: number;
  className?: string;
}

const VERTEX_SHADER = `#version 300 es
precision highp float;

// Unit quad vertices (-1..1)
layout(location = 0) in vec2 aQuad;
// aInstA: x=posX(px), y=posY(px), z=angle(rad), w=size(px)
layout(location = 1) in vec4 aInstA;
// aInstB: x=shapeId(0..4), y=tint(0..1), z=speedNorm(0..1), w=alphaScale(0..1)
layout(location = 2) in vec4 aInstB;

uniform vec2 uResolution;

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
  ndc.y = -ndc.y;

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

uniform float uColorMix;

out vec4 fragColor;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

// Equilateral triangle centered at origin (exact SDF)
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
    d = length(p) - 0.64;
  } else if (vShape < 1.5) {
    // 1: Bold square / diamond
    d = sdBox(p, vec2(0.55, 0.55));
  } else if (vShape < 2.5) {
    // 2: Bold equilateral triangle
    d = sdEquilateralTriangle(p + vec2(0.0, 0.10), 0.68);
  } else if (vShape < 3.5) {
    // 3: Crisp architectural plus (+)
    float hBar = sdBox(p, vec2(0.72, 0.22));
    float vBar = sdBox(p, vec2(0.22, 0.72));
    d = min(hBar, vBar);
  } else {
    // 4: Crisp architectural cross (x)
    vec2 rp = vec2(p.x - p.y, p.x + p.y) * 0.70710678;
    float hBar = sdBox(rp, vec2(0.72, 0.22));
    float vBar = sdBox(rp, vec2(0.22, 0.72));
    d = min(hBar, vBar);
  }

  float aa = max(fwidth(d), 0.04);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  if (mask < 0.01) discard;

  // D-CREATIVO palette: crisp warm ivory (#e6d4be) & pure white (#ffffff)
  vec3 warmIvory = vec3(0.902, 0.831, 0.745);
  vec3 pureWhite = vec3(0.985, 0.985, 0.99);
  vec3 softSand = vec3(0.76, 0.70, 0.63);

  vec3 baseCol = mix(
    mix(softSand, warmIvory, smoothstep(0.0, 0.7, vTint)),
    mix(warmIvory, pureWhite, smoothstep(0.1, 0.85, vTint)),
    0.45 + 0.50 * uColorMix
  );

  // Energetic flying wave crests & ceiling bounces sparkle crisp white
  vec3 col = mix(baseCol, pureWhite, clamp(vSpeed * 0.85, 0.0, 0.9));
  float alpha = mask * (0.82 + 0.16 * vSpeed) * vAlpha;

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

    // Larger, bold, crisp elements with REAL solid personal volume & clean spacing (like Lusion Image 3!)
    const vwInit = window.innerWidth;
    const N = vwInit >= 1200 ? 540 : vwInit >= 768 ? 360 : 210;

    // Zero-GC flat typed arrays
    const px = new Float32Array(N);
    const py = new Float32Array(N);
    const vx = new Float32Array(N);
    const vy = new Float32Array(N);
    const angle = new Float32Array(N);
    const vAngle = new Float32Array(N);
    const shapeId = new Float32Array(N);
    const pSize = new Float32Array(N);
    const radius = new Float32Array(N); // Hard physical solid volume radius (guaranteed spacing!)
    const tint = new Float32Array(N);
    const waveSeed = new Float32Array(N);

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

    // Spatial hash cell size >= max diameter (2 * maxRadius) so 3x3 lookup catches 100% of collisions
    const CELL_SIZE = vwInit >= 768 ? 38 : 32;
    const INV_CELL = 1 / CELL_SIZE;
    let gridCols = 1;
    let gridRows = 1;
    let cellHead = new Int32Array(1);
    const cellNext = new Int32Array(N);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let initialized = false;

    const initParticles = (w: number, h: number) => {
      // Spawn spaced neatly across the bottom ocean basin with real solid volume
      const restDepth = Math.min(h * 0.40, vwInit >= 768 ? 310 : 230);
      const startY = h - restDepth;
      const colsEst = Math.max(8, Math.floor(w / (vwInit >= 768 ? 28 : 23)));

      for (let i = 0; i < N; i++) {
        const sz = (vwInit >= 768 ? 15.5 : 12.5) + Math.random() * 5.5; // Larger, unmistakable crisp geometric pieces
        pSize[i] = sz;
        // Personal solid collision radius includes generous breathing space around every glyph!
        radius[i] = sz * 0.78;

        const col = i % colsEst;
        const row = Math.floor(i / colsEst);
        const stepX = (w - 32) / colsEst;
        px[i] = Math.min(w - 18, Math.max(18, 16 + (col + 0.5) * stepX + (Math.random() - 0.5) * 10));
        py[i] = Math.min(h - 18, Math.max(startY, h - 22 - row * 26 + (Math.random() - 0.5) * 8));

        vx[i] = (Math.random() - 0.5) * 90;
        vy[i] = (Math.random() - 0.5) * 60;
        angle[i] = Math.random() * Math.PI * 2;
        vAngle[i] = (Math.random() - 0.5) * 2.2;
        shapeId[i] = i % 5; // Equal mix of ● ■ ▲ + ×
        tint[i] = Math.random();
        waveSeed[i] = Math.random() * Math.PI * 2;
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

        gridCols = Math.max(1, Math.ceil(width * INV_CELL) + 1);
        gridRows = Math.max(1, Math.ceil(height * INV_CELL) + 1);
        const needed = gridCols * gridRows;
        if (cellHead.length < needed) {
          cellHead = new Int32Array(needed);
        }

        if (!initialized) {
          initParticles(width, height);
        } else {
          const sx = width / prevW;
          const sy = height / prevH;
          for (let i = 0; i < N; i++) {
            px[i] = Math.min(width - radius[i], Math.max(radius[i], px[i] * sx));
            py[i] = Math.min(height - radius[i], Math.max(radius[i], py[i] * sy));
          }
        }
      }
      return rect;
    };

    syncBounds();

    // Clean single-source scroll/wheel energy accumulator (NEVER double-fires or pins particles to ceiling!)
    let lastScrollY = window.scrollY;
    let lastScrollEventAt = 0;
    let waveKickEnergy = 0; // Transient burst magnitude (>0 = wild chaotic ocean waves!)
    let waveKickDir = 1;    // +1 scroll down, -1 scroll up
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerVx = 0;
    let pointerVy = 0;
    let lastTouchY: number | null = null;

    const addWaveKick = (delta: number) => {
      const mag = Math.min(180, Math.abs(delta));
      if (mag < 1) return;
      waveKickDir = delta >= 0 ? 1 : -1;
      waveKickEnergy = Math.min(1.8, waveKickEnergy + mag * 0.011);
    };

    const onScroll = () => {
      const y = window.scrollY;
      const dy = y - lastScrollY;
      lastScrollY = y;
      lastScrollEventAt = performance.now();
      if (!isVisible) return;
      addWaveKick(dy * 1.15);
    };

    const onWheel = (e: WheelEvent) => {
      if (!isVisible) return;
      // Only trigger from wheel when page scroll isn't already firing (e.g. overscrolling at the bottom!)
      if (performance.now() - lastScrollEventAt < 45) return;
      addWaveKick(e.deltaY * 1.1);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isVisible) return;
      const rect = footerEl.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (nx >= 0 && nx <= rect.width && ny >= 0 && ny <= rect.height) {
        if (pointerX > -5000) {
          pointerVx = Math.max(-1400, Math.min(1400, (nx - pointerX) * 38));
          pointerVy = Math.max(-1400, Math.min(1400, (ny - pointerY) * 38));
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

    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
      pointerVx = 0;
      pointerVy = 0;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) lastTouchY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isVisible || !e.touches[0]) return;
      const ty = e.touches[0].clientY;
      if (lastTouchY !== null) {
        addWaveKick((lastTouchY - ty) * 1.4);
      }
      lastTouchY = ty;
    };

    const onTouchEnd = () => {
      lastTouchY = null;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("resize", syncBounds, { passive: true });

    let smoothColorMix = colorModeRef.current;
    let lastTime = performance.now();
    let rafId = 0;
    let randomWaveClock = 0;

    // Physics constants: real gravity + wild chaotic waves + elastic rigid-volume collisions
    const GRAVITY = 1240;
    const SIDE_PAD = 6;

    const stepPhysics = (dt: number, elapsed: number, visibleCeilingY: number, kickNow: number, doKeySplash: boolean) => {
      const w = width;
      const h = height;
      const tankHeight = Math.max(160, h - visibleCeilingY);

      const ptrActive = pointerX > -5000;
      const ptrSpeed = ptrActive ? Math.hypot(pointerVx, pointerVy) : 0;
      // Physical hand-in-water hover cavity radius (expands dynamically when sweeping fast!)
      const ptrCavityRadius = Math.min(122, 82 + ptrSpeed * 0.035);
      const ptrSplashRadius = ptrCavityRadius + 52;
      const ptrSplashRadius2 = ptrSplashRadius * ptrSplashRadius;

      // 1. Apply Gravity, Living Random Ocean Waves, Transient Scroll Wave Bursts & Water-Parting Cursor Lift
      for (let i = 0; i < N; i++) {
        const r = radius[i];
        const xNorm = px[i] / Math.max(1, w);
        // 1.0 at bottom ocean floor -> 0.0 at top ceiling (guarantees particles at ceiling NEVER get pushed up or pinned!)
        const depthInTank = Math.max(0, Math.min(1, (py[i] - visibleCeilingY) / tankHeight));
        const inOcean = depthInTank > 0.42 ? (depthInTank - 0.42) / 0.58 : 0;

        let ax = 0;
        let ay = GRAVITY;

        // Continuous gentle organic ocean waves so the water surface ALWAYS rolls naturally
        if (inOcean > 0.01) {
          const swell1 = Math.sin(xNorm * 6.5 + elapsed * 1.9);
          const swell2 = Math.cos(xNorm * 11.0 - elapsed * 1.5 + waveSeed[i] * 0.25);
          const chop = Math.sin(xNorm * 17.5 + elapsed * 3.0 + waveSeed[i]);

          ax += (swell1 * 185 + swell2 * 125) * inOcean;
          ay += (swell1 * 210 + chop * 145) * inOcean;
          vAngle[i] += swell1 * 0.55 * dt * inOcean;
        }

        // Wild transient scroll agitation: launches randomized multi-crest waves skyward that arc under gravity & bounce off top ceiling!
        if (kickNow > 0.02 && depthInTank > 0.30) {
          const lobe1 = Math.sin(xNorm * Math.PI * 3.2 + randomWaveClock * 1.7);
          const lobe2 = Math.cos(xNorm * Math.PI * 5.7 - randomWaveClock * 2.3 + waveSeed[i] * 0.5);
          const chaos = 0.35 + Math.max(0, lobe1 * 0.55 + lobe2 * 0.45) + Math.abs(Math.sin(waveSeed[i] + randomWaveClock)) * 0.55;

          const launchStrength = kickNow * (480 + chaos * 800) * depthInTank;
          vy[i] -= launchStrength;
          vx[i] +=
            (Math.cos(xNorm * Math.PI * 4.0 + randomWaveClock) * 340 +
              Math.sin(waveSeed[i] * 3.1 + randomWaveClock) * 260) *
            kickNow *
            waveKickDir *
            depthInTank;
          vAngle[i] += Math.sin(waveSeed[i] + randomWaveClock) * 9.5 * kickNow;
        }

        // Splash impulse from pressing D keycap
        if (doKeySplash) {
          const dxk = px[i] - w * 0.80;
          const dyk = py[i] - h * 0.72;
          const dk = Math.hypot(dxk, dyk) + 1;
          if (dk < 480) {
            const kf = (1 - dk / 480) * 920;
            vx[i] += (dxk / dk) * kf * 0.75;
            vy[i] -= kf * 1.25;
            vAngle[i] += (tint[i] - 0.5) * 14;
          }
        }

        // INTELLIGENT WATER-PARTING HOVER: cursor makes clean empty space & scoops/splashes particles UPWARD like water!
        if (ptrActive) {
          const dxm = px[i] - pointerX;
          const dym = py[i] - pointerY;
          const d2 = dxm * dxm + dym * dym;
          if (d2 < ptrSplashRadius2 && d2 > 0.001) {
            const dist = Math.sqrt(d2);
            const nx = dxm / dist;
            const ny = dym / dist;
            const prox = 1 - dist / ptrSplashRadius;
            // Upward hydraulic fountain lift + sideways parting wake (stronger when sweeping, still lively on gentle hover!)
            const speedBoost = 1 + Math.min(2.2, ptrSpeed / 360);
            const liftUp = (420 + 540 * prox) * speedBoost * prox * dt * 7.5;
            const pushSide = (360 + Math.abs(pointerVx) * 0.55) * prox * dt * 7.5;

            vx[i] += nx * pushSide + pointerVx * 0.24 * prox * dt * 7;
            // Bias strongly UPWARD so hovering scoops water particles up into the air before gravity drops them back into empty gaps!
            vy[i] += Math.min(-liftUp * 0.45, ny * pushSide - liftUp) + pointerVy * 0.16 * prox * dt * 6;
            vAngle[i] += (nx >= 0 ? 1 : -1) * prox * 1.15 * speedBoost;
          }
        }

        // Integrate velocity with light fluid drag (fast enough to feel lively, damped enough never to jitter)
        vx[i] = (vx[i] + ax * dt) * 0.992;
        vy[i] = (vy[i] + ay * dt) * 0.996;

        // Clamp max speed to keep collisions razor-crisp
        const sp2 = vx[i] * vx[i] + vy[i] * vy[i];
        const maxSp = 1850;
        if (sp2 > maxSp * maxSp) {
          const s = maxSp / Math.sqrt(sp2);
          vx[i] *= s;
          vy[i] *= s;
        }

        px[i] += vx[i] * dt;
        py[i] += vy[i] * dt;
        angle[i] += vAngle[i] * dt;
        vAngle[i] *= 0.975;

        // Quick pre-boundary clamp so spatial hash stays tight
        const minY = visibleCeilingY + r;
        const maxY = h - r - 4;
        if (px[i] < SIDE_PAD + r) px[i] = SIDE_PAD + r;
        else if (px[i] > w - SIDE_PAD - r) px[i] = w - SIDE_PAD - r;
        if (py[i] > maxY) py[i] = maxY;
        else if (py[i] < minY) py[i] = minY;
      }

      pointerVx *= 0.72;
      pointerVy *= 0.72;

      // 2. Rebuild O(N) Flat Spatial Hash Grid
      const totalCells = gridCols * gridRows;
      cellHead.fill(-1, 0, totalCells);

      for (let i = 0; i < N; i++) {
        const cx = Math.max(0, Math.min(gridCols - 1, Math.floor(px[i] * INV_CELL)));
        const cy = Math.max(0, Math.min(gridRows - 1, Math.floor(py[i] * INV_CELL)));
        const cellIdx = cy * gridCols + cx;
        cellNext[i] = cellHead[cellIdx];
        cellHead[cellIdx] = i;
      }

      // 3. Hard Rigid-Volume Pairwise Collision Resolution (3 fast passes -> ZERO overlapping, crisp Image 3 spacing!)
      for (let iter = 0; iter < 3; iter++) {
        const doVelImpulse = iter === 0;
        for (let i = 0; i < N; i++) {
          const xi = px[i];
          const yi = py[i];
          const ri = radius[i];

          const cx = Math.max(0, Math.min(gridCols - 1, Math.floor(xi * INV_CELL)));
          const cy = Math.max(0, Math.min(gridRows - 1, Math.floor(yi * INV_CELL)));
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
                  const minDist = (ri + radius[j]) * 1.16; // Crisp visible spacing between every single shape!
                  const d2 = dx * dx + dy * dy;

                  if (d2 < minDist * minDist && d2 > 0.0001) {
                    const dist = Math.sqrt(d2);
                    const nx = dx / dist;
                    const ny = dy / dist;
                    const overlap = (minDist - dist) * 0.52;

                    // Symmetric solid separation (particles NEVER crush or overlap each other!)
                    px[i] -= nx * overlap;
                    py[i] -= ny * overlap;
                    px[j] += nx * overlap;
                    py[j] += ny * overlap;

                    if (doVelImpulse) {
                      const rvx = vx[j] - vx[i];
                      const rvy = vy[j] - vy[i];
                      const vn = rvx * nx + rvy * ny;

                      if (vn < 0) {
                        // Crisp bouncy liquid/granular collision + intelligent rolling slide into open gaps!
                        const restitution = 0.34;
                        const imp = -(1 + restitution) * vn * 0.5;
                        vx[i] -= imp * nx;
                        vy[i] -= imp * ny;
                        vx[j] += imp * nx;
                        vy[j] += imp * ny;

                        // Natural rolling slide when stacked vertically so falling particles intelligently fill nearby gaps
                        if (Math.abs(ny) > 0.65 && Math.abs(nx) < 0.35) {
                          const rollDir = nx >= 0 ? -1 : 1;
                          vx[i] += rollDir * 14;
                          vx[j] -= rollDir * 14;
                        }

                        // Gentle tangential spin on collision
                        const vt = rvx * -ny + rvy * nx;
                        vAngle[i] += vt * 0.004;
                        vAngle[j] -= vt * 0.004;
                      }
                    }
                  }
                }
                j = cellNext[j];
              }
            }
          }

          // Hard physical cursor exclusion cavity: mouse literally parts the water & holds clean space open!
          if (ptrActive) {
            const dxp = px[i] - pointerX;
            const dyp = py[i] - pointerY;
            const minCursorDist = ptrCavityRadius + ri;
            const pd2 = dxp * dxp + dyp * dyp;
            if (pd2 < minCursorDist * minCursorDist && pd2 > 0.0001) {
              const pd = Math.sqrt(pd2);
              const pnx = dxp / pd;
              const pny = dyp / pd;
              const pushOut = minCursorDist - pd;
              px[i] += pnx * pushOut;
              py[i] += pny * pushOut;
              if (doVelImpulse) {
                vx[i] += pnx * 180;
                vy[i] += Math.min(-220, pny * 240 - 160);
              }
            }
          }
        }
      }

      // 4. Crisp Wall, Floor & Visible Screen-Top Ceiling Bounce Physics!
      for (let i = 0; i < N; i++) {
        const r = radius[i];
        const leftWall = SIDE_PAD + r;
        const rightWall = w - SIDE_PAD - r;
        const floorY = h - r - 4;
        const ceilingY = visibleCeilingY + r;

        if (px[i] < leftWall) {
          px[i] = leftWall;
          vx[i] = Math.abs(vx[i]) * 0.55;
        } else if (px[i] > rightWall) {
          px[i] = rightWall;
          vx[i] = -Math.abs(vx[i]) * 0.55;
        }

        if (py[i] > floorY) {
          py[i] = floorY;
          if (vy[i] > 0) vy[i] = -vy[i] * 0.28;
          vx[i] *= 0.965;
        }

        // VISIBLE TOP CEILING RICOCHET: energetic downward & sideways bounce (never sticks!)
        if (py[i] <= ceilingY) {
          const impact = Math.abs(vy[i]);
          py[i] = ceilingY + 1;
          vy[i] = Math.max(140, impact * 0.62); // Always rebounds cleanly downward!
          const deflectDir = vx[i] === 0 ? (tint[i] > 0.5 ? 1 : -1) : Math.sign(vx[i]);
          vx[i] += deflectDir * impact * 0.38;
          vAngle[i] += deflectDir * Math.min(14, impact * 0.018);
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

      const footerRect = syncBounds();
      if (width <= 1 || height <= 1) return;

      const rawDt = Math.min(0.030, Math.max(0.005, (now - lastTime) * 0.001));
      lastTime = now;
      const elapsed = (now - startTime) * 0.001;

      // Dynamic visible top ceiling: literally the top edge of the device viewport when scrolled into the footer!
      const visibleCeilingY = Math.min(
        height * 0.42,
        Math.max(6, -footerRect.top + 6)
      );

      if (!prefersReducedMotion) {
        // Consume transient scroll kick ONCE per frame (never holds particles stuck at the top!)
        const kickNow = waveKickEnergy;
        waveKickEnergy *= 0.32;
        if (waveKickEnergy < 0.015) waveKickEnergy = 0;
        if (kickNow > 0.02) {
          randomWaveClock += 0.38 + kickNow * 0.45;
        }

        const doKeySplash = externalSplashRef.current > 0;
        if (doKeySplash) externalSplashRef.current = 0;

        // 2 smooth sub-steps; impulse only injected on the first sub-step
        const subDt = rawDt * 0.5;
        stepPhysics(subDt, elapsed, visibleCeilingY, kickNow, doKeySplash);
        stepPhysics(subDt, elapsed + subDt, visibleCeilingY, 0, false);
      }

      smoothColorMix += (colorModeRef.current - smoothColorMix) * 0.08;

      if (gl && program && vao && instBuf) {
        for (let i = 0; i < N; i++) {
          const o = i * 8;
          const speed = Math.hypot(vx[i], vy[i]);
          const speedNorm = Math.min(1, speed / 680);
          // Gently soften only when flying directly over top inputs so form stays readable
          const topFade = py[i] < height * 0.38 ? 0.64 + 0.36 * (py[i] / Math.max(1, height * 0.38)) : 1.0;

          instData[o] = px[i];
          instData[o + 1] = py[i];
          instData[o + 2] = angle[i];
          instData[o + 3] = pSize[i];
          instData[o + 4] = shapeId[i];
          instData[o + 5] = tint[i];
          instData[o + 6] = speedNorm;
          instData[o + 7] = topFade;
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
        ctx2d.clearRect(0, 0, width, height);
        for (let i = 0; i < N; i++) {
          const s = pSize[i] * 0.44;
          const isWhite = smoothColorMix > 0.5 || tint[i] > 0.65;
          ctx2d.fillStyle = isWhite ? "rgba(255,255,255,0.88)" : "rgba(230,212,190,0.88)";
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
      document.removeEventListener("pointerleave", onPointerLeave);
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
