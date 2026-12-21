"use client";

import React, { useEffect, useRef } from "react";
import { usePreloader } from "@/context/PreloaderContext";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface HeroThinkerWebGLProps {
  /** 0.0 -> 1.0 scroll progress across the Hero sticky runway */
  scrollProgressRef: React.MutableRefObject<number>;
  /** Smoothed normalized pointer (-1..1) for deep 3D camera parallax */
  mouseParallaxRef: React.MutableRefObject<{ x: number; y: number }>;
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

const HERO_VOLUME_GLYPHS = ["✦", "❖", "✱", "◇", "⚹", "+", "◆", "✧", "•", "▪"];
const SPARK_GLYPHS = ["✦", "✱", "✧", "⚹", "+", "*", "•", "·", "◇"];

const ATLAS_CHARS: string[] = Array.from(
  new Set([
    ...DENSITY_CHARS.filter((c) => c !== " "),
    ...HERO_VOLUME_GLYPHS,
    ...SPARK_GLYPHS,
  ])
);
const CHAR_TO_ATLAS = new Map<string, number>();
ATLAS_CHARS.forEach((ch, idx) => CHAR_TO_ATLAS.set(ch, idx));

const HERO_ATLAS_INDICES = HERO_VOLUME_GLYPHS.map((ch) => CHAR_TO_ATLAS.get(ch) ?? 0);
const SPARK_ATLAS_INDICES = SPARK_GLYPHS.map((ch) => CHAR_TO_ATLAS.get(ch) ?? 0);

const ATLAS_COLS = 8;
const ATLAS_ROWS = Math.ceil(ATLAS_CHARS.length / ATLAS_COLS);

const VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuad;
layout(location = 1) in vec4 aInstPos;  // x=px, y=py, z=size, w=angle
layout(location = 2) in vec4 aInstCol;  // r, g, b, a
layout(location = 3) in vec3 aInstMeta; // x=glyphIdx, y=volumeWeight, z=depthShade

uniform vec2 uResolution;
uniform vec2 uAtlasGrid;

out vec2 vUv;
out vec2 vLocalUv;
out vec4 vColor;
out float vVol;
out float vDepthShade;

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

  float idx = floor(aInstMeta.x + 0.5);
  float col = mod(idx, uAtlasGrid.x);
  float row = floor(idx / uAtlasGrid.x);
  vec2 localUv = aQuad + 0.5;
  vUv = (vec2(col, row) + localUv) / uAtlasGrid;
  vLocalUv = localUv;
  vColor = aInstCol;
  vVol = aInstMeta.y;
  vDepthShade = aInstMeta.z;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
in vec2 vLocalUv;
in vec4 vColor;
in float vVol;
in float vDepthShade;

uniform sampler2D uAtlas;
uniform vec2 uAtlasGrid;

out vec4 fragColor;

void main() {
  float frontMask = texture(uAtlas, vUv).a;

  if (vVol < 0.03) {
    float alpha = frontMask * vColor.a;
    if (alpha < 0.012) discard;
    fragColor = vec4(vColor.rgb, alpha);
    return;
  }

  vec2 cellSizeUv = 1.0 / uAtlasGrid;
  vec2 extrudeOff = vec2(-0.044, -0.054) * cellSizeUv * vVol;
  vec2 hiOff = vec2(0.022, 0.026) * cellSizeUv * vVol;

  vec2 cellMin = floor(vUv * uAtlasGrid) * cellSizeUv + cellSizeUv * 0.02;
  vec2 cellMax = (floor(vUv * uAtlasGrid) + 1.0) * cellSizeUv - cellSizeUv * 0.02;

  float backMask = texture(uAtlas, clamp(vUv + extrudeOff, cellMin, cellMax)).a;
  float hiMask = texture(uAtlas, clamp(vUv + hiOff, cellMin, cellMax)).a;

  float faceGrad = mix(0.72, 1.20, clamp((1.0 - vLocalUv.y) * 0.65 + (1.0 - vLocalUv.x) * 0.35, 0.0, 1.0));
  float rimHighlight = max(0.0, frontMask - hiMask) * 0.48 * vVol;

  vec3 sideCol = vColor.rgb * 0.34;
  vec3 frontCol = min(vec3(1.0), vColor.rgb * mix(1.0, faceGrad * mix(0.64, 1.16, vDepthShade), vVol) + vec3(rimHighlight));

  float sideOnly = max(0.0, backMask - frontMask) * vVol;
  float totalMask = clamp(frontMask + sideOnly * 0.88, 0.0, 1.0);
  float alpha = totalMask * vColor.a;
  if (alpha < 0.015) discard;

  vec3 finalCol = mix(sideCol, frontCol, clamp(frontMask / max(0.001, totalMask), 0.0, 1.0));
  fragColor = vec4(finalCol, alpha);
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
  const cellPx = 96;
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

interface TransitionGlyph {
  origX: number;
  origY: number;
  baseGlyph: number;
  heroGlyph: number;
  baseAlpha: number;
  brightness: number;
  isBulb: boolean;
  // Independent slow 3D wander parameters (each glyph "en su rollo" with deep 3D Z-parallax!)
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  wanderAmpX: number;
  wanderAmpY: number;
  wanderAmpZ: number;
  freqX: number;
  freqY: number;
  freqZ: number;
  phaseX: number;
  phaseY: number;
  phaseZ: number;
  heroSize: number;
  heroRotBase: number;
  heroRotAmp: number;
  heroRotFreq: number;
  isHeroFloat: boolean;
  convergeDelay: number;
  // Shockwave & bulb explosion exit trajectory
  exitDelay: number;
  blastDirX: number;
  blastDirY: number;
  blastSpeed: number;
  blastGrav: number;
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
  mouseParallaxRef,
  imageSrc = "/Thinkerr.jpeg",
  cellSize = 6.5,
  className = "",
}: HeroThinkerWebGLProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { isLoading } = usePreloader();
  const { colorMode } = useColorPalette();
  const colorModeRef = useRef(colorMode);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    if (isLoading) return;

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let isInViewport = true;
    let isDestroyed = false;

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "180px" }
    );
    observer.observe(container);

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
    const STRIDE_FLOATS = 11;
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
        gl.vertexAttribPointer(3, 3, gl.FLOAT, false, strideBytes, 8 * 4);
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

    let particles: TransitionGlyph[] = [];
    let explosionShards: ExplosionShard[] = [];
    let bulbCenter = { x: 0, y: 0, r: 60 };
    let activeCellSize = cellSize;
    let lastWidth = 0;
    let lastHeight = 0;
    let dpr = 1;

    const img = new Image();
    img.src = imageSrc;
    const offscreen = document.createElement("canvas");
    const offCtx = offscreen.getContext("2d", { willReadFrequently: true });

    const computePoints = (targetWidth: number, targetHeight: number) => {
      if (!img.complete || img.naturalWidth === 0 || !offCtx) return;

      // Exact matching framing with AsciiCanvas (alignCenter) so cross-fade handoff is sub-pixel accurate!
      const topReserve = Math.max(66, Math.min(82, targetHeight * 0.085));
      const bottomReserve = Math.max(8, Math.min(24, targetHeight * 0.02));
      const availH = Math.max(100, targetHeight - topReserve - bottomReserve);
      const availW = Math.min(targetWidth * 0.94, targetWidth >= 1024 ? 780 : 640);

      const imgAspect = img.naturalWidth / img.naturalHeight;
      let drawH = availH;
      let drawW = drawH * imgAspect;
      if (drawW > availW) {
        drawW = availW;
        drawH = drawW / imgAspect;
      }

      const destX = (targetWidth - drawW) * 0.5;
      const destY = topReserve + (availH - drawH) * 0.5;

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

      let seed = 427193;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const rawPts: {
        posX: number;
        posY: number;
        r: number;
        c: number;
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
          }

          rawPts.push({
            posX,
            posY,
            r,
            c,
            baseGlyph: CHAR_TO_ATLAS.get(baseChar) ?? 0,
            brightness,
            isBulb,
          });
        }
      }

      if (bulbMinX < Infinity) {
        bulbCenter = {
          x: (bulbMinX + bulbMaxX) * 0.5,
          y: (bulbMinY + bulbMaxY) * 0.5,
          r: Math.max(bulbMaxX - bulbMinX, bulbMaxY - bulbMinY) * 0.56,
        };
      } else {
        bulbCenter = { x: destX + drawW * 0.65, y: destY + drawH * 0.18, r: 60 };
      }

      const minDim = Math.min(targetWidth, targetHeight);
      const nextParticles: TransitionGlyph[] = [];

      for (let i = 0; i < rawPts.length; i++) {
        const rp = rawPts[i];
        const isWide = rand() < 0.26;
        const gx = rand() + rand() - 1.0;
        const gy = rand() + rand() - 1.0;
        const spreadScale = isWide ? minDim * 0.78 : minDim * 0.46;

        const anchorX = gx * spreadScale * ((targetWidth / Math.max(1, targetHeight)) * 0.76);
        const anchorY = gy * spreadScale * 0.84;
        // Deep 3D Z span (-1.15 far background .. +1.15 close foreground!) for strong 3D mouse depth parallax
        const anchorZ = (rand() * 2 - 1) * 1.15;

        const isHeroFloat = i % 9 === 0 || (isWide && i % 4 === 0);
        const heroSize = isWide
          ? (targetWidth >= 768 ? 19 : 14) + rand() * 22
          : (targetWidth >= 768 ? 22 : 16) + Math.pow(rand(), 1.32) * 34;

        const heroGlyph = HERO_ATLAS_INDICES[Math.floor(rand() * HERO_ATLAS_INDICES.length)];

        const heightNorm = 1 - rp.r / Math.max(1, rows);
        const convergeDelay = rp.isBulb
          ? 0.20 + rand() * 0.16
          : Math.min(0.28, heightNorm * 0.16 + rand() * 0.12);

        // Shockwave exit radiates OUTWARD from the exploding Edison lightbulb!
        const dxBulb = rp.posX - bulbCenter.x;
        const dyBulb = rp.posY - bulbCenter.y;
        const distBulb = Math.hypot(dxBulb, dyBulb);
        const normDistBulb = Math.min(1, distBulb / Math.max(1, drawH * 0.92));

        // Bulb pieces shatter IMMEDIATELY on scroll exit; head/shoulders/torso follow smoothly behind the shockwave!
        const exitDelay = rp.isBulb
          ? rand() * 0.06
          : 0.06 + normDistBulb * 0.34 + rand() * 0.10;

        const blastAngle =
          Math.atan2(dyBulb, dxBulb) + (rand() - 0.5) * (rp.isBulb ? 1.5 : 0.9);
        const blastSpeed = rp.isBulb
          ? 260 + rand() * 440
          : 120 + rand() * 250;

        nextParticles.push({
          origX: rp.posX,
          origY: rp.posY,
          baseGlyph: rp.baseGlyph,
          heroGlyph,
          baseAlpha: Math.min(1, Math.max(0.28, rp.brightness * 1.15)),
          brightness: rp.brightness,
          isBulb: rp.isBulb,
          anchorX,
          anchorY,
          anchorZ,
          wanderAmpX: (isWide ? 50 : 30) + rand() * 54,
          wanderAmpY: (isWide ? 44 : 26) + rand() * 48,
          wanderAmpZ: 60 + rand() * 110,
          freqX: 0.20 + rand() * 0.34,
          freqY: 0.18 + rand() * 0.32,
          freqZ: 0.16 + rand() * 0.28,
          phaseX: rand() * Math.PI * 2,
          phaseY: rand() * Math.PI * 2,
          phaseZ: rand() * Math.PI * 2,
          heroSize,
          heroRotBase: (rand() - 0.5) * 1.6,
          heroRotAmp: 0.28 + rand() * 0.55,
          heroRotFreq: 0.24 + rand() * 0.42,
          isHeroFloat,
          convergeDelay,
          exitDelay,
          blastDirX: Math.cos(blastAngle),
          blastDirY: Math.sin(blastAngle),
          blastSpeed,
          blastGrav: rp.isBulb ? 240 + rand() * 260 : 40 + rand() * 90,
        });
      }

      // Dedicated incandescent golden explosion sparks bursting out of the lightbulb when Thinker starts deforming!
      const shards: ExplosionShard[] = [];
      const shardCount = targetWidth >= 768 ? 115 : 70;
      for (let s = 0; s < shardCount; s++) {
        const ang = (s / shardCount) * Math.PI * 2 + (rand() - 0.5) * 0.45;
        const radialStart = rand() * bulbCenter.r * 0.72;
        shards.push({
          originOffX: Math.cos(ang) * radialStart,
          originOffY: Math.sin(ang) * radialStart,
          dirX: Math.cos(ang),
          dirY: Math.sin(ang) - 0.22 * rand(),
          speed: 220 + Math.pow(rand(), 0.75) * 560,
          gravity: 220 + rand() * 340,
          size: (targetWidth >= 768 ? 10 : 8) + rand() * 18,
          glyphIdx: SPARK_ATLAS_INDICES[Math.floor(rand() * SPARK_ATLAS_INDICES.length)],
          rotSpeed: (rand() - 0.5) * 8.0,
          delay: rand() * 0.08,
          hotness: 0.55 + rand() * 0.45,
        });
      }

      particles = nextParticles;
      explosionShards = shards;
    };

    let rafId = 0;
    const startTime = performance.now();
    let smoothScroll = 0;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (!isInViewport) return;

      const rect = container.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetWidth = Math.floor(rect.width);
      const targetHeight = Math.floor(rect.height);
      if (targetWidth <= 1 || targetHeight <= 1) return;

      if (targetWidth !== lastWidth || targetHeight !== lastHeight) {
        lastWidth = targetWidth;
        lastHeight = targetHeight;
        canvas.width = Math.floor(targetWidth * dpr);
        canvas.height = Math.floor(targetHeight * dpr);
        canvas.style.width = `${targetWidth}px`;
        canvas.style.height = `${targetHeight}px`;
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

      const rawScroll = scrollProgressRef.current;
      smoothScroll += (rawScroll - smoothScroll) * 0.14;
      if (Math.abs(rawScroll - smoothScroll) < 0.0004) smoothScroll = rawScroll;

      // Handoff curve:
      // 0.00 -> 0.46: WebGL sculpted 3D floating glyphs converge cleanly onto the Thinker's silhouette
      // 0.39 -> 0.48: Smooth cross-fade OUT of WebGL as exact original Canvas2D AsciiCanvas takes over at 100%!
      // 0.48 -> 0.63: Original Canvas2D AsciiCanvas owns the stage completely (WebGL stays clear = 0 overlap!)
      // 0.63 -> 0.70: WebGL smoothly takes back over right as the Edison bulb EXPLODES!
      // 0.64 -> 1.00: Blazing golden bulb explosion + slow shockwave unraveling of the Thinker!
      const assembleT = smoothstep(0.04, 0.46, smoothScroll);
      const handoffToOriginal = smoothstep(0.39, 0.48, smoothScroll);
      const handoffBackForBlast = smoothstep(0.63, 0.70, smoothScroll);
      const exitGlobalT = smoothstep(0.64, 1.0, smoothScroll);

      // WebGL visibility envelope: 1.0 during Act 1 & convergence, 0.0 during original AsciiCanvas showcase, 1.0 during bulb explosion & dissolve!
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
      const mp = mouseParallaxRef.current;

      // AMPLIFIED 3D depth parallax (deeper yaw/pitch + stronger lateral perspective axis on mouse move!)
      const camYaw = mp.x * 0.56;
      const camPitch = -mp.y * 0.36;
      const cosYaw = Math.cos(camYaw);
      const sinYaw = Math.sin(camYaw);
      const cosPitch = Math.cos(camPitch);
      const sinPitch = Math.sin(camPitch);

      const syncedPxOff = -mp.x * 24;
      const syncedPyOff = -mp.y * 16;

      const activeBaseCol = COLOR_PALETTE[colorModeRef.current];
      const cloudCx = targetWidth * 0.5;
      const cloudCy = targetHeight * 0.41;
      const thinkerQuadSize = activeCellSize * 1.12;

      let instCount = 0;
      const numPts = particles.length;

      for (let i = 0; i < numPts && instCount < MAX_INSTANCES; i++) {
        const pt = particles[i];

        const span = Math.max(0.24, 1 - pt.convergeDelay);
        const localRaw = (assembleT - pt.convergeDelay) / span;
        const localClamped = clamp01(localRaw);
        const invL = 1 - localClamped;
        const formT = 1 - invL * invL * invL;
        const floatWeight = 1 - formT;

        let floatX = pt.origX;
        let floatY = pt.origY;
        let floatDepthScale = 1;
        let floatDepthNorm = 0.5;
        let floatAlphaMul = 1;
        let glyphAngle = 0;

        if (floatWeight > 0.002) {
          // Slow, calm, independent 3D wander ("cada una en su rollo") with deep Z parallax!
          const wx =
            pt.anchorX +
            Math.sin(elapsed * pt.freqX + pt.phaseX) * pt.wanderAmpX +
            Math.cos(elapsed * pt.freqY * 0.62 + pt.phaseZ) * (pt.wanderAmpX * 0.38);
          const wy =
            pt.anchorY +
            Math.cos(elapsed * pt.freqY + pt.phaseY) * pt.wanderAmpY +
            Math.sin(elapsed * pt.freqX * 0.58 + pt.phaseX) * (pt.wanderAmpY * 0.36);
          const wz = pt.anchorZ * 340 + Math.sin(elapsed * pt.freqZ + pt.phaseZ) * pt.wanderAmpZ;

          const rx1 = wx * cosYaw - wz * sinYaw;
          const rz1 = wx * sinYaw + wz * cosYaw;
          const ry2 = wy * cosPitch - rz1 * sinPitch;
          const rz2 = wy * sinPitch + rz1 * cosPitch;

          const camZ = 660;
          const depthZ = Math.max(170, camZ - rz2);
          const persp = camZ / depthZ;

          // Deep lateral & vertical depth parallax scaled by perspective plane!
          floatX = cloudCx + rx1 * persp - mp.x * 112 * persp;
          floatY = cloudCy + ry2 * persp - mp.y * 72 * persp;
          floatDepthScale = Math.min(1.85, Math.max(0.42, persp));
          floatDepthNorm = clamp01((persp - 0.5) / 1.05);
          glyphAngle =
            (pt.heroRotBase + Math.sin(elapsed * pt.heroRotFreq + pt.phaseY) * pt.heroRotAmp) * floatWeight;

          const baseFloatVis = pt.isHeroFloat ? 0.50 + floatDepthNorm * 0.46 : 0.0;
          floatAlphaMul = baseFloatVis * floatWeight + Math.min(1, formT * 1.4);
        }

        const targetX = pt.origX + syncedPxOff;
        const targetY = pt.origY + syncedPyOff;

        let px = floatX * floatWeight + targetX * formT;
        let py = floatY * floatWeight + targetY * formT;
        let r = activeBaseCol.r;
        let g = activeBaseCol.g;
        let b = activeBaseCol.b;
        let glyphIdx = pt.baseGlyph;

        if (floatWeight > 0.5) {
          glyphIdx = pt.heroGlyph;
          if (pt.anchorZ > 0.2) {
            r = 255;
            g = 252;
            b = 246;
          } else {
            r = 230;
            g = 212;
            b = 190;
          }
        }

        let size = pt.heroSize * floatDepthScale * floatWeight + thinkerQuadSize * formT;
        let finalAlpha = (floatWeight > 0.002 ? pt.baseAlpha * floatAlphaMul : pt.baseAlpha) * webglEnvelope;
        let volumeWeight = floatWeight;

        // LIGHTBULB EXPLOSION & SHOCKWAVE UNRAVELING (0.64 -> 1.00)
        if (exitGlobalT > 0.001) {
          const exSpan = Math.max(0.26, 1 - pt.exitDelay);
          const exLocal = clamp01((exitGlobalT - pt.exitDelay) / exSpan);
          const exEase = exLocal * exLocal * (3 - 2 * exLocal);

          px += pt.blastDirX * pt.blastSpeed * exEase;
          py += pt.blastDirY * pt.blastSpeed * exEase + pt.blastGrav * exLocal * exLocal;
          size *= 1 + exEase * (pt.isBulb ? 1.8 : 1.15);
          glyphAngle += exEase * pt.heroRotBase * (pt.isBulb ? 3.2 : 1.4);
          volumeWeight = Math.max(volumeWeight, exEase * 0.85);

          // Exploding bulb glyphs blaze bright incandescent gold -> amber -> cooling ember!
          if (pt.isBulb) {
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
            finalAlpha = Math.min(1, finalAlpha * 1.45) * Math.max(0, 1 - exLocal * 1.08);
          } else {
            // Subtle warm golden light wash on nearby upper body particles right after blast
            const glowWash = Math.max(0, (1 - pt.exitDelay * 2.2) * Math.sin(exLocal * Math.PI) * 0.45);
            r = Math.min(255, Math.round(r + (255 - r) * glowWash));
            g = Math.min(255, Math.round(g + (212 - g) * glowWash));
            b = Math.round(b * (1 - glowWash * 0.4));
            finalAlpha *= Math.max(0, 1 - exEase * 1.06);
          }
        }

        if (finalAlpha < 0.018) continue;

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
        instData[o + 9] = volumeWeight;
        instData[o + 10] = floatDepthNorm;
        instCount++;
      }

      // Dedicated incandescent golden explosion shards bursting radially out of the Edison bulb!
      if (exitGlobalT > 0.005) {
        for (let s = 0; s < explosionShards.length && instCount < MAX_INSTANCES; s++) {
          const sh = explosionShards[s];
          const t = clamp01((exitGlobalT - sh.delay) / 0.72);
          if (t <= 0.002 || t >= 0.995) continue;

          // Explosive initial burst easing out + real parabolic gravity arc
          const burst = 1 - Math.pow(1 - t, 2.3);
          const sx = bulbCenter.x + syncedPxOff + sh.originOffX + sh.dirX * sh.speed * burst;
          const sy =
            bulbCenter.y + syncedPyOff + sh.originOffY + sh.dirY * sh.speed * burst + sh.gravity * t * t;

          // Incandescent temperature color ramp: brilliant white-gold -> rich gold -> ember orange
          let sr = 255;
          let sg = 246;
          let sb = 185;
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

          const sAlpha = Math.sin(Math.min(1, t * 5) * Math.PI * 0.5) * Math.pow(1 - t, 1.35) * sh.hotness;
          if (sAlpha < 0.02) continue;

          const o = instCount * STRIDE_FLOATS;
          instData[o] = sx;
          instData[o + 1] = sy;
          instData[o + 2] = sh.size * (1.2 - t * 0.45);
          instData[o + 3] = t * sh.rotSpeed;
          instData[o + 4] = sr / 255;
          instData[o + 5] = sg / 255;
          instData[o + 6] = sb / 255;
          instData[o + 7] = Math.min(1, sAlpha);
          instData[o + 8] = sh.glyphIdx;
          instData[o + 9] = 0.65 * (1 - t);
          instData[o + 10] = 1.0;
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
      const rect = container.getBoundingClientRect();
      computePoints(Math.floor(rect.width), Math.floor(rect.height));
    };
    if (img.complete) {
      const rect = container.getBoundingClientRect();
      computePoints(Math.floor(rect.width), Math.floor(rect.height));
    }

    rafId = requestAnimationFrame(render);

    return () => {
      isDestroyed = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      if (gl) {
        if (quadBuf) gl.deleteBuffer(quadBuf);
        if (instBuf) gl.deleteBuffer(instBuf);
        if (atlasTex) gl.deleteTexture(atlasTex);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [imageSrc, cellSize, isLoading, scrollProgressRef, mouseParallaxRef]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full select-none pointer-events-none transition-opacity duration-700 ease-out ${
        isLoading ? "opacity-0" : "opacity-100"
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
