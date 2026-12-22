"use client";

import React, { useEffect, useRef } from "react";
import { usePreloader } from "@/context/PreloaderContext";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface HeroThinkerWebGLProps {
  /** 0.0 -> 1.25+ scroll progress across the Hero sticky runway */
  scrollProgressRef: React.MutableRefObject<number>;
  /** Shared flag synced with whether the user toggled the Edison bulb ON/OFF */
  bulbOnRef: React.MutableRefObject<boolean>;
  imageSrc?: string;
  cellSize?: number;
  className?: string;
}

const COLOR_PALETTE = [
  { r: 230, g: 212, b: 190 }, // #e6d4be
  { r: 255, g: 255, b: 255 }, // #ffffff
];

const DENSITY_CHARS = [
  " ", "·", "•", "⚹", "+", "✱", "◇", "❖", "✦", "✱", "✧", "❖", "⚹",
];

// Same refined glyphs that compose the Thinker ASCII sculpture
const SWARM_GLYPHS = ["·", "•", "✦", "✱", "✧", "❖", "◇", "⚹", "+", "▪"];
const SPARK_GLYPHS = ["✦", "✱", "✧", "⚹", "+", "*", "•", "·", "◇"];

const ATLAS_CHARS: string[] = Array.from(
  new Set([
    ...DENSITY_CHARS.filter((c) => c !== " "),
    ...SWARM_GLYPHS,
    ...SPARK_GLYPHS,
  ])
);
const CHAR_TO_ATLAS = new Map<string, number>();
ATLAS_CHARS.forEach((ch, idx) => CHAR_TO_ATLAS.set(ch, idx));

const SWARM_ATLAS_INDICES = SWARM_GLYPHS.map((ch) => CHAR_TO_ATLAS.get(ch) ?? 0);
const SPARK_ATLAS_INDICES = SPARK_GLYPHS.map((ch) => CHAR_TO_ATLAS.get(ch) ?? 0);

const ATLAS_COLS = 8;
const ATLAS_ROWS = Math.ceil(ATLAS_CHARS.length / ATLAS_COLS);

const VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuad;
layout(location = 1) in vec4 aInstPos;  // x=px, y=py, z=size, w=angle
layout(location = 2) in vec4 aInstCol;  // r, g, b, a
layout(location = 3) in float aGlyphIdx;

uniform vec2 uResolution;
uniform vec2 uAtlasGrid;

out vec2 vUv;
out vec4 vColor;

void main() {
  float c = cos(aInstPos.w);
  float s = sin(aInstPos.w);
  vec2 rot = vec2(
    aQuad.x * c - aQuad.y * s,
    aQuad.x * s + aQuad.y * c
  );

  vec2 pxPos = aInstPos.xy + rot * aInstPos.z;
  vec2 ndc = (pxPos / max(uResolution, vec2(1.0))) * 2.0 - 1.0;
  ndc.y = -ndc.y;

  gl_Position = vec4(ndc, 0.0, 1.0);

  float idx = floor(aGlyphIdx + 0.5);
  float col = mod(idx, uAtlasGrid.x);
  float row = floor(idx / uAtlasGrid.x);
  vec2 localUv = aQuad + 0.5;
  vUv = (vec2(col, row) + localUv) / uAtlasGrid;
  vColor = aInstCol;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in vec4 vColor;

uniform sampler2D uAtlas;

out vec4 fragColor;

void main() {
  float mask = texture(uAtlas, vUv).a;
  float alpha = mask * vColor.a;
  if (alpha < 0.015) discard;
  fragColor = vec4(vColor.rgb, alpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("HeroThinkerWebGL shader error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createGlyphAtlasCanvas(monoFamily: string): HTMLCanvasElement {
  const cellPx = 80;
  const atlas = document.createElement("canvas");
  atlas.width = ATLAS_COLS * cellPx;
  atlas.height = ATLAS_ROWS * cellPx;
  const ctx = atlas.getContext("2d");
  if (!ctx) return atlas;

  ctx.clearRect(0, 0, atlas.width, atlas.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.floor(cellPx * 0.78)}px ${monoFamily}, ui-monospace, monospace`;

  for (let i = 0; i < ATLAS_CHARS.length; i++) {
    const col = i % ATLAS_COLS;
    const row = Math.floor(i / ATLAS_COLS);
    ctx.fillText(ATLAS_CHARS[i], col * cellPx + cellPx * 0.5, row * cellPx + cellPx * 0.52);
  }
  return atlas;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / Math.max(0.0001, e1 - e0));
  return t * t * (3 - 2 * t);
}

interface SwarmGlyph {
  // Exact flush-bottom Thinker ASCII destination (ZERO camera drift!)
  origX: number;
  origY: number;
  baseGlyph: number;
  swarmGlyph: number;
  baseAlpha: number;
  isBulb: boolean;
  // Asymmetric multi-lobe beehive ("colmena de abejas") home coordinates
  homeX: number;
  homeY: number;
  homeZ: number;
  // Dynamic spring-damped hover/tap agitation offset (disturbed locally, always returns home!)
  offX: number;
  offY: number;
  velX: number;
  velY: number;
  excitement: number; // 0 calm buzz -> 1 agitated buzz
  // Organic incommensurate multi-harmonic buzzing
  buzzAmpX: number;
  buzzAmpY: number;
  buzzFreqX: number;
  buzzFreqY: number;
  phase1: number;
  phase2: number;
  swarmSize: number;
  rotBase: number;
  rotSpeed: number;
  isSwarmMember: boolean;
  isScout: boolean;
  convergeDelay: number;
  // Full-screen 3D fly-out exit trajectory (flies right past screen edges!)
  exitDelay: number;
  blastDirX: number;
  blastDirY: number;
  blastSpeed: number;
  blastGrav: number;
  blastZoom: number;
}

interface ExplosionShard {
  originOffX: number;
  originOffY: number;
  dirX: number;
  dirY: number;
  speed: number;
  gravity: number;
  size: number;
  glyphIdx: number;
  rotSpeed: number;
  delay: number;
  hotness: number;
}

export default function HeroThinkerWebGL({
  scrollProgressRef,
  bulbOnRef,
  imageSrc = "/Thinkerr.jpeg",
  cellSize = 6.5,
  className = "",
}: HeroThinkerWebGLProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { isLoading } = usePreloader();
  const { colorMode } = useColorPalette();
  const colorModeRef = useRef(colorMode);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    if (isLoading) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let isDestroyed = false;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    });
    const ctx2d = !gl ? canvas.getContext("2d") : null;

    const resolveMonoFamily = () =>
      getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() || "ui-monospace";

    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let quadBuf: WebGLBuffer | null = null;
    let instBuf: WebGLBuffer | null = null;
    let atlasTex: WebGLTexture | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uAtlasGridLoc: WebGLUniformLocation | null = null;

    const MAX_INSTANCES = 14000;
    const STRIDE_FLOATS = 9; // x, y, size, angle, r, g, b, a, glyphIdx
    const instData = new Float32Array(MAX_INSTANCES * STRIDE_FLOATS);

    const uploadAtlasTexture = (family: string) => {
      if (!gl || !atlasTex) return;
      const atlas = createGlyphAtlasCanvas(family);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
    };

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
            console.warn("HeroThinkerWebGL link error:", gl.getProgramInfoLog(program));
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
          new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]),
          gl.STATIC_DRAW
        );
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        instBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
        gl.bufferData(gl.ARRAY_BUFFER, instData.byteLength, gl.DYNAMIC_DRAW);

        const strideBytes = STRIDE_FLOATS * 4;
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, strideBytes, 0);
        gl.vertexAttribDivisor(1, 1);

        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, strideBytes, 4 * 4);
        gl.vertexAttribDivisor(2, 1);

        gl.enableVertexAttribArray(3);
        gl.vertexAttribPointer(3, 1, gl.FLOAT, false, strideBytes, 8 * 4);
        gl.vertexAttribDivisor(3, 1);

        gl.bindVertexArray(null);

        atlasTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, atlasTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        uploadAtlasTexture(resolveMonoFamily());

        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(() => {
            if (!isDestroyed) uploadAtlasTexture(resolveMonoFamily());
          });
        }

        uResLoc = gl.getUniformLocation(program, "uResolution");
        uAtlasGridLoc = gl.getUniformLocation(program, "uAtlasGrid");

        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
    }

    let particles: SwarmGlyph[] = [];
    let explosionShards: ExplosionShard[] = [];
    let bulbCenter = { x: 0, y: 0, r: 60 };
    let activeCellSize = cellSize;
    let lastWidth = 0;
    let lastHeight = 0;
    let dpr = 1;

    // Continuous pointer (desktop hover) + decaying tap pulse (mobile / iPad touch!)
    let pointerX = -9999;
    let pointerY = -9999;
    let tapPulseX = -9999;
    let tapPulseY = -9999;
    let tapPulseStrength = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // Touch handled by tap/drag pulse
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    const onPointerLeave = () => {
      pointerX = -9999;
      pointerY = -9999;
    };

    const onPointerDown = (e: PointerEvent) => {
      // On desktop, particles react fluidly to HOVER; on mobile/iPad (touch), they react to TAP/CLICK!
      if (e.pointerType !== "touch") return;
      if (scrollProgressRef.current > 0.40) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button") || target?.closest("a") || target?.closest("header")) return;
      tapPulseX = e.clientX;
      tapPulseY = e.clientY;
      tapPulseStrength = 1.0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (scrollProgressRef.current > 0.40) return;
      const touch = e.touches[0];
      if (!touch) return;
      tapPulseX = touch.clientX;
      tapPulseY = touch.clientY;
      tapPulseStrength = Math.max(tapPulseStrength, 0.82);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });

    const img = new Image();
    img.src = imageSrc;
    const offscreen = document.createElement("canvas");
    const offCtx = offscreen.getContext("2d", { willReadFrequently: true });

    const computePoints = (targetWidth: number, targetHeight: number) => {
      if (!img.complete || img.naturalWidth === 0 || !offCtx) return;

      // Exact flush-bottom framing matching AsciiCanvas.tsx (ZERO bottom padding/margin!)
      const topReserve = Math.max(62, Math.min(78, targetHeight * 0.08));
      const availableHeight = Math.max(120, targetHeight - topReserve);
      const availableWidth =
        targetWidth >= 1024
          ? Math.min(targetWidth * 0.72, 1120)
          : targetWidth >= 640
          ? Math.min(targetWidth * 0.94, 660)
          : targetWidth * 0.98;

      const imgAspect = img.naturalWidth / img.naturalHeight;
      let drawH = availableHeight;
      let drawW = drawH * imgAspect;
      if (drawW > availableWidth) {
        drawW = availableWidth;
        drawH = drawW / imgAspect;
      }

      const destX = (targetWidth - drawW) * 0.5;
      // Anchor Thinker FLUSH to the bottom edge of the viewport!
      const destY = targetHeight - drawH;

      const minCols = 86;
      const effCell = Math.min(cellSize, Math.max(3.0, drawW / minCols));
      activeCellSize = effCell;

      const cols = Math.floor(drawW / effCell);
      const rows = Math.floor(drawH / effCell);
      if (cols <= 0 || rows <= 0) return;

      offscreen.width = cols;
      offscreen.height = rows;
      offCtx.clearRect(0, 0, cols, rows);
      offCtx.drawImage(img, 0, 0, cols, rows);

      const data = offCtx.getImageData(0, 0, cols, rows).data;

      let bulbMinX = Infinity;
      let bulbMaxX = -Infinity;
      let bulbMinY = Infinity;
      let bulbMaxY = -Infinity;
      let wSum = 0;
      let wxSum = 0;
      let wySum = 0;

      let seed = 739151;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      // Box-Muller Gaussian helper for natural organic beehive density falloff
      const gauss = () => {
        const u = Math.max(0.0001, rand());
        const v = rand();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
      };

      const rawPts: {
        posX: number;
        posY: number;
        r: number;
        baseGlyph: number;
        brightness: number;
        isBulb: boolean;
      }[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isBulb = r / rows < 0.345 && c / cols >= 0.48 && c / cols <= 0.85;
          const idx = (r * cols + c) * 4;
          const alpha = data[idx + 3];
          let brightness = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;

          if (alpha < 20) continue;
          if (brightness < (isBulb ? 0.012 : 0.028)) continue;

          brightness = Math.min(1, Math.pow(brightness, 0.82) * 1.18);
          const charIdx = Math.min(Math.floor(brightness * DENSITY_CHARS.length), DENSITY_CHARS.length - 1);
          const baseChar = DENSITY_CHARS[charIdx] || ".";
          if (baseChar === " ") continue;

          const posX = destX + c * effCell + effCell * 0.5;
          const posY = destY + r * effCell + effCell * 0.5;

          if (isBulb) {
            if (posX < bulbMinX) bulbMinX = posX;
            if (posX > bulbMaxX) bulbMaxX = posX;
            if (posY < bulbMinY) bulbMinY = posY;
            if (posY > bulbMaxY) bulbMaxY = posY;
            if (r / rows < 0.285 && brightness > 0.22) {
              const w = brightness * brightness;
              wSum += w;
              wxSum += posX * w;
              wySum += posY * w;
            }
          }

          rawPts.push({
            posX,
            posY,
            r,
            baseGlyph: CHAR_TO_ATLAS.get(baseChar) ?? 0,
            brightness,
            isBulb,
          });
        }
      }

      if (bulbMinX < Infinity) {
        bulbCenter = {
          x: wSum > 0 ? wxSum / wSum : (bulbMinX + bulbMaxX) * 0.5,
          y: wSum > 0 ? wySum / wSum : (bulbMinY + bulbMaxY) * 0.5,
          r: Math.max(bulbMaxX - bulbMinX, bulbMaxY - bulbMinY) * 0.54,
        };
      } else {
        bulbCenter = { x: destX + drawW * 0.65, y: destY + drawH * 0.18, r: 60 };
      }

      // Asymmetric organic beehive lobes (NOT a circle!) concentrated in center-upper area above D-CREATIVO
      const minDim = Math.min(targetWidth, targetHeight);
      const isCompact = targetWidth < 640;
      const hiveCx = targetWidth * 0.5;
      const hiveCy = targetHeight * (isCompact ? 0.39 : 0.41);

      const lobes = [
        { ox: -0.02 * minDim, oy: -0.03 * minDim, rx: (isCompact ? 0.19 : 0.17) * minDim, ry: (isCompact ? 0.14 : 0.14) * minDim, weight: 0.38 },
        { ox: -0.14 * minDim, oy: -0.12 * minDim, rx: (isCompact ? 0.13 : 0.13) * minDim, ry: (isCompact ? 0.10 : 0.10) * minDim, weight: 0.22 },
        { ox: 0.14 * minDim, oy: 0.03 * minDim, rx: (isCompact ? 0.14 : 0.14) * minDim, ry: (isCompact ? 0.11 : 0.10) * minDim, weight: 0.22 },
        { ox: 0.04 * minDim, oy: 0.12 * minDim, rx: (isCompact ? 0.11 : 0.11) * minDim, ry: (isCompact ? 0.08 : 0.09) * minDim, weight: 0.18 },
      ];

      const pickLobe = () => {
        const p = rand();
        let acc = 0;
        for (let k = 0; k < lobes.length; k++) {
          acc += lobes[k].weight;
          if (p <= acc) return lobes[k];
        }
        return lobes[0];
      };

      const screenDiag = Math.hypot(targetWidth, targetHeight);
      const nextParticles: SwarmGlyph[] = [];
      // Richer, denser visible swarm on mobile (iPhone/iPad) so it reads just as vividly as desktop!
      const swarmStride = isCompact ? 2 : 3;

      for (let i = 0; i < rawPts.length; i++) {
        const rp = rawPts[i];
        const isScout = rand() < (isCompact ? 0.18 : 0.15);
        const lobe = pickLobe();

        const gx = Math.max(-2.4, Math.min(2.4, gauss()));
        const gy = Math.max(-2.4, Math.min(2.4, gauss()));
        const scoutMul = isScout ? 1.85 : 1.0;

        const homeX = hiveCx + lobe.ox + gx * lobe.rx * scoutMul;
        const homeY = hiveCy + lobe.oy + gy * lobe.ry * scoutMul;
        const homeZ = gauss() * 110;

        // Dense teeming hive (+5% larger desktop; boosted crisp visibility on mobile!)
        const isSwarmMember = i % swarmStride === 0 || (isScout && i % 2 === 0);
        const swarmSize = isCompact
          ? (isScout ? 6.4 : 7.2) + Math.pow(rand(), 1.25) * 9.8
          : (isScout ? 5.8 + rand() * 5.2 : 6.4 + Math.pow(rand(), 1.35) * 12.2) * 1.05;

        const heightNorm = 1 - rp.r / Math.max(1, rows);
        const convergeDelay = rp.isBulb
          ? 0.18 + rand() * 0.15
          : Math.min(0.28, heightNorm * 0.16 + rand() * 0.12);

        // Dramatic full-screen 3D fly-out exit radiating from bulb across the whole screen (beyond edges!)
        const dxBulb = rp.posX - bulbCenter.x;
        const dyBulb = rp.posY - bulbCenter.y;
        const distBulb = Math.hypot(dxBulb, dyBulb);
        const normDistBulb = Math.min(1, distBulb / Math.max(1, drawH * 0.92));

        const exitDelay = rp.isBulb
          ? rand() * 0.05
          : 0.05 + normDistBulb * 0.28 + rand() * 0.10;

        const blastAngle =
          Math.atan2(dyBulb, dxBulb) + (rand() - 0.5) * (rp.isBulb ? 1.6 : 1.05);
        // Strong enough so particles literally fly OFF the screen borders in 3D!
        const blastSpeed = rp.isBulb
          ? screenDiag * (0.48 + rand() * 0.42)
          : screenDiag * (0.36 + rand() * 0.44);

        nextParticles.push({
          origX: rp.posX,
          origY: rp.posY,
          baseGlyph: rp.baseGlyph,
          swarmGlyph: SWARM_ATLAS_INDICES[Math.floor(rand() * SWARM_ATLAS_INDICES.length)],
          baseAlpha: Math.min(1, Math.max(0.28, rp.brightness * 1.15)),
          isBulb: rp.isBulb,
          homeX,
          homeY,
          homeZ,
          offX: 0,
          offY: 0,
          velX: 0,
          velY: 0,
          excitement: 0,
          buzzAmpX: (isScout ? 36 : 22) + rand() * (isScout ? 40 : 28),
          buzzAmpY: (isScout ? 30 : 18) + rand() * (isScout ? 34 : 24),
          buzzFreqX: 0.72 + rand() * 0.92,
          buzzFreqY: 0.68 + rand() * 0.88,
          phase1: rand() * Math.PI * 2,
          phase2: rand() * Math.PI * 2,
          swarmSize,
          rotBase: rand() * Math.PI * 2,
          rotSpeed: (rand() - 0.5) * 1.15,
          isSwarmMember,
          isScout,
          convergeDelay,
          exitDelay,
          blastDirX: Math.cos(blastAngle),
          blastDirY: Math.sin(blastAngle),
          blastSpeed,
          blastGrav: rp.isBulb ? 260 + rand() * 280 : 30 + rand() * 120,
          blastZoom: 0.75 + rand() * 2.1, // Flies "toward/past the camera" in 3D!
        });
      }

      // Dedicated golden explosion shards that burst past the entire viewport edges
      const shards: ExplosionShard[] = [];
      const shardCount = targetWidth >= 768 ? 130 : 75;
      for (let s = 0; s < shardCount; s++) {
        const ang = (s / shardCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
        const radialStart = rand() * bulbCenter.r * 0.7;
        shards.push({
          originOffX: Math.cos(ang) * radialStart,
          originOffY: Math.sin(ang) * radialStart,
          dirX: Math.cos(ang),
          dirY: Math.sin(ang) - 0.14 * rand(),
          speed: screenDiag * (0.45 + Math.pow(rand(), 0.75) * 0.55),
          gravity: 220 + rand() * 320,
          size: (targetWidth >= 768 ? 8 : 6) + rand() * 16,
          glyphIdx: SPARK_ATLAS_INDICES[Math.floor(rand() * SPARK_ATLAS_INDICES.length)],
          rotSpeed: (rand() - 0.5) * 9.0,
          delay: rand() * 0.08,
          hotness: 0.6 + rand() * 0.4,
        });
      }

      particles = nextParticles;
      explosionShards = shards;
    };

    let rafId = 0;
    const startTime = performance.now();
    let lastFrameTime = startTime;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);

      const dt = Math.min(0.032, Math.max(0.004, (now - lastFrameTime) * 0.001));
      lastFrameTime = now;

      // Match the exact fixed 100svh canvas box (excludes scrollbar & immune to iOS Safari URL bar jumps!)
      const targetWidth = Math.max(1, Math.round(canvas.clientWidth));
      const targetHeight = Math.max(1, Math.round(canvas.clientHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (targetWidth <= 1 || targetHeight <= 1) return;

      if (targetWidth !== lastWidth || targetHeight !== lastHeight) {
        lastWidth = targetWidth;
        lastHeight = targetHeight;
        canvas.width = Math.floor(targetWidth * dpr);
        canvas.height = Math.floor(targetHeight * dpr);
        if (gl) {
          gl.viewport(0, 0, canvas.width, canvas.height);
        } else if (ctx2d) {
          ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        computePoints(targetWidth, targetHeight);
      }

      if (particles.length === 0 && img.complete && img.naturalWidth > 0) {
        computePoints(targetWidth, targetHeight);
      }
      if (particles.length === 0) return;

      // Read HeroSection's single authoritative smoothScroll directly (ZERO double-lerp desync or flicker!)
      const smoothScroll = scrollProgressRef.current;

      // Once particles have finished flying off screen past 1.24, keep canvas clear for zero wasted GPU
      if (smoothScroll > 1.24) {
        if (gl) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        } else if (ctx2d) {
          ctx2d.clearRect(0, 0, targetWidth, targetHeight);
        }
        return;
      }

      // Frame-locked handoff curves matching HeroSection.tsx 1:1 (ZERO flicker, ZERO jump!)
      const assembleT = smoothstep(0.05, 0.43, smoothScroll);
      const handoffToOriginal = smoothstep(0.41, 0.49, smoothScroll);
      const handoffBackForBlast = smoothstep(0.60, 0.67, smoothScroll);
      const exitGlobalT = smoothstep(0.65, 1.20, smoothScroll);

      const webglEnvelope = Math.max(1 - handoffToOriginal, handoffBackForBlast);
      if (webglEnvelope < 0.005) {
        if (gl) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        } else if (ctx2d) {
          ctx2d.clearRect(0, 0, targetWidth, targetHeight);
        }
        return;
      }

      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

      // Decay touch/tap pulse smoothly on mobile & iPad
      if (tapPulseStrength > 0.005) {
        tapPulseStrength *= Math.pow(0.22, dt);
      } else {
        tapPulseStrength = 0;
      }

      const interactActive = smoothScroll < 0.38;
      const agitateX = tapPulseStrength > 0.05 ? tapPulseX : pointerX;
      const agitateY = tapPulseStrength > 0.05 ? tapPulseY : pointerY;
      const agitatePower = tapPulseStrength > 0.05 ? tapPulseStrength * 1.25 : 1.0;
      const hasAgitator = interactActive && agitateX > -5000;
      const agitateRadius = targetWidth < 640 ? 125 : 185;
      const agitateRadius2 = agitateRadius * agitateRadius;

      const activeBaseCol = COLOR_PALETTE[colorModeRef.current];
      const bulbIsOn = bulbOnRef.current;
      // Match Canvas2D Geist Mono cap-height/em-box size visually so cross-fade is invisible!
      const thinkerQuadSize = activeCellSize * 1.24;

      let instCount = 0;
      const numPts = particles.length;

      for (let i = 0; i < numPts && instCount < MAX_INSTANCES; i++) {
        const pt = particles[i];

        const span = Math.max(0.24, 1 - pt.convergeDelay);
        const localClamped = clamp01((assembleT - pt.convergeDelay) / span);
        const invL = 1 - localClamped;
        const formT = 1 - invL * invL * invL;
        const swarmWeight = 1 - formT;

        let sx = pt.origX;
        let sy = pt.origY;
        let swarmAlphaMul = 1;
        let glyphAngle = 0;
        let depthNorm = 0.5;

        if (swarmWeight > 0.002) {
          // Responsive, graceful dispersion on desktop HOVER (and tap on mobile/iPad!) then silky return home
          if (!prefersReducedMotion && pt.isSwarmMember && swarmWeight > 0.15) {
            if (hasAgitator) {
              const dx = pt.homeX + pt.offX - agitateX;
              const dy = pt.homeY + pt.offY - agitateY;
              const d2 = dx * dx + dy * dy;
              if (d2 < agitateRadius2 && d2 > 0.1) {
                const dist = Math.sqrt(d2);
                const prox = 1 - dist / agitateRadius;
                const nx = dx / dist;
                const ny = dy / dist;
                // Fluid radial parting + tangential swirl so particles glide around the cursor instead of snapping straight out
                const push = (760 + prox * 1120) * agitatePower * prox * dt;
                const swirl = (380 + prox * 520) * agitatePower * prox * dt;
                pt.velX += (nx * push - ny * swirl);
                pt.velY += (ny * push + nx * swirl);
                pt.excitement = Math.min(1, pt.excitement + prox * dt * 2.8);
              }
            }

            // Soft spring pulls dispersed particles gracefully back into the flowing hive
            const springK = 2.15;
            const damping = 0.915;
            pt.velX += -pt.offX * springK * dt;
            pt.velY += -pt.offY * springK * dt;
            pt.velX *= damping;
            pt.velY *= damping;

            pt.offX = Math.max(-165, Math.min(165, pt.offX + pt.velX * dt));
            pt.offY = Math.max(-165, Math.min(165, pt.offY + pt.velY * dt));
            pt.excitement *= Math.pow(0.45, dt);
          } else {
            pt.offX *= 0.88;
            pt.offY *= 0.88;
            pt.excitement *= 0.88;
          }

          // Fluid free-roaming flow + gentle orbital drift so particles travel smoothly instead of vibrating in place
          const driftScale = 1 + pt.excitement * 0.35;
          const relX = pt.homeX - targetWidth * 0.5;
          const relY = pt.homeY - targetHeight * 0.46;
          const orbAng = Math.sin(elapsed * 0.42 + pt.phase1 * 0.35) * 0.14 + elapsed * (0.065 + (pt.isScout ? 0.05 : 0.02));
          const cosO = Math.cos(orbAng);
          const sinO = Math.sin(orbAng);
          const orbX = targetWidth * 0.5 + relX * cosO - relY * sinO;
          const orbY = targetHeight * 0.46 + relX * sinO + relY * cosO;

          const curlX = Math.sin(relY * 0.0085 + elapsed * 0.95) * 26;
          const curlY = Math.cos(relX * 0.0085 - elapsed * 0.85) * 22;

          const bx =
            (Math.sin(elapsed * pt.buzzFreqX + pt.phase1) * pt.buzzAmpX +
              Math.cos(elapsed * pt.buzzFreqY * 0.65 + pt.phase2) * pt.buzzAmpX * 0.45 +
              curlX) *
            driftScale;
          const by =
            (Math.cos(elapsed * pt.buzzFreqY + pt.phase2) * pt.buzzAmpY +
              Math.sin(elapsed * pt.buzzFreqX * 0.62 + pt.phase1) * pt.buzzAmpY * 0.45 +
              curlY) *
            driftScale;

          sx = orbX + pt.offX + bx;
          sy = orbY + pt.offY + by;
          depthNorm = clamp01((pt.homeZ + 180) / 360);
          glyphAngle = (pt.rotBase + elapsed * pt.rotSpeed) * swarmWeight;

          const baseSwarmVis = pt.isSwarmMember
            ? Math.min(0.98, (targetWidth < 640 ? 0.56 : 0.40) + depthNorm * 0.46)
            : 0.0;
          swarmAlphaMul = baseSwarmVis * swarmWeight + Math.min(1, formT * 1.45);
        }

        // ZERO camera parallax on Thinker destination — rock-solid & flush bottom!
        let px = sx * swarmWeight + pt.origX * formT;
        let py = sy * swarmWeight + pt.origY * formT;

        let r = activeBaseCol.r;
        let g = activeBaseCol.g;
        let b = activeBaseCol.b;
        let glyphIdx = pt.baseGlyph;

        if (swarmWeight > 0.52) {
          glyphIdx = pt.swarmGlyph;
          // Brighter crisp glint when bees get agitated or sit closer in depth
          if (pt.excitement > 0.25 || pt.homeZ > 45) {
            r = 255;
            g = 252;
            b = 245;
          } else {
            r = 230;
            g = 212;
            b = 190;
          }
        }

        let size =
          pt.swarmSize * (0.72 + depthNorm * 0.60) * swarmWeight +
          thinkerQuadSize * formT;
        let finalAlpha = (swarmWeight > 0.002 ? pt.baseAlpha * swarmAlphaMul : pt.baseAlpha) * webglEnvelope;

        // FULL-SCREEN 3D FLY-OUT EXIT (particles shoot right past screen edges over the 5 cards section!)
        if (exitGlobalT > 0.001) {
          const exSpan = Math.max(0.28, 1 - pt.exitDelay);
          const exLocal = clamp01((exitGlobalT - pt.exitDelay) / exSpan);
          const exEase = exLocal * exLocal * 1.15;

          px += pt.blastDirX * pt.blastSpeed * exEase;
          py += pt.blastDirY * pt.blastSpeed * exEase + pt.blastGrav * exLocal * exLocal;
          // Grow smoothly as particles rush past the camera in 3D space!
          size *= 1 + exEase * pt.blastZoom * 2.2;
          glyphAngle += exEase * pt.rotSpeed * 2.8;

          if (pt.isBulb && bulbIsOn) {
            if (exLocal < 0.35) {
              const t = exLocal / 0.35;
              r = 255;
              g = Math.round(248 - t * 38);
              b = Math.round(190 - t * 135);
            } else {
              const t = (exLocal - 0.35) / 0.65;
              r = Math.round(255 - t * 65);
              g = Math.round(210 - t * 145);
              b = Math.round(55 - t * 40);
            }
            finalAlpha = Math.min(1, finalAlpha * 1.35) * Math.max(0, 1 - Math.pow(exLocal, 1.35));
          } else {
            finalAlpha *= Math.max(0, 1 - Math.pow(exLocal, 1.25));
          }
        }

        if (finalAlpha < 0.018) continue;
        // Skip only particles well outside the viewport borders
        if (px < -120 || px > targetWidth + 120 || py < -120 || py > targetHeight + 120) continue;

        const o = instCount * STRIDE_FLOATS;
        instData[o] = px;
        instData[o + 1] = py;
        instData[o + 2] = size;
        instData[o + 3] = glyphAngle;
        instData[o + 4] = r / 255;
        instData[o + 5] = g / 255;
        instData[o + 6] = b / 255;
        instData[o + 7] = Math.min(1, finalAlpha);
        instData[o + 8] = glyphIdx;
        instCount++;
      }

      // Dedicated bulb explosion shards rushing past screen edges
      if (exitGlobalT > 0.005) {
        for (let s = 0; s < explosionShards.length && instCount < MAX_INSTANCES; s++) {
          const sh = explosionShards[s];
          const t = clamp01((exitGlobalT - sh.delay) / 0.85);
          if (t <= 0.002 || t >= 0.995) continue;

          const burst = 1 - Math.pow(1 - t, 2.2);
          const sxPos = bulbCenter.x + sh.originOffX + sh.dirX * sh.speed * burst;
          const syPos = bulbCenter.y + sh.originOffY + sh.dirY * sh.speed * burst + sh.gravity * t * t;
          if (sxPos < -120 || sxPos > targetWidth + 120 || syPos < -120 || syPos > targetHeight + 120) continue;

          let sr = activeBaseCol.r;
          let sg = activeBaseCol.g;
          let sb = activeBaseCol.b;
          if (bulbIsOn) {
            if (t < 0.28) {
              const k = t / 0.28;
              sr = 255;
              sg = Math.round(248 - k * 28);
              sb = Math.round(195 - k * 125);
            } else if (t < 0.65) {
              const k = (t - 0.28) / 0.37;
              sr = 255;
              sg = Math.round(220 - k * 95);
              sb = Math.round(70 - k * 50);
            } else {
              const k = (t - 0.65) / 0.35;
              sr = Math.round(255 - k * 90);
              sg = Math.round(125 - k * 80);
              sb = Math.round(20 - k * 12);
            }
          }

          const sAlpha = Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * Math.pow(1 - t, 1.3) * sh.hotness;
          if (sAlpha < 0.02) continue;

          const o = instCount * STRIDE_FLOATS;
          instData[o] = sxPos;
          instData[o + 1] = syPos;
          instData[o + 2] = sh.size * (1 + t * 1.45);
          instData[o + 3] = t * sh.rotSpeed;
          instData[o + 4] = sr / 255;
          instData[o + 5] = sg / 255;
          instData[o + 6] = sb / 255;
          instData[o + 7] = Math.min(1, sAlpha);
          instData[o + 8] = sh.glyphIdx;
          instCount++;
        }
      }

      if (gl && program && vao && instBuf && atlasTex) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(program);
        gl.uniform2f(uResLoc, targetWidth, targetHeight);
        gl.uniform2f(uAtlasGridLoc, ATLAS_COLS, ATLAS_ROWS);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, atlasTex);

        gl.bindBuffer(gl.ARRAY_BUFFER, instBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, instData.subarray(0, instCount * STRIDE_FLOATS));

        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, instCount);
        gl.bindVertexArray(null);
      } else if (ctx2d) {
        ctx2d.clearRect(0, 0, targetWidth, targetHeight);
        ctx2d.textAlign = "center";
        ctx2d.textBaseline = "middle";
        for (let i = 0; i < instCount; i++) {
          const o = i * STRIDE_FLOATS;
          const ch = ATLAS_CHARS[Math.round(instData[o + 8])] || "·";
          ctx2d.fillStyle = `rgba(${Math.round(instData[o + 4] * 255)}, ${Math.round(instData[o + 5] * 255)}, ${Math.round(instData[o + 6] * 255)}, ${instData[o + 7]})`;
          ctx2d.font = `600 ${Math.max(4, Math.round(instData[o + 2]))}px monospace`;
          ctx2d.fillText(ch, instData[o], instData[o + 1]);
        }
      }
    };

    img.onload = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth));
      const h = Math.max(1, Math.round(canvas.clientHeight));
      computePoints(w, h);
    };
    if (img.complete) {
      const w = Math.max(1, Math.round(canvas.clientWidth));
      const h = Math.max(1, Math.round(canvas.clientHeight));
      computePoints(w, h);
    }

    rafId = requestAnimationFrame(render);

    return () => {
      isDestroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("touchmove", onTouchMove);
      if (gl) {
        if (quadBuf) gl.deleteBuffer(quadBuf);
        if (instBuf) gl.deleteBuffer(instBuf);
        if (atlasTex) gl.deleteTexture(atlasTex);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [imageSrc, cellSize, isLoading, scrollProgressRef, bulbOnRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed top-0 left-0 right-0 z-[25] block h-[100svh] w-full pointer-events-none select-none transition-opacity duration-700 ease-out ${
        isLoading ? "opacity-0" : "opacity-100"
      } ${className}`}
    />
  );
}
