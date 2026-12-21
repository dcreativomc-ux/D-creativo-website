"use client";

import React, { useEffect, useRef } from "react";
import { usePreloader } from "@/context/PreloaderContext";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface HeroThinkerWebGLProps {
  /** 0.0 -> 1.0 scroll progress across the Hero sticky runway */
  scrollProgressRef: React.MutableRefObject<number>;
  /** Smoothed normalized pointer (-1..1) for real 3D camera depth parallax */
  mouseParallaxRef: React.MutableRefObject<{ x: number; y: number }>;
  imageSrc?: string;
  cellSize?: number;
  className?: string;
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
  glyphIdx: number;
  heat: number;
  onFloor: boolean;
}

// Exact original AsciiCanvas palette: warm ivory & pure white
const COLOR_PALETTE: ColorRGB[] = [
  { r: 230, g: 212, b: 190 }, // #e6d4be
  { r: 255, g: 255, b: 255 }, // #ffffff
];

// Exact original AsciiCanvas density ramp (index 0 = space -> dark bronze contours stay empty!)
const DENSITY_CHARS = [
  " ", "·", "•", "⚹", "+", "✱", "◇", "❖", "✦", "✱", "✧", "❖", "⚹",
];

// Exact original Matrix & storm symbols (same elements that compose the Thinker)
const MATRIX_GLYPHS = [
  "✧", "✱", "✧", "✱", "▪", "❖", "✦", "✧", "⚹", "◇", "◆", "•", "·", "+", "*", "¤", "÷", "×", "▰", "▱",
];

// Bold, sculptural subset of the Thinker's own symbols for the floating 3D Hero pieces
const HERO_VOLUME_GLYPHS = ["✦", "❖", "✱", "◇", "⚹", "+", "◆", "✧", "•", "▪"];

const EMBED_WORD = "D-CREATIVO";

const ATLAS_CHARS: string[] = Array.from(
  new Set([
    ...DENSITY_CHARS.filter((c) => c !== " "),
    ...MATRIX_GLYPHS,
    ...HERO_VOLUME_GLYPHS,
    ...Array.from(EMBED_WORD),
  ])
);
const CHAR_TO_ATLAS = new Map<string, number>();
ATLAS_CHARS.forEach((ch, idx) => CHAR_TO_ATLAS.set(ch, idx));

const MATRIX_ATLAS_INDICES = MATRIX_GLYPHS.map((ch) => CHAR_TO_ATLAS.get(ch) ?? 0);
const HERO_ATLAS_INDICES = HERO_VOLUME_GLYPHS.map((ch) => CHAR_TO_ATLAS.get(ch) ?? 0);
const EMBED_ATLAS_INDICES = Array.from(EMBED_WORD).map((ch) => CHAR_TO_ATLAS.get(ch) ?? 0);

const ATLAS_COLS = 8;
const ATLAS_ROWS = Math.ceil(ATLAS_CHARS.length / ATLAS_COLS);

const VERTEX_SHADER = `#version 300 es
precision highp float;

// Unit quad (-0.5..0.5)
layout(location = 0) in vec2 aQuad;
// aInstPos: x=posX(px), y=posY(px), z=size(px), w=angle(rad)
layout(location = 1) in vec4 aInstPos;
// aInstCol: x=r(0..1), y=g(0..1), z=b(0..1), w=alpha(0..1)
layout(location = 2) in vec4 aInstCol;
// aInstMeta: x=atlasIndex, y=volumeWeight(0=exact flat Thinker ASCII, 1=sculpted 3D Hero glyph), z=depthShade(0..1)
layout(location = 3) in vec3 aInstMeta;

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

  // When locked into the Thinker (vVol ~ 0), render 100% pure crisp original ASCII glyph!
  if (vVol < 0.03) {
    float alpha = frontMask * vColor.a;
    if (alpha < 0.012) discard;
    fragColor = vec4(vColor.rgb, alpha);
    return;
  }

  // Sculpted 3D volumetric extrusion + directional bevel lighting for floating Act 1 Hero glyphs
  vec2 cellSizeUv = 1.0 / uAtlasGrid;
  vec2 extrudeOff = vec2(-0.042, -0.052) * cellSizeUv * vVol;
  vec2 hiOff = vec2(0.022, 0.026) * cellSizeUv * vVol;

  // Clamp lookup inside the same glyph cell so neighbors never bleed
  vec2 cellMin = floor(vUv * uAtlasGrid) * cellSizeUv + cellSizeUv * 0.02;
  vec2 cellMax = (floor(vUv * uAtlasGrid) + 1.0) * cellSizeUv - cellSizeUv * 0.02;

  float backMask = texture(uAtlas, clamp(vUv + extrudeOff, cellMin, cellMax)).a;
  float hiMask = texture(uAtlas, clamp(vUv + hiOff, cellMin, cellMax)).a;

  // Directional gradient across glyph face (bright top-left key light -> shaded bottom-right)
  float faceGrad = mix(0.74, 1.18, clamp((1.0 - vLocalUv.y) * 0.65 + (1.0 - vLocalUv.x) * 0.35, 0.0, 1.0));
  float rimHighlight = max(0.0, frontMask - hiMask) * 0.45 * vVol;

  // Extruded dark bronze/ivory side wall gives unmistakable physical 3D thickness
  vec3 sideCol = vColor.rgb * 0.36;
  vec3 frontCol = min(vec3(1.0), vColor.rgb * mix(1.0, faceGrad * mix(0.68, 1.12, vDepthShade), vVol) + vec3(rimHighlight));

  float sideOnly = max(0.0, backMask - frontMask) * vVol;
  float totalMask = clamp(frontMask + sideOnly * 0.85, 0.0, 1.0);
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
  const cellPx = 96; // High-res 96px glyph cells for razor-sharp big 3D Hero symbols + crisp 6.5px Thinker ASCII
  const atlas = document.createElement("canvas");
  atlas.width = ATLAS_COLS * cellPx;
  atlas.height = ATLAS_ROWS * cellPx;
  const ctx = atlas.getContext("2d");
  if (!ctx) return atlas;

  ctx.clearRect(0, 0, atlas.width, atlas.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Exact 600 weight & Geist Mono font matching original AsciiCanvas.tsx!
  ctx.font = `600 ${Math.floor(cellPx * 0.78)}px ${monoFamily}, ui-monospace, monospace`;

  for (let i = 0; i < ATLAS_CHARS.length; i++) {
    const col = i % ATLAS_COLS;
    const row = Math.floor(i / ATLAS_COLS);
    const cx = col * cellPx + cellPx * 0.5;
    const cy = row * cellPx + cellPx * 0.52;
    ctx.fillText(ATLAS_CHARS[i], cx, cy);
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

interface ThinkerParticle {
  // Exact original AsciiCanvas point data
  origX: number;
  origY: number;
  col: number;
  row: number;
  baseGlyph: number;
  currentGlyph: number;
  heroGlyph: number;
  brightness: number;
  baseAlpha: number;
  colorR: number;
  colorG: number;
  colorB: number;
  glitchTimer: number;
  isWordSlot: boolean;
  wordIndex: number;
  isBulb: boolean;
  // Independent, slow, organic 3D wander parameters (each glyph "en su rollo", NO circular orbit!)
  anchorX: number;       // normalized -1..1 offset from center
  anchorY: number;
  anchorZ: number;       // -1 far .. +1 near
  wanderAmpX: number;
  wanderAmpY: number;
  wanderAmpZ: number;
  freqX: number;
  freqY: number;
  freqZ: number;
  phaseX: number;
  phaseY: number;
  phaseZ: number;
  heroSize: number;      // large sculpted 3D glyph size in Act 1 -> shrinks smoothly to exact cellSize!
  heroRotBase: number;
  heroRotAmp: number;
  heroRotFreq: number;
  isHeroFloat: boolean;  // visible in Act 1 floating 3D cloud
  convergeDelay: number;
  exitDelay: number;
  exitDirX: number;
  exitDirY: number;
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
  const { colorMode, togglePalette } = useColorPalette();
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

    const resolveMonoFamily = () => {
      const val = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim();
      return val || "ui-monospace";
    };

    let program: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let quadBuf: WebGLBuffer | null = null;
    let instBuf: WebGLBuffer | null = null;
    let atlasTex: WebGLTexture | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uAtlasGridLoc: WebGLUniformLocation | null = null;

    const MAX_INSTANCES = 14000;
    const STRIDE_FLOATS = 11; // 4 (pos/size/angle) + 4 (rgba) + 3 (glyphIdx, volumeWeight, depthShade)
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

        // Re-bake atlas with exact Geist Mono once web fonts settle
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

    let isDestroyed = false;
    let particles: ThinkerParticle[] = [];
    let activeCellSize = cellSize;
    let maxCols = 0;
    let maxRows = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    let dpr = 1;

    const activeWaves: RippleWave[] = [];
    const matrixStreams: MatrixStream[] = [];
    const activeSparks: BulbSpark[] = [];
    let bodyGrid: Uint8Array | null = null;
    let gridMeta = { cols: 0, rows: 0, cell: 1, destX: 0, destY: 0, floorY: 0 };
    let appliedColorMode = colorModeRef.current;
    let hasPendingColorWave = false;
    let bulbGlowProgress = 0;
    let bulbBounds = { minX: 0, maxX: 0, minY: 0, maxY: 0, centerX: 0, centerY: 0, radius: 0 };

    let mouseX = -1000;
    let mouseY = -1000;
    let smoothAssembly = 0;
    let currentPxOffset = 0;
    let currentPyOffset = 0;

    const img = new Image();
    img.src = imageSrc;
    const offscreen = document.createElement("canvas");
    const offCtx = offscreen.getContext("2d", { willReadFrequently: true });

    const initMatrixStreams = (numCols: number) => {
      matrixStreams.length = 0;
      const count = Math.min(24, Math.floor(numCols * 0.28));
      for (let i = 0; i < count; i++) {
        matrixStreams.push({
          col: Math.floor(Math.random() * numCols),
          y: Math.random() * 80 - 40,
          speed: 0.08 + Math.random() * 0.12,
          length: 6 + Math.floor(Math.random() * 8),
        });
      }
    };

    const computePoints = (targetWidth: number, targetHeight: number) => {
      if (!img.complete || img.naturalWidth === 0 || !offCtx) return;

      // Exact original Thinker framing centered cleanly below the navbar
      const topReserve = Math.max(66, Math.min(82, targetHeight * 0.085));
      const bottomReserve = Math.max(8, Math.min(24, targetHeight * 0.02));
      const availH = Math.max(160, targetHeight - topReserve - bottomReserve);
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

      // Exact original cellSize & minCols logic from AsciiCanvas.tsx (preserves Thinker 1:1!)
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

      // Exact original pedestal D-CREATIVO embed coordinates
      const centerRow = Math.floor(rows * 0.88);
      const centerCol = Math.floor(cols * 0.42);
      const startCol = centerCol - Math.floor(EMBED_WORD.length / 2);
      const endCol = startCol + EMBED_WORD.length - 1;

      let bulbMinX = Infinity;
      let bulbMaxX = -Infinity;
      let bulbMinY = Infinity;
      let bulbMaxY = -Infinity;

      let seed = 427193;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };

      const nextParticles: ThinkerParticle[] = [];
      const minDim = Math.min(targetWidth, targetHeight);
      let pointIdx = 0;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isWord = r === centerRow && c >= startCol && c <= endCol;
          const isBulb = r / rows < 0.345 && c / cols >= 0.48 && c / cols <= 0.85;

          const idx = (r * cols + c) * 4;
          const alpha = data[idx + 3];
          let brightness = (0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]) / 255;

          if (!isWord) {
            if (alpha < 20) continue;
            if (brightness < (isBulb ? 0.012 : 0.028)) continue;
          } else {
            brightness = Math.max(0.2, brightness);
          }

          // EXACT original AsciiCanvas gamma curve & character mapping (zero alteration to Thinker!)
          brightness = Math.min(1, Math.pow(brightness, 0.82) * 1.18);
          const charIdx = Math.min(Math.floor(brightness * DENSITY_CHARS.length), DENSITY_CHARS.length - 1);
          const baseChar = DENSITY_CHARS[charIdx] || ".";

          // Keep empty dark contours (" ") genuinely transparent just like original Canvas2D fillText(" ")!
          if (!isWord && baseChar === " ") continue;

          const baseGlyph = CHAR_TO_ATLAS.get(baseChar) ?? 0;

          const posX = destX + c * effCell + effCell * 0.5;
          const posY = destY + r * effCell + effCell * 0.5;

          if (isBulb) {
            if (posX < bulbMinX) bulbMinX = posX;
            if (posX > bulbMaxX) bulbMaxX = posX;
            if (posY < bulbMinY) bulbMinY = posY;
            if (posY > bulbMaxY) bulbMaxY = posY;
          }

          // Independent organic 3D cluster distribution (majority concentrated loosely in center, some drifting wide — NO circular orbit!)
          const isWide = rand() < 0.24;
          // Gaussian-like central bias via average of 2 randoms
          const gx = (rand() + rand() - 1.0);
          const gy = (rand() + rand() - 1.0);
          const spreadScale = isWide ? minDim * 0.72 : minDim * 0.44;
          const anchorX = gx * spreadScale * (targetWidth / Math.max(1, targetHeight) * 0.72);
          const anchorY = gy * spreadScale * 0.82;
          const anchorZ = rand() * 2 - 1; // -1 far .. +1 close

          // Larger, sculptural 3D pieces in Act 1 so every floating symbol has real physical volume & presence!
          const isHeroFloat = pointIdx % 9 === 0 || (isWide && pointIdx % 4 === 0);
          const heroSize = isWide
            ? (targetWidth >= 768 ? 18 : 14) + rand() * 20
            : (targetWidth >= 768 ? 22 : 16) + Math.pow(rand(), 1.35) * 32;

          const heroGlyph = HERO_ATLAS_INDICES[Math.floor(rand() * HERO_ATLAS_INDICES.length)];

          // Smooth bottom-to-top convergence with bulb crowning cleanly
          const heightNorm = 1 - r / Math.max(1, rows);
          const convergeDelay = isBulb
            ? 0.22 + rand() * 0.16
            : Math.min(0.30, heightNorm * 0.18 + rand() * 0.12);

          // Gradual outer-to-inner slow unraveling when scrolling out of Hero
          const radialNorm = Math.hypot(posX - (destX + drawW * 0.5), posY - (destY + drawH * 0.5)) / Math.max(1, drawH * 0.55);
          const exitDelay = Math.max(0, Math.min(0.45, (1 - Math.min(1, radialNorm)) * 0.32 + rand() * 0.16));
          const exitAngle = Math.atan2(posY - (destY + drawH * 0.52), posX - (destX + drawW * 0.5)) + (rand() - 0.5) * 1.1;
          const exitDist = 110 + rand() * 260;

          nextParticles.push({
            origX: posX,
            origY: posY,
            col: c,
            row: r,
            baseGlyph,
            currentGlyph: baseGlyph,
            heroGlyph,
            brightness,
            baseAlpha: Math.min(1, Math.max(0.28, brightness * 1.15)), // Exact original AsciiCanvas alpha!
            colorR: baseCol.r,
            colorG: baseCol.g,
            colorB: baseCol.b,
            glitchTimer: 0,
            isWordSlot: isWord,
            wordIndex: isWord ? c - startCol : -1,
            isBulb,
            anchorX,
            anchorY,
            anchorZ,
            // Slow, independent wandering amplitudes & frequencies ("cada una en su rollo", calm & hypnotic!)
            wanderAmpX: (isWide ? 48 : 28) + rand() * 52,
            wanderAmpY: (isWide ? 42 : 24) + rand() * 46,
            wanderAmpZ: 45 + rand() * 85,
            freqX: 0.20 + rand() * 0.34,
            freqY: 0.18 + rand() * 0.32,
            freqZ: 0.16 + rand() * 0.26,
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
            exitDirX: Math.cos(exitAngle) * exitDist,
            exitDirY: Math.sin(exitAngle) * exitDist - 120,
          });
          pointIdx++;
        }
      }

      if (bulbMinX < Infinity) {
        bulbBounds = {
          minX: bulbMinX,
          maxX: bulbMaxX,
          minY: bulbMinY,
          maxY: bulbMaxY,
          centerX: (bulbMinX + bulbMaxX) * 0.5,
          centerY: (bulbMinY + bulbMaxY) * 0.5,
          radius: Math.max(bulbMaxX - bulbMinX, bulbMaxY - bulbMinY) * 0.56,
        };
      }

      const solidGrid = new Uint8Array(cols * rows);
      let maxBodyY = destY + rows * effCell - 4;
      for (let i = 0; i < nextParticles.length; i++) {
        const pt = nextParticles[i];
        if (!pt.isBulb && pt.brightness > 0.14) {
          solidGrid[pt.row * cols + pt.col] = 1;
          if (pt.origY > maxBodyY) maxBodyY = pt.origY;
        }
      }
      bodyGrid = solidGrid;
      gridMeta = {
        cols,
        rows,
        cell: effCell,
        destX,
        destY,
        floorY: Math.min(targetHeight - 6, maxBodyY),
      };

      particles = nextParticles;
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

    const triggerWaveAt = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      const clickX = Math.max(0, Math.min(rect.width, clientX - rect.left)) - currentPxOffset;
      const clickY = Math.max(0, Math.min(rect.height, clientY - rect.top)) - currentPyOffset;

      const nextColor = COLOR_PALETTE[(colorModeRef.current + 1) % COLOR_PALETTE.length];
      togglePalette();

      activeWaves.push({
        x: clickX,
        y: clickY,
        radius: 0,
        maxRadius: Math.hypot(rect.width, rect.height) * 1.35,
        speed: 9.5,
        toColor: nextColor,
      });
      hasPendingColorWave = true;

      const clickedBulb =
        bulbBounds.radius > 0 &&
        (Math.hypot(clickX - bulbBounds.centerX, clickY - bulbBounds.centerY) <= bulbBounds.radius * 1.2 ||
          (clickX >= bulbBounds.minX - 18 &&
            clickX <= bulbBounds.maxX + 18 &&
            clickY >= bulbBounds.minY - 24 &&
            clickY <= bulbBounds.maxY + 18));

      if (clickedBulb && particles.length > 0) {
        const bulbPts = particles.filter((p) => p.isBulb && p.brightness > 0.18);
        const spawnCount = Math.min(26, bulbPts.length);
        for (let s = 0; s < spawnCount; s++) {
          if (activeSparks.length >= 90) activeSparks.shift();
          const src = bulbPts[Math.floor(Math.random() * bulbPts.length)];
          const ang = Math.atan2(src.origY - bulbBounds.centerY, src.origX - bulbBounds.centerX);
          const sp = 0.7 + Math.random() * 1.4;
          activeSparks.push({
            x: src.origX,
            y: src.origY,
            vx: Math.cos(ang) * sp + (Math.random() - 0.5) * 1.4,
            vy: Math.sin(ang) * sp * 0.6 - Math.random() * 1.6,
            glyphIdx: src.baseGlyph,
            heat: 1.0,
            onFloor: false,
          });
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (smoothAssembly < 0.65) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button") || target?.closest("a")) return;
      triggerWaveAt(e.clientX, e.clientY);
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("mouseleave", handleMouseLeave);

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

      // Balanced, continuous scroll choreography (ZERO dead scroll!):
      // 0.00 -> 0.48: Big volumetric 3D floating glyphs steadily converge & shrink into the exact Thinker
      // 0.48 -> 0.64: Crisp, vivid Thinker showcase peak (100% locked & interactive)
      // 0.64 -> 1.00: Long, slow, poetic piece-by-piece unraveling & upward float-out!
      const assembleT = smoothstep(0.04, 0.48, smoothScroll);
      const exitGlobalT = smoothstep(0.64, 1.0, smoothScroll);
      smoothAssembly = assembleT * (1 - exitGlobalT);

      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      const mp = mouseParallaxRef.current;

      currentPxOffset = -mp.x * 18;
      currentPyOffset = -mp.y * 12;

      if (appliedColorMode !== colorModeRef.current) {
        if (!hasPendingColorWave) {
          activeWaves.push({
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

      // 1. Update click ripple shockwaves
      for (let w = activeWaves.length - 1; w >= 0; w--) {
        const wave = activeWaves[w];
        wave.radius += wave.speed;
        if (wave.radius > wave.maxRadius) {
          for (let i = 0; i < particles.length; i++) {
            particles[i].colorR = wave.toColor.r;
            particles[i].colorG = wave.toColor.g;
            particles[i].colorB = wave.toColor.b;
          }
          activeWaves.splice(w, 1);
        }
      }

      // 2. Update Matrix rain streams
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

      const cycleTime = elapsed % 6.0;
      const isWordActive = cycleTime < 3.4;

      // Bulb hover detection
      let isHoveringBulb = false;
      if (assembleT > 0.72 && exitGlobalT < 0.35 && mouseX >= 0 && mouseY >= 0 && bulbBounds.radius > 0) {
        const adjX = mouseX - currentPxOffset;
        const adjY = mouseY - currentPyOffset;
        const distBulb = Math.hypot(adjX - bulbBounds.centerX, adjY - bulbBounds.centerY);
        if (
          distBulb <= bulbBounds.radius ||
          (adjX >= bulbBounds.minX - 16 &&
            adjX <= bulbBounds.maxX + 16 &&
            adjY >= bulbBounds.minY - 24 &&
            adjY <= bulbBounds.maxY + 15)
        ) {
          isHoveringBulb = true;
        }
      }

      const autoBulbIgnition =
        assembleT > 0.78 && assembleT < 0.99 && exitGlobalT < 0.15
          ? Math.sin(((assembleT - 0.78) / 0.21) * Math.PI) * 0.65
          : 0;
      const targetBulbGlow = Math.max(isHoveringBulb ? 1.0 : 0.0, autoBulbIgnition);
      bulbGlowProgress += (targetBulbGlow - bulbGlowProgress) * 0.12;

      const hoverColor = COLOR_PALETTE[(colorModeRef.current + 1) % COLOR_PALETTE.length];
      const mouseRadius = 105;
      const waveWidth = 90;

      const cloudCx = targetWidth * 0.5;
      const cloudCy = targetHeight * 0.41;

      // 3D camera yaw/pitch from mouse movement for rich spatial depth
      const camYaw = mp.x * 0.34;
      const camPitch = -mp.y * 0.22;
      const cosYaw = Math.cos(camYaw);
      const sinYaw = Math.sin(camYaw);
      const cosPitch = Math.cos(camPitch);
      const sinPitch = Math.sin(camPitch);

      // Exact rendered cell size for the locked Thinker (atlas draws glyph at 78% of quad -> 1 / 0.78 = 1.28 matches exact 6.5px text em-box cleanly!)
      const thinkerQuadSize = activeCellSize * 1.16;

      const numPts = particles.length;
      let instCount = 0;

      for (let i = 0; i < numPts && instCount < MAX_INSTANCES; i++) {
        const pt = particles[i];

        // Staggered smooth convergence from floating 3D glyphs -> exact Thinker
        const span = Math.max(0.24, 1 - pt.convergeDelay);
        const localRaw = (assembleT - pt.convergeDelay) / span;
        const localClamped = localRaw <= 0 ? 0 : localRaw >= 1 ? 1 : localRaw;
        const invL = 1 - localClamped;
        const formT = 1 - invL * invL * invL; // Smooth cubic ease-out
        const floatWeight = 1 - formT;

        let floatX = pt.origX;
        let floatY = pt.origY;
        let floatDepthScale = 1;
        let floatDepthNorm = 0.5;
        let floatAlphaMul = 1;
        let glyphAngle = 0;

        if (floatWeight > 0.002) {
          // Each particle wanders slowly along its OWN independent organic 3D path (NO synchronized circular spin!)
          const wx =
            pt.anchorX +
            Math.sin(elapsed * pt.freqX + pt.phaseX) * pt.wanderAmpX +
            Math.cos(elapsed * pt.freqY * 0.62 + pt.phaseZ) * (pt.wanderAmpX * 0.38);
          const wy =
            pt.anchorY +
            Math.cos(elapsed * pt.freqY + pt.phaseY) * pt.wanderAmpY +
            Math.sin(elapsed * pt.freqX * 0.58 + pt.phaseX) * (pt.wanderAmpY * 0.36);
          const wz = pt.anchorZ * 260 + Math.sin(elapsed * pt.freqZ + pt.phaseZ) * pt.wanderAmpZ;

          // True 3D mouse depth parallax rotation & lateral shift
          const rx1 = wx * cosYaw - wz * sinYaw;
          const rz1 = wx * sinYaw + wz * cosYaw;
          const ry2 = wy * cosPitch - rz1 * sinPitch;
          const rz2 = wy * sinPitch + rz1 * cosPitch;

          const camZ = 680;
          const depthZ = Math.max(190, camZ - rz2);
          const persp = camZ / depthZ;

          floatX = cloudCx + rx1 * persp - mp.x * 58 * persp;
          floatY = cloudCy + ry2 * persp - mp.y * 38 * persp;
          floatDepthScale = Math.min(1.68, Math.max(0.46, persp));
          floatDepthNorm = clamp01((persp - 0.55) / 0.95);
          glyphAngle =
            (pt.heroRotBase + Math.sin(elapsed * pt.heroRotFreq + pt.phaseY) * pt.heroRotAmp) * floatWeight;

          // Distinct, airy, high-volume sculpted glyphs in Act 1, seamlessly bringing in all Thinker points on scroll
          const baseFloatVis = pt.isHeroFloat ? 0.52 + floatDepthNorm * 0.44 : 0.0;
          floatAlphaMul = baseFloatVis * floatWeight + Math.min(1, formT * 1.4);
        }

        let targetX = pt.origX + currentPxOffset;
        let targetY = pt.origY + currentPyOffset;

        let alpha = pt.baseAlpha;
        let r = pt.colorR;
        let g = pt.colorG;
        let b = pt.colorB;
        let glyphIdx = pt.baseGlyph;

        // Exact original AsciiCanvas Thinker interactive behaviors
        if (formT > 0.35) {
          for (let s = 0; s < matrixStreams.length; s++) {
            const stream = matrixStreams[s];
            if (stream.col === pt.col) {
              const distY = pt.row - stream.y;
              if (distY >= 0 && distY <= stream.length) {
                if (distY < 1.4) {
                  alpha = 1.0;
                  glyphIdx = MATRIX_ATLAS_INDICES[Math.floor(Math.random() * MATRIX_ATLAS_INDICES.length)];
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

          if (pt.glitchTimer > 0) {
            pt.glitchTimer--;
            if (pt.glitchTimer === 0) pt.currentGlyph = pt.baseGlyph;
          } else if (Math.random() < 0.0015) {
            pt.currentGlyph = MATRIX_ATLAS_INDICES[Math.floor(Math.random() * MATRIX_ATLAS_INDICES.length)];
            pt.glitchTimer = 10 + Math.floor(Math.random() * 20);
          }
          if (pt.glitchTimer > 0) glyphIdx = pt.currentGlyph;

          // Embedded D-CREATIVO pedestal ASCII letters (exact original behavior)
          if (pt.isWordSlot && pt.wordIndex >= 0) {
            if (isWordActive) {
              if (cycleTime < 0.35 || cycleTime > 3.0) {
                glyphIdx =
                  Math.random() > 0.4
                    ? EMBED_ATLAS_INDICES[pt.wordIndex]
                    : MATRIX_ATLAS_INDICES[Math.floor(Math.random() * MATRIX_ATLAS_INDICES.length)];
              } else {
                glyphIdx = EMBED_ATLAS_INDICES[pt.wordIndex];
              }
              alpha = 1.0;
              r = 255;
              g = 255;
              b = 255;
            } else {
              alpha = 0.35;
            }
          }

          // Click color shockwaves
          for (let w = 0; w < activeWaves.length; w++) {
            const wave = activeWaves[w];
            const wdx = pt.origX - wave.x;
            const wdy = pt.origY - wave.y;
            const dist = Math.hypot(wdx, wdy);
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
              const disp = crestForce * 6.5;
              targetX += (wdx / (dist || 1)) * disp;
              targetY += (wdy / (dist || 1)) * disp;

              const blend = (normDelta + 1) * 0.5;
              r = Math.round(pt.colorR * blend + wave.toColor.r * (1 - blend));
              g = Math.round(pt.colorG * blend + wave.toColor.g * (1 - blend));
              b = Math.round(pt.colorB * blend + wave.toColor.b * (1 - blend));
              alpha = Math.min(1, alpha + crestForce * 0.45);
            }
          }

          // Hover brush with opposite palette color
          if (formT > 0.78 && mouseX >= 0 && mouseY >= 0) {
            const dx = mouseX - targetX;
            const dy = mouseY - targetY;
            const dist = Math.hypot(dx, dy);
            if (dist < mouseRadius) {
              const hf = 1 - dist / mouseRadius;
              alpha = Math.min(1, alpha + hf * 0.45);
              targetX += (dx / (dist || 1)) * -4.0 * hf;
              targetY += (dy / (dist || 1)) * -4.0 * hf;
              const cb = Math.min(1, hf * 1.35);
              r = Math.round(r * (1 - cb) + hoverColor.r * cb);
              g = Math.round(g * (1 - cb) + hoverColor.g * cb);
              b = Math.round(b * (1 - cb) + hoverColor.b * cb);
            }
          }

          // Exact original warm incandescent Edison bulb glow
          if (pt.isBulb && bulbGlowProgress > 0.002) {
            const p = bulbGlowProgress * formT;
            const br = pt.brightness;
            let yR: number;
            let yG: number;
            let yB: number;

            if (br > 0.60) {
              const t = (br - 0.60) / 0.40;
              yR = 255;
              yG = Math.round(235 + t * 20);
              yB = Math.round(75 + t * 95);
            } else if (br > 0.25) {
              const t = (br - 0.25) / 0.35;
              yR = 255;
              yG = Math.round(180 + t * 55);
              yB = Math.round(15 + t * 60);
            } else {
              const t = Math.max(0, br / 0.25);
              yR = Math.round(240 + t * 15);
              yG = Math.round(140 + t * 40);
              yB = Math.round(5 + t * 10);
            }

            r = Math.round(r * (1 - p) + yR * p);
            g = Math.round(g * (1 - p) + yG * p);
            b = Math.round(b * (1 - p) + yB * p);

            if (br > 0.45) {
              const shimmer = Math.sin(now * 0.008 + pt.row * 0.35 + pt.col * 0.2) * 0.05;
              alpha = Math.min(1, alpha + p * 0.28 + shimmer);
            } else {
              alpha = Math.min(1, alpha + p * 0.16);
            }
          }
        }

        // Smooth morph from large sculpted 3D floating glyph -> exact crisp Thinker ASCII
        let px = floatX * floatWeight + targetX * formT;
        let py = floatY * floatWeight + targetY * formT;

        if (floatWeight > 0.5) {
          glyphIdx = pt.heroGlyph;
          // Rich ivory & white metallic depth tint in Act 1
          if (pt.anchorZ > 0.2) {
            r = 255;
            g = 252;
            b = 246;
          } else {
            r = 230;
            g = 212;
            b = 190;
          }
        } else if (floatWeight > 0.14) {
          const decIdx = Math.abs(Math.floor(now * 0.016 + pt.col * 7 + pt.row * 13)) % MATRIX_ATLAS_INDICES.length;
          glyphIdx = MATRIX_ATLAS_INDICES[decIdx];
        }

        let size = pt.heroSize * floatDepthScale * floatWeight + thinkerQuadSize * formT;
        let finalAlpha = floatWeight > 0.002 ? alpha * floatAlphaMul : alpha;
        let volumeWeight = floatWeight;

        // Long, slow, staggered organic dissolve when scrolling down out of Hero (0.64 -> 1.00)
        if (exitGlobalT > 0.001) {
          const exSpan = Math.max(0.28, 1 - pt.exitDelay);
          const exLocal = clamp01((exitGlobalT - pt.exitDelay) / exSpan);
          const exEase = exLocal * exLocal * (3 - 2 * exLocal);
          px += pt.exitDirX * exEase;
          py += pt.exitDirY * exEase;
          size *= 1 + exEase * 1.15;
          glyphAngle += exEase * pt.heroRotBase * 1.4;
          volumeWeight = Math.max(volumeWeight, exEase * 0.8);
          finalAlpha *= Math.max(0, 1 - exEase * 1.05);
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

      // 3. Lightbulb sparks with Thinker silhouette collision
      if (activeSparks.length > 0) {
        for (let s = activeSparks.length - 1; s >= 0; s--) {
          const sp = activeSparks[s];
          if (!sp.onFloor) {
            sp.vy += 0.38;
            sp.vx *= 0.985;
            sp.x += sp.vx;
            sp.y += sp.vy;

            if (bodyGrid && gridMeta.cols > 0) {
              const col = Math.floor((sp.x - gridMeta.destX) / gridMeta.cell);
              const row = Math.floor((sp.y - gridMeta.destY) / gridMeta.cell);
              if (col >= 1 && col < gridMeta.cols - 1 && row >= 0 && row < gridMeta.rows) {
                if (bodyGrid[row * gridMeta.cols + col] === 1 && sp.vy > 0) {
                  const leftSolid = bodyGrid[row * gridMeta.cols + (col - 1)] === 1 ? 1 : 0;
                  const rightSolid = bodyGrid[row * gridMeta.cols + (col + 1)] === 1 ? 1 : 0;
                  const slideDir =
                    leftSolid > rightSolid ? 1 : rightSolid > leftSolid ? -1 : sp.vx >= 0 ? 1 : -1;
                  sp.y -= gridMeta.cell * 0.45;
                  sp.vy = -Math.abs(sp.vy) * 0.14;
                  sp.vx = sp.vx * 0.45 + slideDir * (0.45 + Math.random() * 0.4);
                  sp.heat = Math.max(0.45, sp.heat - 0.04);
                }
              }
            }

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
            sp.x += sp.vx;
            sp.vx *= 0.82;
            sp.heat -= 0.016;
          }

          if (sp.heat <= 0) {
            activeSparks.splice(s, 1);
            continue;
          }

          if (instCount < MAX_INSTANCES) {
            let sr = 255;
            let sg = 238;
            let sb = 100;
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

            const o = instCount * STRIDE_FLOATS;
            instData[o] = sp.x + currentPxOffset;
            instData[o + 1] = sp.y + currentPyOffset;
            instData[o + 2] = thinkerQuadSize * 1.1;
            instData[o + 3] = 0;
            instData[o + 4] = sr / 255;
            instData[o + 5] = sg / 255;
            instData[o + 6] = sb / 255;
            instData[o + 7] = Math.min(1, sp.heat * 2.4) * (1 - exitGlobalT);
            instData[o + 8] = sp.glyphIdx;
            instData[o + 9] = 0;
            instData[o + 10] = 1;
            instCount++;
          }
        }
      }

      // 4. Single WebGL2 GPU draw call!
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
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      if (gl) {
        if (quadBuf) gl.deleteBuffer(quadBuf);
        if (instBuf) gl.deleteBuffer(instBuf);
        if (atlasTex) gl.deleteTexture(atlasTex);
        if (vao) gl.deleteVertexArray(vao);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [imageSrc, cellSize, isLoading, togglePalette, scrollProgressRef, mouseParallaxRef]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full select-none transition-opacity duration-700 ease-out ${
        isLoading ? "opacity-0" : "opacity-100"
      } ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
