"use client";

import React, { useEffect, useRef } from "react";
import { useColorPalette } from "@/context/ColorPaletteContext";

interface HeroNebulaCanvasProps {
  /** 0.0 (Act 1 full volumetric cloud) -> 1.0 (Act 2 expanded cosmic depth field around Thinker) */
  scrollProgressRef: React.MutableRefObject<number>;
  /** Smoothed normalized pointer position (-1..1 on x and y) for 3D camera depth parallax */
  mouseParallaxRef: React.MutableRefObject<{ x: number; y: number }>;
  className?: string;
}

const VERTEX_SHADER = `#version 300 es
precision highp float;

// Per-particle static attributes
layout(location = 0) in vec4 aSeed;   // x: radial shell, y: theta, z: phi, w: random [0..1]
layout(location = 1) in vec4 aProps;  // x: size, y: speed, z: luminance/core flag, w: layer (0=core cloud, 1=halo dust, 2=deep stars)

uniform float uTime;
uniform float uScroll;
uniform vec2 uMouse;
uniform vec2 uResolution;
uniform float uDpr;
uniform float uColorMix; // 0 = warm ivory (#e6d4be), 1 = crisp white (#ffffff)

out float vDepth;
out float vCoreGlow;
out float vAlpha;
out float vColorShift;
out float vSeed;
out float vLayer;

// Fast 3D trigonometric curl-like displacement (ultra smooth on GPU, zero texture lookups)
vec3 organicFlow(vec3 p, float t, float seed) {
  float f1 = sin(p.y * 1.45 + t * 0.62 + seed * 6.2831);
  float f2 = cos(p.z * 1.35 - t * 0.54 + seed * 4.1);
  float f3 = sin(p.x * 1.55 + t * 0.48 - seed * 5.2);

  vec3 flow;
  flow.x = f1 * 0.32 + cos(p.z * 2.1 + t * 0.78) * 0.14;
  flow.y = f2 * 0.30 + sin(p.x * 2.0 - t * 0.68) * 0.14;
  flow.z = f3 * 0.32 + cos(p.y * 1.9 + t * 0.60) * 0.14;
  return flow;
}

mat2 rot2(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}

void main() {
  float rBase = aSeed.x;
  float theta = aSeed.y;
  float phi = aSeed.z;
  float rnd = aSeed.w;
  float layer = aProps.w;

  float t = uTime * (0.42 + aProps.y * 0.35);

  // Smoothly eased scroll transitions
  float s1 = smoothstep(0.0, 0.72, uScroll);
  float s2 = smoothstep(0.18, 0.95, uScroll);

  // Base 3D sculptural cloud distribution (diagonal Lusion-inspired volumetric cluster)
  float sinPhi = sin(phi);
  vec3 pos = vec3(
    rBase * sinPhi * cos(theta),
    rBase * cos(phi),
    rBase * sinPhi * sin(theta)
  );

  if (layer < 0.5) {
    // Primary volumetric cluster: sculpted diagonal organic cloud + internal lobes
    pos.x *= 1.34;
    pos.y *= 1.08;
    pos.z *= 1.12;

    // Sculpted twist around diagonal axis
    float twist = pos.y * 0.75 + t * 0.24;
    pos.xz = rot2(twist) * pos.xz;
    pos.xy = rot2(-0.34) * pos.xy;

    // Continuous living fluid turbulence
    pos += organicFlow(pos * 0.95, t, rnd) * (0.55 + 0.35 * rBase);

    // Slight upper-center anchor in Act 1 so giant D-CREATIVO breathes below
    pos.y += mix(0.28, 0.06, s1);
    pos.x += mix(-0.08, 0.0, s1);

    // On scroll: part the center open into a sweeping cosmic amphitheater framing the Thinker
    float radialLen = max(0.001, length(pos.xy));
    vec2 radialDir = pos.xy / radialLen;
    float hollowPush = s1 * (1.28 + rnd * 1.35);
    pos.xy += radialDir * hollowPush * (0.65 + 0.55 * smoothstep(0.0, 1.5, radialLen));
    pos.z -= s1 * (1.35 + rnd * 1.6);

    // Swirling vortex drift while opening
    pos.xz = rot2(s2 * (0.75 + rnd * 0.45)) * pos.xz;
  } else if (layer < 1.5) {
    // Mid-ground swirling halo & luminous drifting motes
    pos *= 2.35;
    pos.xz = rot2(t * 0.14 + rnd * 1.5) * pos.xz;
    pos.xy = rot2(-0.22 + sin(t * 0.18) * 0.08) * pos.xy;
    pos += organicFlow(pos * 0.55, t * 0.85, rnd) * 0.48;
    pos.y += mix(0.18, 0.0, s1);
    pos.xy *= (1.0 + s1 * 0.52);
    pos.z -= s1 * 0.7;
  } else {
    // Deep background parallax starfield & atmospheric depth dust
    pos *= vec3(5.2, 3.4, 3.8);
    pos.z -= 2.2;
    pos.x += sin(t * 0.18 + rnd * 6.2831) * 0.18;
    pos.y += cos(t * 0.15 + rnd * 6.2831) * 0.16;
    pos.z += s2 * 1.45; // Camera glides forward into depth
  }

  // Interactive 3D camera orbit & parallax driven by mouse
  // Moving mouse right shifts camera subtly right & yaws so near/far particles move at distinct speeds
  float yaw = uMouse.x * 0.24;
  float pitch = -uMouse.y * 0.17;
  pos.xz = rot2(yaw) * pos.xz;
  pos.yz = rot2(pitch) * pos.yz;

  // True lateral depth parallax shift (camera translation)
  vec3 camPos = vec3(uMouse.x * 0.42, -uMouse.y * 0.28, 4.35 - s2 * 0.65);
  vec3 viewPos = pos - camPos;

  // Perspective projection
  float aspect = uResolution.x / max(1.0, uResolution.y);
  float fovScale = 1.65;
  float zDist = max(0.35, -viewPos.z);

  vec2 ndc;
  ndc.x = (viewPos.x * fovScale) / (zDist * aspect);
  ndc.y = (viewPos.y * fovScale) / zDist;

  // Depth-normalized factor (1 = close to camera, 0 = far)
  float depthNorm = clamp(1.0 - (zDist - 1.2) / 7.5, 0.0, 1.0);

  // Subtle breathing pulse on luminous core pearls
  float pulse = 0.86 + 0.14 * sin(uTime * 1.7 + rnd * 18.0);
  float baseSize = aProps.x * (uResolution.y / 900.0) * uDpr;

  // Scale down cloud particle density gently in Act 2 so the ASCII Thinker stays crystal clear
  float scrollSizeMod = layer < 0.5 ? mix(1.0, 0.76, s1) : 1.0;
  float ptSize = (baseSize * (4.1 / zDist)) * scrollSizeMod * pulse;

  gl_Position = vec4(ndc, clamp(zDist / 16.0, 0.0, 1.0), 1.0);
  gl_PointSize = clamp(ptSize, 1.5 * uDpr, 74.0 * uDpr);

  vDepth = depthNorm;
  vCoreGlow = aProps.z;
  vSeed = rnd;
  vLayer = layer;
  vColorShift = uColorMix;

  // Smooth edge/depth fade + calmer center transparency in Act 2
  float nearFade = smoothstep(0.35, 1.15, zDist);
  float farFade = smoothstep(10.5, 4.2, zDist);
  float act2Dim = layer < 0.5 ? mix(1.0, 0.52, s1) : mix(0.88, 0.72, s1);
  vAlpha = nearFade * farFade * act2Dim;
}
`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in float vDepth;
in float vCoreGlow;
in float vAlpha;
in float vColorShift;
in float vSeed;
in float vLayer;

out vec4 fragColor;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;

  float r = sqrt(r2);

  // Compute pseudo-3D sphere normal for volumetric studio shading
  float nz = sqrt(max(0.0, 1.0 - r2));
  vec3 normal = vec3(uv.x, -uv.y, nz);

  // Key light from top-left + subtle warm rim from bottom-right
  vec3 keyDir = normalize(vec3(-0.42, 0.62, 0.66));
  vec3 rimDir = normalize(vec3(0.55, -0.35, 0.45));

  float diff = max(dot(normal, keyDir), 0.0);
  float rim = pow(1.0 - nz, 2.2) * max(dot(normal, rimDir) * 0.5 + 0.5, 0.0);
  float spec = pow(max(dot(normal, normalize(keyDir + vec3(0.0, 0.0, 1.0))), 0.0), 16.0);

  // D-CREATIVO studio palette: deep charcoal shadows -> warm ivory (#e6d4be) / silver-white highlights
  vec3 shadowCol = vec3(0.11, 0.105, 0.115);
  vec3 midIvory = vec3(0.70, 0.65, 0.59);
  vec3 midSilver = vec3(0.66, 0.68, 0.72);
  vec3 midCol = mix(midIvory, midSilver, vColorShift * 0.75 + vSeed * 0.25);

  vec3 hiIvory = vec3(0.95, 0.89, 0.80);
  vec3 hiWhite = vec3(1.0, 0.99, 0.98);
  vec3 hiCol = mix(hiIvory, hiWhite, vColorShift * 0.6 + 0.35);

  // Depth-of-field edge softness (closer & further particles get slightly softer)
  float edgeSoft = mix(0.26, 0.52, abs(vDepth - 0.58) * 1.4);
  float sphereMask = 1.0 - smoothstep(1.0 - edgeSoft, 1.0, r);

  vec3 color;
  float alpha;

  if (vCoreGlow > 0.75) {
    // Luminous energy pearls nestled inside the cloud (iconic Lusion hot orbs)
    float core = exp(-r2 * 4.2);
    float halo = exp(-r2 * 1.55);
    color = mix(hiCol, vec3(1.0, 0.99, 0.96), core);
    alpha = (halo * 0.58 + core * 0.92) * vAlpha;
  } else if (vLayer > 1.5) {
    // Deep ambient stardust
    float softDot = exp(-r2 * 3.0);
    color = mix(midCol, hiCol, 0.45 + 0.55 * vDepth);
    alpha = softDot * (0.28 + 0.42 * vDepth) * vAlpha;
  } else {
    // Sculpted volumetric 3D cloud particles with depth shading
    float shade = 0.22 + diff * 0.78;
    color = mix(shadowCol, midCol, smoothstep(0.08, 0.68, shade));
    color = mix(color, hiCol, smoothstep(0.55, 1.0, shade) * (0.55 + 0.45 * vDepth));
    color += hiCol * spec * 0.45 + midCol * rim * 0.28;

    // Depth contrast: particles closer to camera read brighter, deep back recedes into #141314
    color *= mix(0.42, 1.08, vDepth);
    alpha = sphereMask * mix(0.24, 0.86, vDepth) * vAlpha;
  }

  fragColor = vec4(color, clamp(alpha, 0.0, 0.96));
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("HeroNebulaCanvas shader error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export default function HeroNebulaCanvas({
  scrollProgressRef,
  mouseParallaxRef,
  className = "",
}: HeroNebulaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { colorMode } = useColorPalette();
  const colorModeRef = useRef(colorMode);

  useEffect(() => {
    colorModeRef.current = colorMode;
  }, [colorMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let isVisible = true;

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "120px" }
    );
    observer.observe(canvas);

    // Attempt WebGL2 first for locked 60-120fps GPU volumetric particle shading
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: true,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    });

    if (!gl) {
      // Lightweight Canvas2D fallback if WebGL2 is unavailable
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        observer.disconnect();
        return;
      }

      const count = 220;
      const pts = Array.from({ length: count }, (_, i) => ({
        angle: (i / count) * Math.PI * 2 + Math.random() * 0.4,
        radius: 0.12 + Math.pow(Math.random(), 0.7) * 0.44,
        z: Math.random(),
        speed: 0.18 + Math.random() * 0.35,
        size: 1.5 + Math.random() * 6.5,
      }));

      let raf = 0;
      const start = performance.now();
      const render2d = (now: number) => {
        raf = requestAnimationFrame(render2d);
        if (!isVisible) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w <= 0 || h <= 0) return;
        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        ctx.clearRect(0, 0, w, h);
        const t = prefersReducedMotion ? 0 : (now - start) * 0.001;
        const scroll = scrollProgressRef.current;
        const mx = mouseParallaxRef.current.x;
        const my = mouseParallaxRef.current.y;
        const cx = w * 0.5;
        const cy = h * (0.44 + scroll * 0.06);
        const scale = Math.min(w, h) * (0.85 + scroll * 0.6);

        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const a = p.angle + t * p.speed * 0.4 + scroll * 0.8;
          const r = p.radius * scale * (1 + scroll * 0.55);
          const x = cx + Math.cos(a) * r + mx * (18 + p.z * 52);
          const y = cy + Math.sin(a) * r * 0.78 + my * (14 + p.z * 38);
          const alpha = (0.15 + p.z * 0.55) * (1 - scroll * 0.4);
          ctx.fillStyle = `rgba(230, 212, 190, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, p.size * (0.6 + p.z * 0.8), 0, Math.PI * 2);
          ctx.fill();
        }
      };

      raf = requestAnimationFrame(render2d);
      return () => {
        cancelAnimationFrame(raf);
        observer.disconnect();
      };
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      observer.disconnect();
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      observer.disconnect();
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("HeroNebulaCanvas program link error:", gl.getProgramInfoLog(program));
      observer.disconnect();
      return;
    }

    gl.deleteShader(vs);
    gl.deleteShader(fs);

    // Particle budget tuned for buttery 60-120fps across desktop & mobile
    const isSmallScreen = window.innerWidth < 768;
    const CORE_COUNT = isSmallScreen ? 1500 : 3000;
    const HALO_COUNT = isSmallScreen ? 450 : 900;
    const STAR_COUNT = isSmallScreen ? 220 : 420;
    const TOTAL = CORE_COUNT + HALO_COUNT + STAR_COUNT;

    // Interleaved or dual static buffers: aSeed (4 floats) + aProps (4 floats)
    const seedData = new Float32Array(TOTAL * 4);
    const propsData = new Float32Array(TOTAL * 4);

    // Deterministic PRNG for consistent balanced sculptural cloud
    let rng = 133742;
    const rand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };

    for (let i = 0; i < TOTAL; i++) {
      const i4 = i * 4;
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2.0;
      const phi = Math.acos(2.0 * v - 1.0);
      const rnd = rand();

      // Back-to-front painter's order: deep stars -> mid halo -> dense volumetric foreground cloud
      if (i < STAR_COUNT) {
        // Deep spatial background stars for rich parallax depth
        const r = 0.35 + rand() * 1.15;
        seedData[i4] = r;
        seedData[i4 + 1] = theta;
        seedData[i4 + 2] = phi;
        seedData[i4 + 3] = rnd;

        propsData[i4] = 2.2 + rand() * 4.8;
        propsData[i4 + 1] = 0.15 + rand() * 0.35;
        propsData[i4 + 2] = 0.0;
        propsData[i4 + 3] = 2.0; // star layer
      } else if (i < STAR_COUNT + HALO_COUNT) {
        // Floating swirling halo debris & luminous specks
        const r = 0.58 + Math.pow(rand(), 0.72) * 0.95;
        const isSpark = rand() < 0.09 ? 0.9 : 0.0;
        seedData[i4] = r;
        seedData[i4 + 1] = theta;
        seedData[i4 + 2] = phi;
        seedData[i4 + 3] = rnd;

        propsData[i4] = isSpark > 0.5 ? 11.0 + rand() * 15.0 : 3.5 + rand() * 10.0;
        propsData[i4 + 1] = 0.35 + rand() * 0.75;
        propsData[i4 + 2] = isSpark;
        propsData[i4 + 3] = 1.0; // halo layer
      } else {
        // Dense organic volumetric lobes + glowing specular energy pearls
        const r = Math.pow(rand(), 0.56) * 1.44;
        const isHotCore = rand() < 0.048 ? 1.0 : 0.0;
        const size = isHotCore > 0.5 ? 26.0 + rand() * 34.0 : 8.0 + Math.pow(rand(), 1.55) * 26.0;
        seedData[i4] = r;
        seedData[i4 + 1] = theta;
        seedData[i4 + 2] = phi;
        seedData[i4 + 3] = rnd;

        propsData[i4] = size;
        propsData[i4 + 1] = 0.4 + rand() * 0.9;
        propsData[i4 + 2] = isHotCore;
        propsData[i4 + 3] = 0.0; // core layer
      }
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    const seedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seedData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    const propsBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, propsBuf);
    gl.bufferData(gl.ARRAY_BUFFER, propsData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);

    const uTimeLoc = gl.getUniformLocation(program, "uTime");
    const uScrollLoc = gl.getUniformLocation(program, "uScroll");
    const uMouseLoc = gl.getUniformLocation(program, "uMouse");
    const uResLoc = gl.getUniformLocation(program, "uResolution");
    const uDprLoc = gl.getUniformLocation(program, "uDpr");
    const uColorMixLoc = gl.getUniformLocation(program, "uColorMix");

    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let smoothColorMix = colorModeRef.current;
    let smoothScroll = scrollProgressRef.current;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(1, Math.floor(rect.width * dpr));
      const nextH = Math.max(1, Math.floor(rect.height * dpr));
      if (nextW !== width || nextH !== height) {
        width = nextW;
        height = nextH;
        canvas.width = width;
        canvas.height = height;
        gl.viewport(0, 0, width, height);
      }
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    let rafId = 0;
    const startTime = performance.now();

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (!isVisible) return;

      resize();
      if (width <= 1 || height <= 1) return;

      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      smoothColorMix += (colorModeRef.current - smoothColorMix) * 0.08;
      smoothScroll += (scrollProgressRef.current - smoothScroll) * 0.14;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.uniform1f(uTimeLoc, elapsed);
      gl.uniform1f(uScrollLoc, smoothScroll);
      gl.uniform2f(uMouseLoc, mouseParallaxRef.current.x, mouseParallaxRef.current.y);
      gl.uniform2f(uResLoc, width, height);
      gl.uniform1f(uDprLoc, dpr);
      gl.uniform1f(uColorMixLoc, smoothColorMix);

      gl.bindVertexArray(vao);
      gl.drawArrays(gl.POINTS, 0, TOTAL);
      gl.bindVertexArray(null);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      observer.disconnect();
      gl.deleteBuffer(seedBuf);
      gl.deleteBuffer(propsBuf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [scrollProgressRef, mouseParallaxRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full pointer-events-none ${className}`}
    />
  );
}
