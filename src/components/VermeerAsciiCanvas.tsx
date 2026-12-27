"use client";

import React, { useEffect, useRef } from "react";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface VermeerAsciiCanvasProps {
  className?: string;
}

// Exact D-CREATIVO Thinker glyph set (ordered from subtle shadow to bold sculptural highlight)
const THINKER_RAMP = [
  " ",
  "·",
  "•",
  "+",
  "×",
  "÷",
  "▪",
  "◇",
  "⚹",
  "✱",
  "✧",
  "✦",
  "❖",
  "◆",
  "✱",
  "❖",
];

const ATLAS_COLS = 4;
const ATLAS_ROWS = 4;
const ATLAS_CELL = 64;

const VERT_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aQuad;
layout(location = 1) in vec3 aPos;       // 3D model position (nx, ny, nz)
layout(location = 2) in vec4 aMeta;      // x: glyphIdx (1..15), y: tone (0..1), z: highlight (0..1), w: seed (0..1)

uniform float uTime;
uniform vec2 uRes;
uniform float uYaw;
uniform float uPitch;
uniform float uGlyphScale;
uniform vec2 uHoverNdc;
uniform float uHoverActive;
uniform vec2 uWaveOrigin;
uniform float uWaveRadius;
uniform float uWaveActive;
uniform float uRecoil;
uniform float uPaletteDir; // 0.0 = ivory base / white highlight, 1.0 = white base / ivory highlight

out vec2 vUv;
out float vTone;
out float vHighlight;
out float vDepthFade;
out float vWaveMix;
out float vWaveCrest;

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec3 p = aPos;

  // Gentle organic breathing micro-motion
  p.y += sin(uTime * 1.1 + aMeta.w * 6.2831) * 0.005;

  // Expanding 3D depth wave on click/tap
  float distFromWave = length(p.xy - uWaveOrigin);
  float waveBand = uWaveActive * exp(-pow((distFromWave - uWaveRadius) * 6.2, 2.0));
  p.z += waveBand * 0.08 + uRecoil * (0.04 * aMeta.y);

  // Smooth 3D head rotation around Y (yaw) and X (pitch)
  vec3 r = p;
  r.yz = rot2(uPitch) * r.yz;
  r.xz = rot2(uYaw) * r.xz;

  // Monumental sculptural perspective projection
  float camZ = 2.65;
  float denom = max(0.75, camZ - r.z);
  float fov = 2.46;
  float proj = fov / denom;

  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 ndc;
  ndc.x = (r.x * proj) / max(0.58, aspect);
  ndc.y = (r.y * proj);

  // Subtle hover magnetic push near cursor
  float hDist = length(ndc - uHoverNdc);
  float hPull = uHoverActive * exp(-hDist * hDist * 16.0);
  ndc += normalize(ndc - uHoverNdc + vec2(0.0001)) * (hPull * 0.011);

  // Perspective-scaled glyph quad size
  float pxSize = uGlyphScale * (0.86 + 0.28 * clamp((r.z + 0.35) * 1.15, 0.0, 1.0)) * (1.0 + waveBand * 0.24 + hPull * 0.14);
  vec2 quadNdc = (aQuad * pxSize) / (uRes * 0.5);

  gl_Position = vec4(ndc + quadNdc, clamp(0.5 - r.z * 0.35, 0.01, 0.99), 1.0);

  // Subtle falling Thinker matrix shimmer (preserves facial sharpness at all times)
  float colWave = fract(aPos.x * 5.2 + aMeta.w * 2.7);
  float streamY = mod(uTime * 0.5 + colWave * 4.0, 2.6) - 1.3;
  float streamHit = smoothstep(0.11, 0.0, abs(aPos.y - (-streamY)));
  float shimmerStep = floor(fract(sin(floor(uTime * 6.5) * 12.9898 + aMeta.w * 78.233) * 43758.5453) * 3.0) - 1.0;

  float gIdx = aMeta.x;
  if (streamHit > 0.4 || waveBand > 0.28 || hPull > 0.38) {
    gIdx = clamp(gIdx + shimmerStep, 1.0, 15.0);
  }

  float cellIdx = floor(clamp(gIdx, 1.0, 15.0));
  float atlasCol = mod(cellIdx, ${ATLAS_COLS}.0);
  float atlasRow = floor(cellIdx / ${ATLAS_COLS}.0);

  vec2 localUv = vec2(aQuad.x + 0.5, 0.5 - aQuad.y);
  vUv = (vec2(atlasCol, atlasRow) + localUv) / vec2(${ATLAS_COLS}.0, ${ATLAS_ROWS}.0);

  vTone = aMeta.y;
  vHighlight = clamp(aMeta.z + hPull * 0.32 + streamHit * 0.2, 0.0, 1.0);
  vDepthFade = clamp(0.56 + (r.z + 0.35) * 0.85, 0.44, 1.14);

  float passed = uWaveActive > 0.01 ? smoothstep(uWaveRadius + 0.06, uWaveRadius - 0.06, distFromWave) : 1.0;
  vWaveMix = mix(1.0 - uPaletteDir, uPaletteDir, passed);
  vWaveCrest = waveBand;
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

uniform sampler2D uAtlas;

in vec2 vUv;
in float vTone;
in float vHighlight;
in float vDepthFade;
in float vWaveMix;
in float vWaveCrest;

out vec4 outColor;

void main() {
  float ink = texture(uAtlas, vUv).a;
  if (ink < 0.20) discard;

  // Exact D-CREATIVO Thinker Palette: Warm Ivory (#E6D4BE) & Pure White (#FFFFFF)
  vec3 ivory = vec3(0.902, 0.831, 0.745);
  vec3 white = vec3(1.0, 1.0, 1.0);
  vec3 warmShade = vec3(0.66, 0.59, 0.51);

  vec3 baseCol = mix(ivory, white, vWaveMix);
  vec3 accentCol = mix(white, ivory, vWaveMix);

  vec3 col = mix(warmShade, baseCol, smoothstep(0.06, 0.58, vTone));
  col = mix(col, accentCol, smoothstep(0.52, 0.94, vHighlight));
  col = mix(col, white, vWaveCrest * 0.72);
  col *= clamp(vDepthFade, 0.48, 1.12);

  // Rich sculptural alpha so shadows stay legible while bright cheeks/pearl shine vividly
  float alpha = smoothstep(0.18, 0.55, ink) * clamp(0.24 + vTone * 0.82 + vWaveCrest * 0.28, 0.0, 1.0);
  outColor = vec4(col, alpha);
}
`;

function createThinkerAtlasCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = ATLAS_COLS * ATLAS_CELL;
  c.height = ATLAS_ROWS * ATLAS_CELL;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const monoFamily =
    typeof document !== "undefined"
      ? getComputedStyle(document.documentElement).getPropertyValue("--font-dm-mono").trim() || "monospace"
      : "monospace";
  ctx.font = `500 ${Math.round(ATLAS_CELL * 0.78)}px ${monoFamily}, monospace`;

  for (let i = 0; i < THINKER_RAMP.length; i++) {
    const ch = THINKER_RAMP[i];
    if (!ch || ch === " ") continue;
    const col = i % ATLAS_COLS;
    const row = Math.floor(i / ATLAS_COLS);
    const cx = col * ATLAS_CELL + ATLAS_CELL * 0.5;
    const cy = row * ATLAS_CELL + ATLAS_CELL * 0.52;
    ctx.fillText(ch, cx, cy);
  }
  return c;
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    console.error("VermeerAscii shader error:", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export default function VermeerAsciiCanvas({ className = "" }: VermeerAsciiCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { colorMode, togglePalette } = useColorPalette();
  const colorModeRef = useRef(colorMode);
  const toggleRef = useRef(togglePalette);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    toggleRef.current = togglePalette;
  }, [togglePalette]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
      premultipliedAlpha: false,
    });
    if (!gl) return;

    let cancelled = false;
    let rafId = 0;
    let isVisible = true;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "160px" }
    );
    observer.observe(container);

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("VermeerAscii link error:", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return;
    }

    // Upload crisp 4x4 Thinker glyph atlas
    const atlasCanvas = createThinkerAtlasCanvas();
    const atlasTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, atlasTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const quadData = new Float32Array([
      -0.5, -0.5, 0.5, -0.5, 0.5, 0.5,
      -0.5, -0.5, 0.5, 0.5, -0.5, 0.5,
    ]);
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const posBuf = gl.createBuffer();
    const metaBuf = gl.createBuffer();

    const uTime = gl.getUniformLocation(prog, "uTime");
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uYaw = gl.getUniformLocation(prog, "uYaw");
    const uPitch = gl.getUniformLocation(prog, "uPitch");
    const uGlyphScale = gl.getUniformLocation(prog, "uGlyphScale");
    const uHoverNdc = gl.getUniformLocation(prog, "uHoverNdc");
    const uHoverActive = gl.getUniformLocation(prog, "uHoverActive");
    const uWaveOrigin = gl.getUniformLocation(prog, "uWaveOrigin");
    const uWaveRadius = gl.getUniformLocation(prog, "uWaveRadius");
    const uWaveActive = gl.getUniformLocation(prog, "uWaveActive");
    const uRecoil = gl.getUniformLocation(prog, "uRecoil");
    const uPaletteDir = gl.getUniformLocation(prog, "uPaletteDir");
    const uAtlas = gl.getUniformLocation(prog, "uAtlas");

    let instanceCount = 0;
    let gridRows = 140;

    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    let targetYaw = 0;
    let targetPitch = 0;
    let currentYaw = -0.14;
    let currentPitch = 0.03;
    let hoverNdcX = 0;
    let hoverNdcY = 0;
    let hoverActive = 0;
    let targetHoverActive = 0;
    let recoil = 0;

    let appliedPalette = colorModeRef.current;
    let waveOriginX = 0;
    let waveOriginY = 0;
    let waveRadius = 0;
    let waveActive = 0;

    let activeTouchId: number | null = null;
    let touchLastX = 0;
    let touchLastY = 0;
    let touchDragDist = 0;

    const triggerWave = (originX: number, originY: number) => {
      waveOriginX = originX;
      waveOriginY = originY;
      waveRadius = 0;
      waveActive = 1;
      recoil = 1;
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      // Cap DPR at 1.75 for crispness while keeping GPU bandwidth super low
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    // Global desktop pointer tracking so Vermeer turns subtly toward the cursor across the whole page
    const onWindowPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const nx = (e.clientX / vw) * 2 - 1;
      const ny = (e.clientY / vh) * 2 - 1;
      targetYaw = nx * 0.4;
      targetPitch = -ny * 0.22;

      const rect = container.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;
      if (inside) {
        hoverNdcX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        hoverNdcY = 1 - ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2;
        targetHoverActive = 1;
      } else {
        targetHoverActive = 0;
      }
    };

    const onWindowPointerLeave = () => {
      targetYaw = 0;
      targetPitch = 0;
      targetHoverActive = 0;
    };

    const onCanvasPointerDown = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const my = 1 - ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2;

      if (e.pointerType === "touch") {
        activeTouchId = e.pointerId;
        touchLastX = e.clientX;
        touchLastY = e.clientY;
        touchDragDist = 0;
        hoverNdcX = mx;
        hoverNdcY = my;
        targetHoverActive = 1;
      } else {
        toggleRef.current();
        appliedPalette = colorModeRef.current === 0 ? 1 : 0;
        triggerWave(mx * 0.65, my * 0.9);
      }
    };

    const onCanvasPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || activeTouchId !== e.pointerId) return;
      const dx = e.clientX - touchLastX;
      const dy = e.clientY - touchLastY;
      touchLastX = e.clientX;
      touchLastY = e.clientY;
      touchDragDist += Math.hypot(dx, dy);

      targetYaw = Math.max(-0.52, Math.min(0.52, targetYaw + dx * 0.008));
      targetPitch = Math.max(-0.28, Math.min(0.28, targetPitch - dy * 0.006));
    };

    const onCanvasPointerUp = (e: PointerEvent) => {
      if (e.pointerType !== "touch" || activeTouchId !== e.pointerId) return;
      activeTouchId = null;
      targetHoverActive = 0;

      if (touchDragDist < 14) {
        const rect = container.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const my = 1 - ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2;
        toggleRef.current();
        appliedPalette = colorModeRef.current === 0 ? 1 : 0;
        triggerWave(mx * 0.65, my * 0.9);
        targetYaw = mx * 0.36;
        targetPitch = my * 0.18;
      }
    };

    window.addEventListener("pointermove", onWindowPointerMove, { passive: true });
    document.addEventListener("mouseleave", onWindowPointerLeave);
    canvas.addEventListener("pointerdown", onCanvasPointerDown);
    canvas.addEventListener("pointermove", onCanvasPointerMove, { passive: true });
    canvas.addEventListener("pointerup", onCanvasPointerUp);
    canvas.addEventListener("pointercancel", onCanvasPointerUp);

    // Load Tim Berners-Lee (creator of the WWW & HTML) + sculpted 3D depth map
    Promise.all([loadImage("/tim-berners-lee.png"), loadImage("/tim-berners-lee-depth.png")])
      .then(([colorImg, depthImg]) => {
        if (cancelled) return;

        const imgAspect = colorImg.naturalWidth / Math.max(1, colorImg.naturalHeight);
        // Tight sculptural Thinker density (similar to AsciiCanvas cellSize ~6.5px)
        const cols = window.innerWidth < 640 ? 64 : window.innerWidth < 1024 ? 78 : 94;
        const rows = Math.round(cols / imgAspect);
        gridRows = rows;

        const cCanvas = document.createElement("canvas");
        cCanvas.width = cols;
        cCanvas.height = rows;
        const cCtx = cCanvas.getContext("2d", { willReadFrequently: true });

        const dCanvas = document.createElement("canvas");
        dCanvas.width = cols;
        dCanvas.height = rows;
        const dCtx = dCanvas.getContext("2d", { willReadFrequently: true });

        if (!cCtx || !dCtx) return;

        cCtx.drawImage(colorImg, 0, 0, cols, rows);
        dCtx.drawImage(depthImg, 0, 0, cols, rows);

        const cData = cCtx.getImageData(0, 0, cols, rows).data;
        const dData = dCtx.getImageData(0, 0, cols, rows).data;

        const positions: number[] = [];
        const metas: number[] = [];

        const scaleY = 0.94;
        const scaleX = scaleY * imgAspect;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const i4 = (r * cols + c) * 4;
            const alpha = cData[i4 + 3];
            if (alpha < 45) continue;

            const R = cData[i4] / 255;
            const G = cData[i4 + 1] / 255;
            const B = cData[i4 + 2] / 255;
            const rawLum = 0.299 * R + 0.587 * G + 0.114 * B;
            const depth = dData[i4] / 255;

            const nyNorm = (r + 0.5) / rows;
            const nxNorm = (c + 0.5) / cols;

            // Preserve crisp facial landmarks (eyes/pupils, nostrils, smile crease, collar shadow)
            // so Tim Berners-Lee's likeness reads instantaneously at a glance!
            const inEyeRegion = nyNorm > 0.35 && nyNorm < 0.45 && nxNorm > 0.24 && nxNorm < 0.72;
            const inNoseBase = nyNorm > 0.48 && nyNorm < 0.55 && nxNorm > 0.40 && nxNorm < 0.58;
            const inSmileLine = nyNorm > 0.55 && nyNorm < 0.62 && nxNorm > 0.33 && nxNorm < 0.66;
            const inNeckShadow = nyNorm > 0.66 && nyNorm < 0.85 && nxNorm > 0.34 && nxNorm < 0.66;

            if (inEyeRegion && rawLum < 0.24) continue;
            if (inNoseBase && rawLum < 0.27) continue;
            if (inSmileLine && rawLum < 0.27) continue;
            if (inNeckShadow && rawLum < 0.22) continue;
            if (rawLum < 0.12) continue;

            // Soft organic shoulder dissolve at the very bottom edge (no hard horizontal cut!)
            const bottomFade =
              nyNorm > 0.86 ? Math.max(0, 1 - (nyNorm - 0.86) / 0.14) : 1;
            const seed = ((Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1 + 1) % 1;
            if (bottomFade < 0.99 && seed > bottomFade * 1.05) continue;

            // Sculpted S-curve portrait contrast tailored for natural daylight portrait photography:
            // darkens creases & jacket texture cleanly while making forehead, cheeks, nose & collar glow!
            const contrasted = Math.max(0, Math.min(1, Math.pow(rawLum, 1.28) * 1.16 - 0.06));
            const tone = Math.max(
              0.08,
              Math.min(1, (contrasted * 0.86 + depth * 0.16) * (0.45 + 0.55 * bottomFade))
            );

            const nx = (nxNorm - 0.5) * 2.0 * scaleX;
            const ny = (0.5 - nyNorm) * 2.0 * scaleY;
            const nz = (depth - 0.34) * 0.54;

            // Map tone across the 15 visible Thinker glyphs (1..15)
            const glyphIdx = Math.min(15, Math.max(1, Math.round(tone * 14) + 1));

            // Specular highlights on forehead, nose bridge, eye catchlights & crisp shirt collar
            const isEyeCatchlight = inEyeRegion && rawLum > 0.64;
            const highlight = Math.min(
              1,
              (rawLum > 0.72 ? (rawLum - 0.72) * 2.8 : 0) + (isEyeCatchlight ? 0.9 : 0)
            );

            positions.push(nx, ny, nz);
            metas.push(glyphIdx, tone, highlight, seed);
          }
        }

        instanceCount = positions.length / 3;

        gl.bindVertexArray(vao);

        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
        gl.vertexAttribDivisor(1, 1);

        gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(metas), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
        gl.vertexAttribDivisor(2, 1);

        gl.bindVertexArray(null);
      })
      .catch((err) => {
        console.error("Failed to load Vermeer textures:", err);
      });

    let lastTime = performance.now();
    const startTime = lastTime;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isVisible || instanceCount === 0) return;

      const t = (now - startTime) * 0.001;

      if (colorModeRef.current !== appliedPalette) {
        appliedPalette = colorModeRef.current;
        triggerWave(0, 0.1);
      }

      const idleYaw = Math.sin(t * 0.62) * (isCoarsePointer ? 0.2 : 0.045);
      const idlePitch = Math.cos(t * 0.45) * (isCoarsePointer ? 0.09 : 0.025);

      if (isCoarsePointer && activeTouchId === null) {
        targetYaw += (0 - targetYaw) * Math.min(1, dt * 1.6);
        targetPitch += (0 - targetPitch) * Math.min(1, dt * 1.6);
      }

      const goalYaw = targetYaw + idleYaw;
      const goalPitch = targetPitch + idlePitch;
      const ease = 1 - Math.exp(-dt * 5.2);
      currentYaw += (goalYaw - currentYaw) * ease;
      currentPitch += (goalPitch - currentPitch) * ease;
      hoverActive += (targetHoverActive - hoverActive) * (1 - Math.exp(-dt * 7.5));
      recoil *= Math.exp(-dt * 5.5);

      if (waveActive > 0.001) {
        waveRadius += dt * 2.1;
        if (waveRadius > 2.4) {
          waveActive = 0;
          waveRadius = 0;
        }
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(prog);
      gl.bindVertexArray(vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlasTex);
      gl.uniform1i(uAtlas, 0);

      // Exact projected cell pitch -> tightly-packed high-detail Thinker mosaic
      const stepModel = (2.0 * 0.94) / Math.max(1, gridRows);
      const projZero = 2.46 / 2.65;
      const cellPx = stepModel * projZero * (canvas.height * 0.5);
      const glyphPx = Math.max(6.5, cellPx * 1.24);

      gl.uniform1f(uTime, t);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uYaw, currentYaw);
      gl.uniform1f(uPitch, currentPitch);
      gl.uniform1f(uGlyphScale, glyphPx);
      gl.uniform2f(uHoverNdc, hoverNdcX, hoverNdcY);
      gl.uniform1f(uHoverActive, hoverActive);
      gl.uniform2f(uWaveOrigin, waveOriginX, waveOriginY);
      gl.uniform1f(uWaveRadius, waveRadius);
      gl.uniform1f(uWaveActive, waveActive);
      gl.uniform1f(uRecoil, recoil);
      gl.uniform1f(uPaletteDir, appliedPalette === 1 ? 1.0 : 0.0);

      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instanceCount);
      gl.bindVertexArray(null);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onWindowPointerMove);
      document.removeEventListener("mouseleave", onWindowPointerLeave);
      canvas.removeEventListener("pointerdown", onCanvasPointerDown);
      canvas.removeEventListener("pointermove", onCanvasPointerMove);
      canvas.removeEventListener("pointerup", onCanvasPointerUp);
      canvas.removeEventListener("pointercancel", onCanvasPointerUp);
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(metaBuf);
      gl.deleteTexture(atlasTex);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full select-none ${className}`}
      aria-label="Escultura ASCII 3D interactiva de Tim Berners-Lee"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-pointer touch-pan-y"
      />
    </div>
  );
}
