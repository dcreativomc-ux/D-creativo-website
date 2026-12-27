"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useColorPalette } from "@/context/ColorPaletteContext";

export type SocialChannelId = "instagram" | "tiktok" | "facebook" | "whatsapp" | "dcreativo";

interface SocialChannel {
  id: SocialChannelId;
  name: string;
  url: string;
  external?: boolean;
}

const SOCIAL_CHANNELS: SocialChannel[] = [
  {
    id: "instagram",
    name: "Instagram",
    url: "https://www.instagram.com/dcreativo.mx/",
    external: true,
  },
  {
    id: "tiktok",
    name: "TikTok",
    url: "https://www.tiktok.com/@dcreativo.mx",
    external: true,
  },
  {
    id: "facebook",
    name: "Facebook",
    url: "https://www.facebook.com/dcreativo.gerencia",
    external: true,
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    url: "https://wa.me/529581305305?text=Hola%20D-CREATIVO%2C%20quiero%20platicar%20sobre%20un%20proyecto.",
    external: true,
  },
  {
    id: "dcreativo",
    name: "D-CREATIVO",
    url: "/",
    external: false,
  },
];

const PARTICLE_COUNT = 14000;
const CYL_RADIUS = 1.12;
const CYL_Y_MIN = -0.94;
const CYL_Y_MAX = 0.96;
const MAX_IMPACTS = 24;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface IconCloud {
  positions: Float32Array;
  normals: Float32Array;
}

function drawSocialSilhouette(
  ctx: CanvasRenderingContext2D,
  id: SocialChannelId,
  size: number,
  logoImage?: HTMLImageElement | null
) {
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ffffff";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const s = size / 240;

  if (id === "instagram") {
    ctx.save();
    ctx.scale(s, s);
    const x = 34;
    const y = 34;
    const w = 172;
    const h = 172;
    const r = 46;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.stroke();

    ctx.lineWidth = 21;
    ctx.beginPath();
    ctx.arc(120, 120, 42, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(169, 71, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (id === "tiktok") {
    ctx.save();
    ctx.scale(s, s);
    ctx.translate(16, 12);
    ctx.scale(8.8, 8.8);
    const p = new Path2D(
      "M14.6 3c.4 2.2 1.7 3.6 3.9 3.8v3c-1.4 0-2.7-.4-3.9-1.2v6.5a5.3 5.3 0 1 1-4.5-5.2v3.1a2.3 2.3 0 1 0 1.5 2.2V3h3Z"
    );
    ctx.fill(p);
    ctx.lineWidth = 0.65;
    ctx.stroke(p);
    ctx.restore();
    return;
  }

  if (id === "facebook") {
    ctx.save();
    ctx.scale(s, s);
    ctx.translate(12, 10);
    ctx.scale(9.1, 9.1);
    const fPath = new Path2D(
      "M13.7 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.4V10H7.5v3h2.8v8h3.4Z"
    );
    ctx.fill(fPath);
    ctx.lineWidth = 0.9;
    ctx.stroke(fPath);
    ctx.restore();
    return;
  }

  if (id === "whatsapp") {
    ctx.save();
    ctx.scale(s, s);
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(124, 114, 78, 0.72 * Math.PI, 0.56 * Math.PI, false);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(64, 165);
    ctx.lineTo(38, 204);
    ctx.lineTo(84, 187);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.stroke();

    ctx.translate(22, 16);
    ctx.scale(8.2, 8.2);
    const phone = new Path2D(
      "M8.4 6.6c-.4-.8-.8-.8-1.2-.8h-1c-.4 0-1 .2-1.5.8-.5.6-1.9 1.8-1.9 4.4s1.9 5.1 2.2 5.4c.3.4 3.7 5.9 9.2 8 4.5 1.8 5.5 1.4 6.5 1.3 1-.1 3.2-1.3 3.6-2.5.4-1.2.4-2.3.3-2.5-.1-.2-.5-.4-1.1-.7-.6-.3-3.2-1.6-3.7-1.7-.5-.2-.8-.3-1.2.3-.4.6-1.4 1.7-1.7 2.1-.3.4-.6.4-1.2.1-.6-.3-2.4-.9-4.5-2.8-1.7-1.5-2.8-3.3-3.1-3.9-.3-.6 0-.9.3-1.2.3-.3.6-.7.9-1 .3-.3.4-.6.6-1 .2-.4.1-.7 0-1-.2-.3-1.1-2.8-1.6-3.8Z"
    );
    ctx.save();
    ctx.translate(3.9, 1.65);
    ctx.scale(0.68, 0.68);
    ctx.fill(phone);
    ctx.lineWidth = 0.7;
    ctx.stroke(phone);
    ctx.restore();
    ctx.restore();
    return;
  }

  if (id === "dcreativo") {
    if (logoImage && logoImage.naturalWidth > 0) {
      // Exact cropped D-CREATIVO isotipo bounds inside public/logoo.png (x: 0..581, y: 0..581)
      const pad = Math.round(size * 0.08);
      const drawSize = size - pad * 2;
      ctx.drawImage(logoImage, 0, 0, 582, 581, pad, pad, drawSize, drawSize);
    } else {
      // Instant geometric fallback silhouette until /logoo.png finishes decoding
      ctx.save();
      ctx.scale(s, s);
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(52, 34);
      ctx.lineTo(118, 34);
      ctx.arc(118, 120, 86, -Math.PI / 2, Math.PI / 2, false);
      ctx.lineTo(52, 206);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }
}

function buildIconCloud(
  id: SocialChannelId,
  seedBase: number,
  logoImage?: HTMLImageElement | null
): IconCloud {
  const size = 240;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const normals = new Float32Array(PARTICLE_COUNT * 3);

  if (!ctx) return { positions, normals };

  drawSocialSilhouette(ctx, id, size, logoImage);
  const imgData = ctx.getImageData(0, 0, size, size).data;

  const dist = new Float32Array(size * size);
  const INF = 9999;
  for (let i = 0; i < size * size; i++) {
    dist[i] = imgData[i * 4 + 3] > 110 ? INF : 0;
  }

  for (let y = 1; y < size - 1; y++) {
    const row = y * size;
    for (let x = 1; x < size - 1; x++) {
      const idx = row + x;
      if (dist[idx] === 0) continue;
      let d = dist[idx];
      const d1 = dist[idx - 1] + 1;
      const d2 = dist[idx - size] + 1;
      const d3 = dist[idx - size - 1] + 1.414;
      const d4 = dist[idx - size + 1] + 1.414;
      if (d1 < d) d = d1;
      if (d2 < d) d = d2;
      if (d3 < d) d = d3;
      if (d4 < d) d = d4;
      dist[idx] = d;
    }
  }
  for (let y = size - 2; y >= 1; y--) {
    const row = y * size;
    for (let x = size - 2; x >= 1; x--) {
      const idx = row + x;
      if (dist[idx] === 0) continue;
      let d = dist[idx];
      const d1 = dist[idx + 1] + 1;
      const d2 = dist[idx + size] + 1;
      const d3 = dist[idx + size + 1] + 1.414;
      const d4 = dist[idx + size - 1] + 1.414;
      if (d1 < d) d = d1;
      if (d2 < d) d = d2;
      if (d3 < d) d = d3;
      if (d4 < d) d = d4;
      dist[idx] = d;
    }
  }

  const interiorIdx: number[] = [];
  const edgeIdx: number[] = [];
  let minX = size;
  let maxX = 0;
  let minY = size;
  let maxY = 0;

  for (let y = 1; y < size - 1; y++) {
    const row = y * size;
    for (let x = 1; x < size - 1; x++) {
      const idx = row + x;
      const d = dist[idx];
      if (d > 0) {
        interiorIdx.push(idx);
        if (d <= 2.6) edgeIdx.push(idx);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (interiorIdx.length === 0) return { positions, normals };

  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const span = Math.max(maxX - minX, maxY - minY, 1);
  const worldScale = 1.46 / span;

  const rand = mulberry32(seedBase);
  const rawPts: { x: number; y: number; z: number; nx: number; ny: number; nz: number; angle: number }[] =
    new Array(PARTICLE_COUNT);

  const surfaceCount = Math.floor(PARTICLE_COUNT * 0.65);
  const wallCount = Math.floor(PARTICLE_COUNT * 0.25);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    let px = 0;
    let py = 0;
    let pz = 0;
    let nx = 0;
    let ny = 0;
    let nz = 1;

    if (i < surfaceCount) {
      const idx = interiorIdx[Math.floor(rand() * interiorIdx.length)];
      const x = idx % size;
      const y = (idx - x) / size;
      const d = dist[idx];
      const gx = dist[idx + 1] - dist[idx - 1];
      const gy = dist[idx + size] - dist[idx - size];

      const bevel = Math.min(1, d / 7.5);
      const halfDepth = 0.148 * (0.45 + 0.55 * Math.sqrt(bevel));
      const side = rand() > 0.5 ? 1 : -1;

      px = (x + (rand() - 0.5) - cx) * worldScale;
      py = -(y + (rand() - 0.5) - cy) * worldScale;
      pz = side * halfDepth + (rand() - 0.5) * 0.028;

      const edgeWeight = Math.max(0, 1 - bevel) * 0.85;
      nx = -gx * edgeWeight;
      ny = gy * edgeWeight;
      nz = side * (0.55 + 0.45 * bevel);
    } else if (i < surfaceCount + wallCount && edgeIdx.length > 0) {
      const idx = edgeIdx[Math.floor(rand() * edgeIdx.length)];
      const x = idx % size;
      const y = (idx - x) / size;
      const d = dist[idx];
      const gx = dist[idx + 1] - dist[idx - 1];
      const gy = dist[idx + size] - dist[idx - size];

      const bevel = Math.min(1, d / 7.5);
      const halfDepth = 0.148 * (0.45 + 0.55 * Math.sqrt(bevel));

      px = (x + (rand() - 0.5) * 1.1 - cx) * worldScale;
      py = -(y + (rand() - 0.5) * 1.1 - cy) * worldScale;
      pz = (rand() * 2 - 1) * halfDepth;

      nx = -gx;
      ny = gy;
      nz = (rand() - 0.5) * 0.25;
    } else {
      const srcArr = edgeIdx.length > 0 ? edgeIdx : interiorIdx;
      const idx = srcArr[Math.floor(rand() * srcArr.length)];
      const x = idx % size;
      const y = (idx - x) / size;
      const gx = dist[idx + 1] - dist[idx - 1];
      const gy = dist[idx + size] - dist[idx - size];
      const gl = Math.hypot(gx, gy) || 1;
      const outDist = 0.015 + Math.pow(rand(), 1.8) * 0.088;

      px = (x - cx) * worldScale + (-gx / gl) * outDist + (rand() - 0.5) * 0.03;
      py = -(y - cy) * worldScale + (gy / gl) * outDist + (rand() - 0.5) * 0.03;
      pz = (rand() * 2 - 1) * 0.165;

      nx = -gx / gl;
      ny = gy / gl;
      nz = (rand() - 0.5) * 0.5;
    }

    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl;
    ny /= nl;
    nz /= nl;

    rawPts[i] = {
      x: px,
      y: py,
      z: pz,
      nx,
      ny,
      nz,
      angle: Math.atan2(py, px) + (rand() - 0.5) * 0.45,
    };
  }

  rawPts.sort((a, b) => a.angle - b.angle);

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const p = rawPts[i];
    const i3 = i * 3;
    positions[i3] = p.x;
    positions[i3 + 1] = p.y;
    positions[i3 + 2] = p.z;
    normals[i3] = p.nx;
    normals[i3 + 1] = p.ny;
    normals[i3 + 2] = p.nz;
  }

  return { positions, normals };
}

function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / Math.max(0.35, aspect);
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function mat4LookAt(
  ex: number,
  ey: number,
  ez: number,
  cx: number,
  cy: number,
  cz: number
): Float32Array {
  let zx = ex - cx;
  let zy = ey - cy;
  let zz = ez - cz;
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len;
  zy /= len;
  zz /= len;

  let xx = zz;
  let xy = 0;
  let xz = -zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len;
  xy /= len;
  xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const out = new Float32Array(16);
  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;
  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;
  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;
  out[12] = -(xx * ex + xy * ey + xz * ez);
  out[13] = -(yx * ex + yy * ey + yz * ez);
  out[14] = -(zx * ex + zy * ey + zz * ez);
  out[15] = 1;
  return out;
}

function mat4Multiply(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

/**
 * Ultra-fine microscopic triangulated cylinder lattice + matching vertex nodes.
 * Completely invisible at rest — illuminates ONLY where particles collide with the cylinder!
 */
function buildMicroContainmentLattice(): { lines: Float32Array; nodes: Float32Array } {
  const lines: number[] = [];
  const nodes: number[] = [];
  const cols = 76;
  const rows = 34;
  const r = CYL_RADIUS + 0.012;

  const cylPt = (c: number, row: number): [number, number, number] => {
    const a = (c / cols) * Math.PI * 2;
    const y = CYL_Y_MIN + (row / rows) * (CYL_Y_MAX - CYL_Y_MIN);
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };

  for (let row = 0; row <= rows; row++) {
    for (let c = 0; c < cols; c++) {
      const p = cylPt(c, row);
      nodes.push(p[0], p[1], p[2]);
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let c = 0; c < cols; c++) {
      const p00 = cylPt(c, row);
      const p10 = cylPt(c + 1, row);
      const p01 = cylPt(c, row + 1);
      const p11 = cylPt(c + 1, row + 1);

      lines.push(...p00, ...p10);
      lines.push(...p00, ...p01);
      if ((row + c) % 2 === 0) {
        lines.push(...p00, ...p11);
      } else {
        lines.push(...p10, ...p01);
      }
    }
  }

  return {
    lines: new Float32Array(lines),
    nodes: new Float32Array(nodes),
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// GLSL SHADERS (#version 300 es)
// ═══════════════════════════════════════════════════════════════════════════

const MESH_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;

uniform mat4 uVP;
uniform float uNodeSize;

out vec3 vPos;

void main() {
  vPos = aPos;
  vec4 clip = uVP * vec4(aPos, 1.0);
  gl_Position = clip;
  gl_PointSize = uNodeSize * (3.8 / max(1.4, clip.w));
}
`;

const MESH_FRAG = `#version 300 es
precision highp float;
in vec3 vPos;

uniform vec4 uImpacts[${MAX_IMPACTS}]; // xyz = collision point, w = intensity
uniform float uPassSide; // -1.0 = back wall, +1.0 = front wall
uniform float uIsNode;   // 0.0 = thin mesh edge, 1.0 = micro vertex node dot
uniform float uPaletteDir;

out vec4 fragColor;

void main() {
  if (uPassSide < 0.0 && vPos.z > 0.02) discard;
  if (uPassSide > 0.0 && vPos.z <= 0.02) discard;

  float nodeMask = 1.0;
  if (uIsNode > 0.5) {
    vec2 pc = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(pc, pc);
    if (r2 > 1.0) discard;
    nodeMask = smoothstep(1.0, 0.15, r2);
  }

  // Strictly collision-activated real impact glow on the fine tech micro-mesh wall
  float hit = 0.0;
  for (int i = 0; i < ${MAX_IMPACTS}; i++) {
    vec4 imp = uImpacts[i];
    if (imp.w > 0.006) {
      vec3 d = vPos - imp.xyz;
      // Crisp, localized energy bloom on the exact triangles & nodes hit by particles
      hit += imp.w * exp(-dot(d, d) * 6.8);
    }
  }

  // Faint vertical taper so cylinder edges dissolve gracefully with zero hard cuts
  float vertFade =
    smoothstep(${CYL_Y_MIN.toFixed(2)}, ${(CYL_Y_MIN + 0.14).toFixed(2)}, vPos.y) *
    smoothstep(${CYL_Y_MAX.toFixed(2)}, ${(CYL_Y_MAX - 0.14).toFixed(2)}, vPos.y);

  // Back wall slightly dimmer for crisp 3D depth separation
  float sideDim = uPassSide < 0.0 ? 0.58 : 1.0;

  // Whisper-subtle tech lattice base (barely perceptible) that blazes bright ONLY where real collisions land
  float edgeGlow = clamp(hit, 0.0, 1.35);
  float baseLine = 0.022;
  float baseNode = 0.042;
  float alpha = (uIsNode > 0.5
    ? (baseNode + edgeGlow * 0.85) * nodeMask
    : (baseLine + edgeGlow * 0.42)) * vertFade * sideDim;
  alpha = clamp(alpha, 0.0, uIsNode > 0.5 ? 0.92 : 0.48);

  if (alpha < 0.005) discard;

  vec3 accent = mix(vec3(0.902, 0.831, 0.745), vec3(0.86, 0.92, 1.0), uPaletteDir);
  vec3 col = mix(accent * 0.82, vec3(1.0), clamp(edgeGlow * 0.78, 0.0, 1.0));
  fragColor = vec4(col, alpha);
}
`;

const PARTICLE_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNorm;
layout(location = 2) in float aEnergy;
layout(location = 3) in vec2 aSeed;

uniform mat4 uVP;
uniform float uPointScale;
uniform float uGlowPass;

out vec3 vNorm;
out vec3 vWorldPos;
out float vEnergy;
out float vShade;

void main() {
  if (uGlowPass > 0.5 && aEnergy < 0.07) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }

  vec4 clip = uVP * vec4(aPos, 1.0);
  gl_Position = clip;

  float depthFactor = 3.75 / max(1.2, clip.w);
  float baseSize = (3.25 + aSeed.x * 2.45) * uPointScale * depthFactor;

  if (uGlowPass > 0.5) {
    gl_PointSize = baseSize * (2.5 + aEnergy * 3.0);
  } else {
    gl_PointSize = baseSize * (1.0 + aEnergy * 0.34);
  }

  vNorm = aNorm;
  vWorldPos = aPos;
  vEnergy = aEnergy;
  vShade = aSeed.y;
}
`;

const PARTICLE_FRAG = `#version 300 es
precision highp float;
in vec3 vNorm;
in vec3 vWorldPos;
in float vEnergy;
in float vShade;

uniform float uGlowPass;
uniform float uPaletteDir;

out vec4 fragColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) discard;

  vec3 accent = mix(vec3(0.925, 0.855, 0.765), vec3(0.88, 0.94, 1.0), uPaletteDir);
  vec3 hotCore = mix(vec3(1.0, 0.96, 0.89), vec3(0.93, 0.97, 1.0), uPaletteDir);

  if (uGlowPass > 0.5) {
    float falloff = exp(-r2 * 4.4);
    float e = smoothstep(0.06, 0.88, vEnergy);
    float alpha = falloff * e * 0.40;
    if (alpha < 0.008) discard;
    fragColor = vec4(hotCore, alpha);
    return;
  }

  float sz = sqrt(max(0.0, 1.0 - r2));
  vec3 sphereN = vec3(p.x, -p.y, sz);
  vec3 surfN = normalize(vNorm + vec3(0.0001));
  vec3 N = normalize(mix(sphereN, surfN, 0.46));

  vec3 keyDir = normalize(vec3(-0.32, 0.78, 0.58));
  vec3 rimDir = normalize(vec3(0.22, -0.82, 0.42));

  float key = max(dot(N, keyDir), 0.0);
  float rim = max(dot(N, rimDir), 0.0);
  float spec = pow(max(dot(N, normalize(keyDir + vec3(0.0, 0.0, 1.0))), 0.0), 18.0);

  float depthAo = clamp((vWorldPos.z + 0.55) * 0.82, 0.24, 1.05);
  float grain = 0.90 + vShade * 0.20;

  vec3 darkStone = vec3(0.16, 0.16, 0.175);
  vec3 midStone = mix(vec3(0.62, 0.59, 0.56), vec3(0.58, 0.62, 0.68), uPaletteDir);
  vec3 litStone = mix(vec3(0.96, 0.92, 0.86), vec3(0.95, 0.97, 1.0), uPaletteDir);

  vec3 matteCol = mix(darkStone, midStone, smoothstep(0.08, 0.68, key) * depthAo);
  matteCol = mix(matteCol, litStone, smoothstep(0.55, 0.98, key) * depthAo);
  matteCol += accent * (rim * 0.18 + spec * 0.22);
  matteCol *= grain;

  float heat = smoothstep(0.06, 0.72, vEnergy);
  vec3 finalCol = mix(matteCol, hotCore * 1.25, heat);

  fragColor = vec4(finalCol, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn("SocialParticleChamber shader compile error:", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("SocialParticleChamber program link error:", gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

interface SocialParticleChamberProps {
  className?: string;
}

export default function SocialParticleChamber({ className = "" }: SocialParticleChamberProps) {
  const { lang } = useLanguage();
  const { colorMode } = useColorPalette();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeIdxRef = useRef(0);
  const switchImpulseRef = useRef<{ dir: number; pending: boolean }>({ dir: 1, pending: false });
  const hoverStateRef = useRef({
    active: false,
    ndcX: 0,
    ndcY: 0,
    prevNdcX: 0,
    prevNdcY: 0,
    velX: 0,
    velY: 0,
    enterBurst: 0,
    clickBurst: 0,
  });
  const paletteDirRef = useRef(colorMode);

  useEffect(() => {
    paletteDirRef.current = colorMode;
  }, [colorMode]);

  const switchChannel = useCallback((nextIndex: number, dir: number) => {
    const len = SOCIAL_CHANNELS.length;
    const wrapped = ((nextIndex % len) + len) % len;
    activeIdxRef.current = wrapped;
    switchImpulseRef.current = { dir, pending: true };
    setActiveIndex(wrapped);
  }, []);

  const handlePrev = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      e?.preventDefault();
      switchChannel(activeIdxRef.current - 1, -1);
    },
    [switchChannel]
  );

  const handleNext = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      e?.preventDefault();
      switchChannel(activeIdxRef.current + 1, 1);
    },
    [switchChannel]
  );

  const handleChamberClick = useCallback(() => {
    hoverStateRef.current.clickBurst = 1.0;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const clouds: IconCloud[] = SOCIAL_CHANNELS.map((ch, idx) =>
      buildIconCloud(ch.id, 1013 + idx * 7919)
    );

    // Upgrade the D-CREATIVO slot with the exact cropped isotipo from /logoo.png as soon as decoded
    let isDisposed = false;
    const dIdx = SOCIAL_CHANNELS.findIndex((ch) => ch.id === "dcreativo");
    const logoImg = new Image();
    logoImg.decoding = "async";
    logoImg.onload = () => {
      if (isDisposed || dIdx < 0) return;
      clouds[dIdx] = buildIconCloud("dcreativo", 1013 + dIdx * 7919, logoImg);
    };
    logoImg.src = "/logoo.png";

    const meshProg = createProgram(gl, MESH_VERT, MESH_FRAG);
    const partProg = createProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);
    if (!meshProg || !partProg) return;

    const { lines: wireData, nodes: nodeData } = buildMicroContainmentLattice();

    const wireVao = gl.createVertexArray();
    const wireVbo = gl.createBuffer();
    gl.bindVertexArray(wireVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, wireVbo);
    gl.bufferData(gl.ARRAY_BUFFER, wireData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 3 * 4, 0);

    const nodeVao = gl.createVertexArray();
    const nodeVbo = gl.createBuffer();
    gl.bindVertexArray(nodeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, nodeVbo);
    gl.bufferData(gl.ARRAY_BUFFER, nodeData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 3 * 4, 0);

    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const vel = new Float32Array(PARTICLE_COUNT * 3);
    const energy = new Float32Array(PARTICLE_COUNT);
    const seedPhase = new Float32Array(PARTICLE_COUNT);
    const staticSeeds = new Float32Array(PARTICLE_COUNT * 2);
    const gpuParticleBuf = new Float32Array(PARTICLE_COUNT * 7);

    const rand = mulberry32(4242);
    const initCloud = clouds[activeIdxRef.current];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3;
      const a = rand() * Math.PI * 2;
      const r = 0.18 + rand() * 0.8;
      pos[i3] = initCloud.positions[i3] * 0.4 + Math.cos(a) * r * 0.45;
      pos[i3 + 1] = initCloud.positions[i3 + 1] * 0.4 + (rand() - 0.5) * 0.8;
      pos[i3 + 2] = initCloud.positions[i3 + 2] * 0.4 + Math.sin(a) * r * 0.45;
      energy[i] = 0.5 * rand();
      seedPhase[i] = rand() * Math.PI * 2;
      staticSeeds[i * 2] = Math.pow(rand(), 1.3);
      staticSeeds[i * 2 + 1] = rand();
    }

    const partVao = gl.createVertexArray();
    const partDynVbo = gl.createBuffer();
    const partStaticVbo = gl.createBuffer();
    gl.bindVertexArray(partVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, partDynVbo);
    gl.bufferData(gl.ARRAY_BUFFER, gpuParticleBuf.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 7 * 4, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 7 * 4, 3 * 4);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 7 * 4, 6 * 4);

    gl.bindBuffer(gl.ARRAY_BUFFER, partStaticVbo);
    gl.bufferData(gl.ARRAY_BUFFER, staticSeeds, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 2 * 4, 0);
    gl.bindVertexArray(null);

    const uMesh = {
      vp: gl.getUniformLocation(meshProg, "uVP"),
      nodeSize: gl.getUniformLocation(meshProg, "uNodeSize"),
      impacts: gl.getUniformLocation(meshProg, "uImpacts"),
      passSide: gl.getUniformLocation(meshProg, "uPassSide"),
      isNode: gl.getUniformLocation(meshProg, "uIsNode"),
      palette: gl.getUniformLocation(meshProg, "uPaletteDir"),
    };
    const uPart = {
      vp: gl.getUniformLocation(partProg, "uVP"),
      pointScale: gl.getUniformLocation(partProg, "uPointScale"),
      glowPass: gl.getUniformLocation(partProg, "uGlowPass"),
      palette: gl.getUniformLocation(partProg, "uPaletteDir"),
    };

    const impacts = new Float32Array(MAX_IMPACTS * 4);
    let impactCursor = 0;

    const recordImpact = (x: number, y: number, z: number, strength: number) => {
      for (let k = 0; k < MAX_IMPACTS; k++) {
        const k4 = k * 4;
        if (impacts[k4 + 3] > 0.04) {
          const dx = impacts[k4] - x;
          const dy = impacts[k4 + 1] - y;
          const dz = impacts[k4 + 2] - z;
          if (dx * dx + dy * dy + dz * dz < 0.16) {
            impacts[k4] = impacts[k4] * 0.72 + x * 0.28;
            impacts[k4 + 1] = impacts[k4 + 1] * 0.72 + y * 0.28;
            impacts[k4 + 2] = impacts[k4 + 2] * 0.72 + z * 0.28;
            impacts[k4 + 3] = Math.min(1.4, impacts[k4 + 3] + strength * 0.34);
            return;
          }
        }
      }
      const k4 = impactCursor * 4;
      impacts[k4] = x;
      impacts[k4 + 1] = y;
      impacts[k4 + 2] = z;
      impacts[k4 + 3] = Math.min(1.25, strength);
      impactCursor = (impactCursor + 1) % MAX_IMPACTS;
    };

    let width = 1;
    let height = 1;
    let dpr = 1;
    let vpMatrix: Float32Array = new Float32Array(16);
    const camX = 0;
    const camY = 0.08;
    const baseFovRad = (38 * Math.PI) / 180;
    const tanHalfFov = Math.tan(baseFovRad * 0.5);
    let camZ = 3.65;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);

      const aspect = width / height;
      // Generous margins so particles & collision cylinder NEVER clip at top, bottom, or sides
      const reqCamZH = 1.32 / tanHalfFov;
      const reqCamZW = 1.44 / (tanHalfFov * Math.max(0.45, aspect));
      camZ = Math.max(reqCamZH, reqCamZW);

      const viewMatrix = mat4LookAt(camX, camY, camZ, 0, 0, 0);
      const proj = mat4Perspective(baseFovRad, aspect, 0.2, 24.0);
      vpMatrix = mat4Multiply(proj, viewMatrix);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let isVisible = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let autoYaw = 0;
    let smoothHover = 0;
    let smoothPalette = paletteDirRef.current;
    let tiltYaw = 0;
    let tiltPitch = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!isVisible) {
        lastTime = now;
        return;
      }

      const dt = Math.min(0.034, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const hs = hoverStateRef.current;
      smoothHover += ((hs.active ? 1 : 0) - smoothHover) * Math.min(1, dt * 7);
      smoothPalette += (paletteDirRef.current - smoothPalette) * Math.min(1, dt * 6);

      hs.velX *= 0.84;
      hs.velY *= 0.84;
      const pointerSpeed = Math.hypot(hs.velX, hs.velY);

      // Faster, livelier side-to-side 3D swing (slows subtly on hover so user can sculpt it)
      autoYaw += dt * (0.86 - smoothHover * 0.34);
      const targetTiltYaw = hs.active ? hs.ndcX * 0.28 : 0;
      const targetTiltPitch = hs.active ? -hs.ndcY * 0.22 : 0;
      tiltYaw += (targetTiltYaw - tiltYaw) * Math.min(1, dt * 5);
      tiltPitch += (targetTiltPitch - tiltPitch) * Math.min(1, dt * 5);

      const yaw = Math.sin(autoYaw) * 0.76 + tiltYaw;
      const pitch = Math.sin(elapsed * 0.9) * 0.11 + tiltPitch;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const aspect = width / Math.max(1, height);
      const halfH = tanHalfFov * camZ;
      const halfW = halfH * aspect;
      const mouseWx = hs.ndcX * halfW * 0.85;
      const mouseWy = hs.ndcY * halfH * 0.85;

      let morphBurst = 0;
      let morphDir = 1;
      if (switchImpulseRef.current.pending) {
        switchImpulseRef.current.pending = false;
        morphBurst = 1.0;
        morphDir = switchImpulseRef.current.dir;
      }

      const enterBurst = hs.enterBurst;
      hs.enterBurst *= 0.82;
      const clickBurst = hs.clickBurst;
      hs.clickBurst *= 0.8;

      // Smooth fade of collision ripples back to 100% invisible
      for (let k = 0; k < MAX_IMPACTS; k++) {
        impacts[k * 4 + 3] *= 0.905;
      }

      const cloud = clouds[activeIdxRef.current];
      const tPos = cloud.positions;
      const tNorm = cloud.normals;
      const bobY = Math.sin(elapsed * 1.15) * 0.032;

      const hoverDisturbActive = hs.active && (pointerSpeed > 0.0025 || enterBurst > 0.05 || clickBurst > 0.05);
      const steadyHoverActive = hs.active;

      let wallHitsThisFrame = 0;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        const ph = seedPhase[i];

        const tx0 = tPos[i3];
        const ty0 = tPos[i3 + 1];
        const tz0 = tPos[i3 + 2];

        const py1 = ty0 * cosP - tz0 * sinP;
        const pz1 = ty0 * sinP + tz0 * cosP;
        // Gentle continuous organic drift even when not hovering (particles stay alive, never frozen!)
        const isAmbientFloater = (i % 17) === 0;
        const driftAmp = isAmbientFloater ? 0.085 : 0.016;
        const driftSpeed = isAmbientFloater ? 1.5 : 1.1;
        const dX = Math.sin(elapsed * driftSpeed + ph + py1 * 3.1) * driftAmp;
        const dY = Math.cos(elapsed * (driftSpeed * 0.92) + ph * 1.4 + tx0 * 2.8) * driftAmp;
        const dZ = Math.sin(elapsed * (driftSpeed * 0.85) + ph * 2.1 + pz1 * 2.6) * driftAmp;

        const gx = tx0 * cosY + pz1 * sinY + dX;
        const gy = py1 + bobY + dY;
        const gz = -tx0 * sinY + pz1 * cosY + dZ;

        const nx0 = tNorm[i3];
        const ny0 = tNorm[i3 + 1];
        const nz0 = tNorm[i3 + 2];
        const rny = ny0 * cosP - nz0 * sinP;
        const rnz = ny0 * sinP + nz0 * cosP;
        const wnx = nx0 * cosY + rnz * sinY;
        const wny = rny;
        const wnz = -nx0 * sinY + rnz * cosY;

        let px = pos[i3];
        let py = pos[i3 + 1];
        let pz = pos[i3 + 2];
        let vx = vel[i3];
        let vy = vel[i3 + 1];
        let vz = vel[i3 + 2];
        let en = energy[i];

        if (morphBurst > 0.5) {
          const rad = Math.hypot(px, pz) || 0.01;
          const outScale = 2.9 + (i % 19) * 0.15;
          const swirlScale = (3.6 + Math.sin(ph * 3.0) * 1.1) * morphDir;
          vx += (px / rad) * outScale + (-pz / rad) * swirlScale + Math.cos(ph + py * 4) * 1.2;
          vy += Math.sin(ph * 2.3 + px * 3.5) * 2.1;
          vz += (pz / rad) * outScale + (px / rad) * swirlScale + Math.sin(ph + px * 4) * 1.2;
          en = 0.85 + (i % 7) * 0.04;
        }

        if (clickBurst > 0.45) {
          const rad = Math.hypot(px, py, pz) || 0.01;
          vx += (px / rad) * 2.6;
          vy += (py / rad) * 2.6;
          vz += (pz / rad) * 2.6;
          en = Math.min(1.2, en + 0.75);
        }

        if (steadyHoverActive) {
          const dx = px - mouseWx;
          const dy = py - mouseWy;
          const d2 = dx * dx + dy * dy;
          const hoverRad = hoverDisturbActive ? 0.58 : 0.36;
          const hoverRad2 = hoverRad * hoverRad;

          if (d2 < hoverRad2) {
            const dist = Math.sqrt(d2) + 0.0001;
            const falloff = 1.0 - dist / hoverRad;
            const f2 = falloff * falloff;

            const dragPower = Math.min(1.9, pointerSpeed * 28.0) + enterBurst * 0.9;
            const push = (1.7 + dragPower * 4.6) * f2;
            const swirl = (2.0 + dragPower * 4.0) * f2;

            const curlX = Math.sin(py * 4.6 + elapsed * 3.8 + ph) * 1.1;
            const curlY = Math.cos(px * 4.4 - elapsed * 3.4 + ph) * 1.1;
            const curlZ = Math.sin((px + py) * 4.1 + elapsed * 4.2) * 1.65;

            vx += ((dx / dist) * push + (-dy / dist) * swirl + hs.velX * 62.0 * f2 + curlX * f2 * 2.2) * dt * 8.6;
            vy += ((dy / dist) * push + (dx / dist) * swirl + hs.velY * 62.0 * f2 + curlY * f2 * 2.2) * dt * 8.6;
            vz += (curlZ * (0.95 + dragPower * 1.7) * f2) * dt * 8.6;

            const addedEnergy = f2 * (0.18 + dragPower * 0.55);
            en = Math.min(1.3, en + addedEnergy);
          }
        }

        if (en > 0.05) {
          const cf = en * 3.5 * dt;
          vx += Math.sin(py * 3.8 + elapsed * 3.1 + ph * 0.5) * cf;
          vy += Math.cos(pz * 3.6 - elapsed * 2.7 + ph * 0.5) * cf;
          vz += Math.sin(px * 3.9 + elapsed * 2.9 + ph * 0.5) * cf;
        }

        const springK = (18.5 - Math.min(10.5, en * 9.5)) * dt;
        vx += (gx - px) * springK;
        vy += (gy - py) * springK;
        vz += (gz - pz) * springK;

        const damp = 0.892;
        vx *= damp;
        vy *= damp;
        vz *= damp;

        px += vx * dt;
        py += vy * dt;
        pz += vz * dt;

        // Real cylindrical containment wall collision -> illuminates ONLY the exact micro-mesh patch hit!
        const rXZ = Math.hypot(px, pz);
        if (rXZ > CYL_RADIUS) {
          const nxW = px / rXZ;
          const nzW = pz / rXZ;
          px = nxW * CYL_RADIUS;
          pz = nzW * CYL_RADIUS;

          const vRad = vx * nxW + vz * nzW;
          if (vRad > 0) {
            vx -= 1.66 * vRad * nxW;
            vz -= 1.66 * vRad * nzW;
            const hitForce = Math.min(1.1, vRad * 0.44);
            en = Math.min(1.28, en + hitForce * 0.65);

            if (wallHitsThisFrame < 12 && vRad > 0.14 && (i & 1) === 0) {
              recordImpact(px, py, pz, Math.min(1.3, 0.35 + vRad * 0.52));
              wallHitsThisFrame++;
            }
          }
        }

        if (py < CYL_Y_MIN) {
          py = CYL_Y_MIN;
          if (vy < 0) {
            const impactV = -vy;
            vy = impactV * 0.52;
            en = Math.min(1.25, en + 0.22);
            if (wallHitsThisFrame < 12 && impactV > 0.16 && (i & 3) === 0) {
              recordImpact(px, CYL_Y_MIN, pz, Math.min(1.1, 0.28 + impactV * 0.42));
              wallHitsThisFrame++;
            }
          }
        } else if (py > CYL_Y_MAX) {
          py = CYL_Y_MAX;
          if (vy > 0) {
            const impactV = vy;
            vy = -impactV * 0.52;
            en = Math.min(1.25, en + 0.22);
            if (wallHitsThisFrame < 12 && impactV > 0.16 && (i & 3) === 0) {
              recordImpact(px, CYL_Y_MAX, pz, Math.min(1.1, 0.28 + impactV * 0.42));
              wallHitsThisFrame++;
            }
          }
        }

        const speedSq = vx * vx + vy * vy + vz * vz;
        const speedHeat = Math.min(1.15, speedSq * 0.14);
        en = Math.max(en * 0.935, speedHeat * 0.85);
        if (en < 0.004) en = 0;

        pos[i3] = px;
        pos[i3 + 1] = py;
        pos[i3 + 2] = pz;
        vel[i3] = vx;
        vel[i3 + 1] = vy;
        vel[i3 + 2] = vz;
        energy[i] = en;

        const i7 = i * 7;
        gpuParticleBuf[i7] = px;
        gpuParticleBuf[i7 + 1] = py;
        gpuParticleBuf[i7 + 2] = pz;
        gpuParticleBuf[i7 + 3] = wnx;
        gpuParticleBuf[i7 + 4] = wny;
        gpuParticleBuf[i7 + 5] = wnz;
        gpuParticleBuf[i7 + 6] = en;
      }

      // ─── RENDER PASSES (Pure void + collision-activated micro-mesh + 3D particles) ───
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);

      const nodeSize = 2.85 * dpr;

      // PASS 1: Back wall of collision-activated micro-mesh + micro-nodes
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
      gl.useProgram(meshProg);
      gl.uniformMatrix4fv(uMesh.vp, false, vpMatrix);
      gl.uniform1f(uMesh.nodeSize, nodeSize);
      gl.uniform4fv(uMesh.impacts, impacts);
      gl.uniform1f(uMesh.passSide, -1.0);
      gl.uniform1f(uMesh.palette, smoothPalette);

      gl.uniform1f(uMesh.isNode, 0.0);
      gl.bindVertexArray(wireVao);
      gl.drawArrays(gl.LINES, 0, wireData.length / 3);

      gl.uniform1f(uMesh.isNode, 1.0);
      gl.bindVertexArray(nodeVao);
      gl.drawArrays(gl.POINTS, 0, nodeData.length / 3);

      // PASS 2A: Solid Depth-Tested 3D Sculpted Bead Particles
      gl.bindBuffer(gl.ARRAY_BUFFER, partDynVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, gpuParticleBuf);

      const pointScale = Math.min(1.22, Math.max(0.68, height / 720)) * dpr;
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.useProgram(partProg);
      gl.uniformMatrix4fv(uPart.vp, false, vpMatrix);
      gl.uniform1f(uPart.pointScale, pointScale);
      gl.uniform1f(uPart.glowPass, 0.0);
      gl.uniform1f(uPart.palette, smoothPalette);
      gl.bindVertexArray(partVao);
      gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);

      // PASS 2B: Additive Incandescent Bloom on Swirling Particles
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
      gl.uniform1f(uPart.glowPass, 1.0);
      gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT);

      // PASS 3: Front wall of collision-activated micro-mesh + micro-nodes
      gl.useProgram(meshProg);
      gl.uniform1f(uMesh.passSide, 1.0);

      gl.uniform1f(uMesh.isNode, 0.0);
      gl.bindVertexArray(wireVao);
      gl.drawArrays(gl.LINES, 0, wireData.length / 3);

      gl.uniform1f(uMesh.isNode, 1.0);
      gl.bindVertexArray(nodeVao);
      gl.drawArrays(gl.POINTS, 0, nodeData.length / 3);

      gl.bindVertexArray(null);
      gl.depthMask(true);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      logoImg.onload = null;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      gl.deleteBuffer(wireVbo);
      gl.deleteBuffer(nodeVbo);
      gl.deleteBuffer(partDynVbo);
      gl.deleteBuffer(partStaticVbo);
      gl.deleteVertexArray(wireVao);
      gl.deleteVertexArray(nodeVao);
      gl.deleteVertexArray(partVao);
      gl.deleteProgram(meshProg);
      gl.deleteProgram(partProg);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    const hs = hoverStateRef.current;
    hs.velX = (ndcX - hs.prevNdcX) * 0.75 + hs.velX * 0.25;
    hs.velY = (ndcY - hs.prevNdcY) * 0.75 + hs.velY * 0.25;
    hs.prevNdcX = ndcX;
    hs.prevNdcY = ndcY;
    hs.ndcX = ndcX;
    hs.ndcY = ndcY;
    hs.active = true;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      hoverStateRef.current.ndcX = ndcX;
      hoverStateRef.current.ndcY = ndcY;
      hoverStateRef.current.prevNdcX = ndcX;
      hoverStateRef.current.prevNdcY = ndcY;
    }
    hoverStateRef.current.active = true;
    hoverStateRef.current.enterBurst = 1.0;
    setIsHovered(true);
  };

  const handlePointerLeave = () => {
    hoverStateRef.current.active = false;
    setIsHovered(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      switchChannel(activeIdxRef.current - 1, -1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      switchChannel(activeIdxRef.current + 1, 1);
    }
  };

  const activeChannel = SOCIAL_CHANNELS[activeIndex];
  const prevChannel = SOCIAL_CHANNELS[(activeIndex - 1 + SOCIAL_CHANNELS.length) % SOCIAL_CHANNELS.length];
  const nextChannel = SOCIAL_CHANNELS[(activeIndex + 1) % SOCIAL_CHANNELS.length];

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={lang === "es" ? "Redes sociales interactivas 3D" : "Interactive 3D social links"}
      className={`relative h-full w-full select-none outline-none ${className}`}
    >
      {/* Seamless WebGL2 3D Particle Sculpture & Collision-Only Micro-Mesh Cylinder */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Interactive Button Area over the 3D Sculpture */}
      <a
        href={activeChannel.url}
        target={activeChannel.external ? "_blank" : undefined}
        rel={activeChannel.external ? "noopener noreferrer" : undefined}
        onClick={handleChamberClick}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={activeChannel.name}
        className="absolute inset-x-12 sm:inset-x-16 top-4 bottom-12 z-10 cursor-pointer focus:outline-none"
      >
        <span className="sr-only">{activeChannel.name}</span>
      </a>

      {/* Left Minimal Architectural Arrow (No box, no border) */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label={prevChannel.name}
        className="group/prev absolute left-0 sm:left-2 top-1/2 z-20 flex h-14 w-12 -translate-y-1/2 cursor-pointer items-center justify-center text-white/30 transition-colors duration-300 hover:text-[#e6d4be]"
      >
        <svg
          viewBox="0 0 36 14"
          className="h-3.5 w-8 sm:w-9 fill-none stroke-current stroke-[1] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/prev:-translate-x-1.5"
          aria-hidden="true"
        >
          <path d="M35 7H2" />
          <path d="M8 1.5L2 7L8 12.5" />
        </svg>
      </button>

      {/* Right Minimal Architectural Arrow (No box, no border) */}
      <button
        type="button"
        onClick={handleNext}
        aria-label={nextChannel.name}
        className="group/next absolute right-0 sm:right-2 top-1/2 z-20 flex h-14 w-12 -translate-y-1/2 cursor-pointer items-center justify-center text-white/30 transition-colors duration-300 hover:text-[#e6d4be]"
      >
        <svg
          viewBox="0 0 36 14"
          className="h-3.5 w-8 sm:w-9 fill-none stroke-current stroke-[1] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/next:translate-x-1.5"
          aria-hidden="true"
        >
          <path d="M1 7H34" />
          <path d="M28 1.5L34 7L28 12.5" />
        </svg>
      </button>

      {/* Whisper-Minimal Active Name + Hairline Step Bars */}
      <div className="pointer-events-none absolute inset-x-0 bottom-2 sm:bottom-5 z-20 flex flex-col items-center gap-3">
        <a
          href={activeChannel.url}
          target={activeChannel.external ? "_blank" : undefined}
          rel={activeChannel.external ? "noopener noreferrer" : undefined}
          onClick={handleChamberClick}
          className={`pointer-events-auto font-mono text-[11px] tracking-[0.3em] uppercase transition-colors duration-300 ${
            isHovered ? "text-[#e6d4be]" : "text-white/55 hover:text-[#e6d4be]"
          }`}
        >
          {activeChannel.name}
        </a>

        <div className="pointer-events-auto flex items-center gap-2">
          {SOCIAL_CHANNELS.map((ch, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => switchChannel(idx, idx > activeIndex ? 1 : -1)}
                aria-label={ch.name}
                className="cursor-pointer py-1.5"
              >
                <span
                  className={`block h-[1px] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isActive ? "w-6 bg-[#e6d4be]" : "w-2 bg-white/20 hover:bg-white/45"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
