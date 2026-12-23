"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

interface AboutPortalCanvasProps {
  className?: string;
  onActiveChange?: (active: boolean) => void;
}

const VERTEX_SHADER = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aPos;
out vec2 vUv;

void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * High-Craft WebGL2 Analytical-Bounded SDF Raymarcher (1 fullscreen quad, 1 draw call, 60fps):
 * - Movable, tiltable solid 3D anodized-black portal hoop (slides in/out from the LEFT, tilts when bumped!).
 * - Material 0: Flat 2D minimalist circle (quiet resting state)
 * - Material 1: Displaced Segmented Cork/Wood Ball with recessed grooves & subtly shifting lacquer bands
 * - Material 2: Refractive Crystal Glass Ball with micro-scratches & chromatic aberration warping the hero text
 * - Material 3: Puffy Quilted Metallic Down-Pillow Ball (true SDF puffed silhouette, pinched seams & wrinkles!)
 */
const FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform sampler2D uBgTex;

// Dynamic solid 3D portal ring:
// uRingPos: x, y = world center, z = yawY, w = tiltZ (rocks dynamically when bumped!)
uniform vec4 uRingPos;
uniform float uRingVisible; // 0 = offscreen/hidden, 1 = active

// 3 spheres: xyz = world center, w = base radius
uniform vec4 uBall0;
uniform vec4 uBall1;
uniform vec4 uBall2;

// Per-ball material state:
// x = current mat (0=flat, 1=cork/wood, 2=crystal, 3=quilted puffy metal)
// y = previous mat (for live portal-plane slicing while crossing through the ring)
// z = sliceDir (-1 crossing R->L, +1 crossing L->R, 0 none)
// w = flatReset (0..1 fade back to 2D on release)
uniform vec4 uMat0;
uniform vec4 uMat1;
uniform vec4 uMat2;

// Per-ball style/animation extra:
// x = color variant seed (0..3), y = band split excitement (0..1 when moving/colliding)
uniform vec2 uStyle0;
uniform vec2 uStyle1;
uniform vec2 uStyle2;

uniform mat3 uRot0;
uniform mat3 uRot1;
uniform mat3 uRot2;

// ---------------------------------------------------------------------------
// Fast 3D Procedural Micro-Texture Noise & Scratch Helpers
// ---------------------------------------------------------------------------
float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);

  float n000 = hash31(i + vec3(0,0,0));
  float n100 = hash31(i + vec3(1,0,0));
  float n010 = hash31(i + vec3(0,1,0));
  float n110 = hash31(i + vec3(1,1,0));
  float n001 = hash31(i + vec3(0,0,1));
  float n101 = hash31(i + vec3(1,0,1));
  float n011 = hash31(i + vec3(0,1,1));
  float n111 = hash31(i + vec3(1,1,1));

  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

float fbmCork(vec3 p) {
  float v = 0.0;
  v += 0.50 * noise3(p);
  v += 0.30 * noise3(p * 2.4 + 13.1);
  v += 0.20 * noise3(p * 5.7 + 7.4);
  return v;
}

// Fine directional micro-scratches on crystal glass
float microScratches(vec3 n) {
  vec3 p1 = vec3(n.x * 28.0 + n.y * 14.0, n.y * 2.2 - n.x * 1.4, n.z * 22.0);
  vec3 p2 = vec3(n.y * 32.0 - n.z * 16.0, n.x * 2.5 + n.z * 1.6, n.z * 18.0);
  float s1 = smoothstep(0.84, 0.96, noise3(p1)) * smoothstep(0.55, 0.9, noise3(n * 9.0 + 3.1));
  float s2 = smoothstep(0.85, 0.97, noise3(p2)) * smoothstep(0.55, 0.9, noise3(n * 11.0 + 9.7));
  return clamp(s1 + s2, 0.0, 1.0);
}

// Analytical bounding sphere intersection (returns vec2(tNear, tFar), tNear < 0 if miss)
vec2 intersectSphereBounds(vec3 ro, vec3 rd, vec3 center, float rad) {
  vec3 oc = ro - center;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - rad * rad;
  float h = b * b - c;
  if (h < 0.0) return vec2(-1.0);
  float s = sqrt(h);
  return vec2(-b - s, -b + s);
}

float sphereSoftShadow(vec3 p, vec3 lDir, vec3 sCenter, float sRad) {
  vec3 oc = sCenter - p;
  float proj = dot(oc, lDir);
  if (proj < 0.0) return 1.0;
  float d2 = dot(oc, oc) - proj * proj;
  float dist = sqrt(max(0.0, d2));
  return smoothstep(sRad * 0.72, sRad * 1.28, dist);
}

// Transform a world point into the dynamic portal ring's local coordinate space (with fluid 3D lean!)
vec3 toRingLocal(vec3 p) {
  vec3 q = p - vec3(uRingPos.xy, 0.0);
  // Undo Z tilt (elegant pendulum rock when bumped!)
  float cz = cos(-uRingPos.w), sz = sin(-uRingPos.w);
  q.xy = mat2(cz, -sz, sz, cz) * q.xy;
  // Undo Y yaw swivel
  float cy = cos(uRingPos.z), sy = sin(uRingPos.z);
  q = vec3(q.x * cy - q.z * sy, q.y, q.x * sy + q.z * cy);
  return q;
}

// Solid 3D beveled anodized-black portal ring SDF
float sdPortalRing(vec3 p) {
  if (uRingVisible < 0.01) return 100.0;
  vec3 q = toRingLocal(p);
  float majorR = 0.44;
  float radial = length(q.yz) - majorR;
  vec2 d = abs(vec2(radial, q.x)) - vec2(0.025, 0.044);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.008;
}

vec3 calcRingNormal(vec3 p) {
  vec2 e = vec2(0.0022, 0.0);
  return normalize(vec3(
    sdPortalRing(p + e.xyy) - sdPortalRing(p - e.xyy),
    sdPortalRing(p + e.yxy) - sdPortalRing(p - e.yxy),
    sdPortalRing(p + e.yyx) - sdPortalRing(p - e.yyx)
  ));
}

// ---------------------------------------------------------------------------
// Displaced 3D Sphere SDFs (gives REAL quilted pillowy & grooved cork silhouettes!)
// ---------------------------------------------------------------------------
float quiltedPillowHeight(vec3 localN) {
  // Spherical grid of puffed pillows (3 latitude bands x 6 longitude segments, matching makemepulse!)
  float theta = atan(localN.z, localN.x); // -PI..PI
  float phi = asin(clamp(localN.y, -0.999, 0.999)); // -PI/2..PI/2

  float u = abs(sin(theta * 3.0));
  float v = abs(cos(phi * 3.0));

  // Smoothly puffed cushion dome with sharp pinched stitch creases!
  float puff = pow(u, 0.42) * pow(v, 0.42);
  // Subtle micro-wrinkle folds radiating near the pinched seams
  float seamNear = 1.0 - smoothstep(0.0, 0.32, min(u, v));
  float wrinkle = sin((theta * 24.0 + phi * 18.0)) * 0.08 * seamNear;
  return puff + wrinkle;
}

float corkGrooveDepth(vec3 localN, vec2 style) {
  // Subtle breathing/separation along the wooden band divisions!
  float sep = 0.012 + style.y * 0.018 + 0.004 * sin(uTime * 2.4 + style.x * 2.1);
  float g1 = smoothstep(0.0, 0.042 + sep, abs(localN.y - 0.46));
  float g2 = smoothstep(0.0, 0.036 + sep, abs(abs(localN.y + 0.24) - 0.145));
  return 1.0 - min(g1, g2); // 1 inside groove, 0 outside
}

float sdBallDisplaced(vec3 p, vec4 ball, mat3 rotM, vec4 mState, vec2 style) {
  vec3 rel = p - ball.xyz;
  float len = length(rel);
  float baseD = len - ball.w;

  // Determine effective material at this 3D point (handles live portal slicing!)
  float matId = mState.x;
  if (abs(mState.z) > 0.5 && uRingVisible > 0.05) {
    vec3 rq = toRingLocal(p);
    float side = (mState.z < 0.0) ? step(rq.x, 0.0) : step(0.0, rq.x);
    matId = mix(mState.y, mState.x, side);
  }
  if (mState.w > 0.5 || matId < 0.5) return baseD;

  vec3 localN = rotM * (rel / max(0.0001, len));

  if (matId > 2.5) {
    // Material 3: Puffy Quilted Metallic Down-Pillow Ball!
    float puff = quiltedPillowHeight(localN);
    // Physically puffs outward (+0.028) and pinches inward at stitched seams (-0.022)!
    float disp = (puff - 0.42) * 0.048 * (1.0 - mState.w);
    return baseD - disp;
  } else if (matId < 1.5) {
    // Material 1: Cork/Wood ball with physically indented segment grooves & slight band relief!
    float groove = corkGrooveDepth(localN, style);
    float bandShift = smoothstep(0.16, 0.12, abs(localN.y + 0.24)) * (0.007 + style.y * 0.008);
    return baseD + groove * 0.016 - bandShift;
  }

  return baseD;
}

vec3 calcBallNormal(vec3 p, vec4 ball, mat3 rotM, vec4 mState, vec2 style) {
  vec2 e = vec2(0.0024, 0.0);
  return normalize(vec3(
    sdBallDisplaced(p + e.xyy, ball, rotM, mState, style) - sdBallDisplaced(p - e.xyy, ball, rotM, mState, style),
    sdBallDisplaced(p + e.yxy, ball, rotM, mState, style) - sdBallDisplaced(p - e.yxy, ball, rotM, mState, style),
    sdBallDisplaced(p + e.yyx, ball, rotM, mState, style) - sdBallDisplaced(p - e.yyx, ball, rotM, mState, style)
  ));
}

// Procedural bright studio softbox HDRI environment
vec3 studioEnv(vec3 dir) {
  vec3 up = vec3(0.97, 0.97, 0.98);
  vec3 horizon = vec3(0.74, 0.73, 0.72);
  vec3 floorCol = vec3(0.24, 0.23, 0.22);
  vec3 env = dir.y > 0.0
    ? mix(horizon, up, pow(dir.y, 0.52))
    : mix(horizon, floorCol, pow(-dir.y, 0.62));

  float box1 = smoothstep(0.70, 0.91, dot(dir, normalize(vec3(-0.52, 0.68, 0.52))));
  float box2 = smoothstep(0.78, 0.94, dot(dir, normalize(vec3(0.72, 0.34, 0.60))));
  float box3 = smoothstep(0.82, 0.96, dot(dir, normalize(vec3(0.0, -0.45, 0.88))));
  float darkStrip = smoothstep(0.0, 0.24, abs(dir.y + 0.06));

  env *= mix(0.32, 1.0, darkStrip);
  env += vec3(1.22, 1.20, 1.16) * box1 * 0.98;
  env += vec3(0.96, 0.94, 0.92) * box2 * 0.62;
  env += vec3(0.65, 0.64, 0.62) * box3 * 0.35;
  return env;
}

// ---------------------------------------------------------------------------
// Material Shaders
// ---------------------------------------------------------------------------
vec3 shadeCorkWood(vec3 localN, vec3 worldN, vec3 viewDir, float shadow, vec2 style) {
  // Subtle independent rotational drift on the painted middle band ("se mueven un poco diferente")
  float bandDrift = sin(uTime * 1.8 + style.x * 3.0) * 0.14 + style.y * 0.35;
  float cb = cos(bandDrift), sb = sin(bandDrift);
  vec3 bandN = vec3(localN.x * cb - localN.z * sb, localN.y, localN.x * sb + localN.z * cb);

  // High-frequency porous cork micro-bump
  float h0 = fbmCork(localN * 19.0);
  float hx = fbmCork((localN + vec3(0.022, 0.0, 0.0)) * 19.0);
  float hy = fbmCork((localN + vec3(0.0, 0.022, 0.0)) * 19.0);
  float hz = fbmCork((localN + vec3(0.0, 0.0, 0.022)) * 19.0);
  vec3 bumpGrad = vec3(hx - h0, hy - h0, hz - h0);

  // Randomize lacquer color palette per pass (Royal Blue, Forest Green, Crimson, Sunny Ochre)
  float cap = smoothstep(0.45, 0.48, localN.y);
  float band = smoothstep(0.155, 0.125, abs(localN.y + 0.24));
  float paintMask = max(cap, band);

  vec3 cBlue = vec3(0.12, 0.28, 0.78);
  vec3 cRed = vec3(0.76, 0.11, 0.13);
  vec3 cGreen = vec3(0.11, 0.44, 0.18);
  vec3 cGold = vec3(0.95, 0.75, 0.14);

  vec3 capCol = (style.x < 1.0) ? cBlue : (style.x < 2.0 ? cRed : (style.x < 3.0 ? cGreen : cGold));
  vec3 bandCol = (style.x < 1.0) ? cRed : (style.x < 2.0 ? cGold : (style.x < 3.0 ? cRed : cBlue));
  vec3 paintCol = mix(bandCol, capCol, cap);

  // Deep recessed AO inside the separating wooden grooves
  float groove = corkGrooveDepth(localN, style);
  float grooveAO = mix(1.0, 0.28, groove);

  // Subtle lacquer micro-grain on painted band (using slightly shifted bandN)
  float lacquerMicro = noise3(bandN * 36.0) * 0.06;
  vec3 N = normalize(worldN - bumpGrad * mix(2.4, 0.15, paintMask));

  float pores = smoothstep(0.22, 0.78, h0);
  float fine = noise3(localN * 52.0);
  vec3 corkCol = mix(vec3(0.54, 0.37, 0.20), vec3(0.91, 0.75, 0.54), pores);
  corkCol *= mix(0.83, 1.08, fine);

  vec3 albedo = mix(corkCol, paintCol + lacquerMicro, paintMask);

  vec3 lKey = normalize(vec3(-0.55, 0.72, 0.65));
  vec3 lFill = normalize(vec3(0.68, -0.25, 0.55));
  vec3 lBounce = normalize(vec3(0.0, -0.85, 0.35));

  float diffKey = max(dot(N, lKey), 0.0) * shadow;
  float diffFill = max(dot(N, lFill), 0.0);
  float diffBounce = max(dot(N, lBounce), 0.0);

  float ndotv = max(dot(N, viewDir), 0.0);
  float fresnel = pow(1.0 - ndotv, 4.0);
  vec3 envRefl = studioEnv(reflect(-viewDir, N));

  vec3 halfKey = normalize(lKey + viewDir);
  float spec = pow(max(dot(N, halfKey), 0.0), mix(16.0, 76.0, paintMask)) * shadow;
  float hemiAO = mix(0.55, 1.0, clamp(worldN.y * 0.5 + 0.65, 0.0, 1.0));

  vec3 col = albedo * (0.25 * hemiAO + diffKey * 0.84 + diffFill * 0.24 + diffBounce * 0.15);
  col *= grooveAO;
  col += envRefl * mix(0.06, 0.30, paintMask) * (0.35 + 0.65 * fresnel);
  col += vec3(1.0, 0.99, 0.96) * spec * mix(0.14, 0.92, paintMask);
  return col;
}

vec3 shadeCrystalGlass(vec3 localN, vec3 worldN, vec3 rd, vec3 viewDir, vec2 fragUv, float shadow) {
  float ndotv = max(dot(worldN, viewDir), 0.0);
  float fresnel = pow(1.0 - ndotv, 3.0);

  // Real Snell's law refraction with RGB chromatic aberration + spherical lens inversion!
  vec3 refR = refract(rd, worldN, 1.0 / 1.37);
  vec3 refG = refract(rd, worldN, 1.0 / 1.44);
  vec3 refB = refract(rd, worldN, 1.0 / 1.53);

  float lensPower = 0.27;
  vec2 uvR = clamp(fragUv + refR.xy * lensPower + worldN.xy * 0.092, vec2(0.002), vec2(0.998));
  vec2 uvG = clamp(fragUv + refG.xy * lensPower + worldN.xy * 0.084, vec2(0.002), vec2(0.998));
  vec2 uvB = clamp(fragUv + refB.xy * lensPower + worldN.xy * 0.075, vec2(0.002), vec2(0.998));

  vec3 refracted = vec3(
    texture(uBgTex, uvR).r,
    texture(uBgTex, uvG).g,
    texture(uBgTex, uvB).b
  );

  // Subtle fine micro-scratches & tiny glass imperfections catching studio specular light!
  float scratch = microScratches(localN);
  float microDust = smoothstep(0.86, 0.98, noise3(localN * 65.0)) * 0.25;

  vec3 envRefl = studioEnv(reflect(rd, worldN));
  vec3 lKey = normalize(vec3(-0.52, 0.74, 0.65));
  vec3 halfKey = normalize(lKey + viewDir);
  float specMain = pow(max(dot(worldN, halfKey), 0.0), 104.0) * shadow;
  float specScratch = pow(max(dot(worldN, halfKey), 0.0), 14.0) * (scratch * 0.55 + microDust);

  float edgeRim = smoothstep(0.0, 0.36, 1.0 - ndotv);
  vec3 col = mix(refracted, envRefl, 0.14 + fresnel * 0.56);
  col *= mix(1.0, 0.86, edgeRim * 0.68);
  col += vec3(1.0, 0.99, 0.98) * (specMain * 1.32 + specScratch);
  return col;
}

vec3 shadeQuiltedPuffyMetal(vec3 localN, vec3 worldN, vec3 rd, vec3 viewDir, float shadow) {
  // Deep seam ambient occlusion between each puffed metallic pillow!
  float puff = quiltedPillowHeight(localN);
  float seamAO = smoothstep(0.02, 0.36, puff);

  // Micro-woven ripstop nylon / metallic leather sheen grain
  float weave = noise3(localN * 72.0) * 0.055;
  vec3 N = normalize(worldN + vec3(weave - 0.027, (noise3(localN * 58.0 + 4.1) - 0.5) * 0.05, 0.0));

  vec3 reflDir = reflect(rd, N);
  vec3 envRefl = studioEnv(reflDir);

  // Dark pewter-titanium quilted down-jacket metallic palette (matches makemepulse Images 1, 2, 5!)
  vec3 pewterDark = vec3(0.14, 0.14, 0.145);
  vec3 pewterBright = vec3(0.76, 0.75, 0.72);
  float ndotv = max(dot(N, viewDir), 0.0);
  float fresnel = pow(1.0 - ndotv, 2.8);

  vec3 lKey = normalize(vec3(-0.54, 0.72, 0.65));
  vec3 lRim = normalize(vec3(0.70, 0.25, 0.55));
  float diff = max(dot(N, lKey), 0.0) * shadow;
  float specTight = pow(max(dot(N, normalize(lKey + viewDir)), 0.0), 42.0) * shadow;
  float specBroad = pow(max(dot(N, normalize(lKey + viewDir)), 0.0), 10.0) * shadow;
  float specRim = pow(max(dot(N, normalize(lRim + viewDir)), 0.0), 22.0);

  vec3 col = mix(pewterDark, pewterBright, clamp(envRefl.r * 0.72 + diff * 0.35, 0.0, 1.0));
  col *= mix(0.24, 1.04, seamAO);
  col += vec3(1.0, 0.99, 0.96) * (specTight * 0.95 + specBroad * 0.28 + specRim * 0.35);
  col = mix(col, vec3(0.88, 0.87, 0.84), fresnel * 0.32 * seamAO);
  return col;
}

vec3 evaluateMaterial(float matId, int ballIdx, vec3 localN, vec3 worldN, vec3 rd, vec3 viewDir, vec2 fragUv, float shadow, vec2 style) {
  if (matId < 0.5) {
    return (ballIdx == 2) ? vec3(0.078, 0.075, 0.078) : vec3(0.865, 0.858, 0.845);
  } else if (matId < 1.5) {
    return shadeCorkWood(localN, worldN, viewDir, shadow, style);
  } else if (matId < 2.5) {
    return shadeCrystalGlass(localN, worldN, rd, viewDir, fragUv, shadow);
  } else {
    return shadeQuiltedPuffyMetal(localN, worldN, rd, viewDir, shadow);
  }
}

// Raymarch inside a ball's analytical bounding sphere (only ~18 steps -> ultra fast 60fps!)
float marchBall(vec3 ro, vec3 rd, vec4 ball, mat3 rotM, vec4 mState, vec2 style) {
  // Fast analytical path when completely flat or crystal (no silhouette displacement)
  bool hasDisp = (mState.w < 0.5) && (mState.x > 0.5 && (mState.x < 1.5 || mState.x > 2.5 || mState.y > 2.5));
  float boundR = ball.w + (hasDisp ? 0.036 : 0.002);
  vec2 bounds = intersectSphereBounds(ro, rd, ball.xyz, boundR);
  if (bounds.x < 0.0) return -1.0;

  if (!hasDisp) {
    return bounds.x;
  }

  float t = max(0.0, bounds.x);
  float tMax = bounds.y;
  for (int i = 0; i < 20; i++) {
    vec3 p = ro + rd * t;
    float d = sdBallDisplaced(p, ball, rotM, mState, style);
    if (d < 0.0014) return t;
    t += d * 0.82;
    if (t > tMax) break;
  }
  return -1.0;
}

void main() {
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 ndc = vUv * 2.0 - 1.0;
  vec2 pScreen = vec2(ndc.x * aspect, ndc.y);

  vec3 ro = vec3(0.0, 0.0, 3.6);
  vec3 rd = normalize(vec3(pScreen * 0.95, -3.6));

  // 1. Raymarch all 3 solid spheres (bounded analytically -> fast!)
  float tBall = 1e6;
  int hitIdx = -1;
  vec4 hitBall = vec4(0.0);
  vec4 hitMat = vec4(0.0);
  vec2 hitStyle = vec2(0.0);
  mat3 hitRot = mat3(1.0);

  float t0 = marchBall(ro, rd, uBall0, uRot0, uMat0, uStyle0);
  if (t0 > 0.0 && t0 < tBall) { tBall = t0; hitIdx = 0; hitBall = uBall0; hitMat = uMat0; hitStyle = uStyle0; hitRot = uRot0; }

  float t1 = marchBall(ro, rd, uBall1, uRot1, uMat1, uStyle1);
  if (t1 > 0.0 && t1 < tBall) { tBall = t1; hitIdx = 1; hitBall = uBall1; hitMat = uMat1; hitStyle = uStyle1; hitRot = uRot1; }

  float t2 = marchBall(ro, rd, uBall2, uRot2, uMat2, uStyle2);
  if (t2 > 0.0 && t2 < tBall) { tBall = t2; hitIdx = 2; hitBall = uBall2; hitMat = uMat2; hitStyle = uStyle2; hitRot = uRot2; }

  // 2. Raymarch dynamic movable/tiltable 3D black portal ring
  float tRing = 1e6;
  bool hitRing = false;
  if (uRingVisible > 0.01 && length(pScreen * 0.95 - uRingPos.xy) < 0.66) {
    float t = 2.55;
    for (int i = 0; i < 34; i++) {
      vec3 pos = ro + rd * t;
      float d = sdPortalRing(pos);
      if (d < 0.0016) {
        tRing = t;
        hitRing = true;
        break;
      }
      t += d;
      if (t > 4.65) break;
    }
  }

  // Soft studio drop shadow behind 3D balls on the white hero canvas
  if (hitIdx == -1 && !hitRing) {
    float bgShadow = 0.0;
    vec2 sOff = vec2(0.036, -0.056);
    if (uMat0.x > 0.5 && uMat0.w < 0.95) {
      float d = length(pScreen * 0.95 - (uBall0.xy + sOff));
      bgShadow = max(bgShadow, smoothstep(uBall0.w * 1.2, uBall0.w * 0.45, d) * 0.11 * (1.0 - uMat0.w));
    }
    if (uMat1.x > 0.5 && uMat1.w < 0.95) {
      float d = length(pScreen * 0.95 - (uBall1.xy + sOff));
      bgShadow = max(bgShadow, smoothstep(uBall1.w * 1.2, uBall1.w * 0.45, d) * 0.11 * (1.0 - uMat1.w));
    }
    if (uMat2.x > 0.5 && uMat2.w < 0.95) {
      float d = length(pScreen * 0.95 - (uBall2.xy + sOff));
      bgShadow = max(bgShadow, smoothstep(uBall2.w * 1.2, uBall2.w * 0.45, d) * 0.11 * (1.0 - uMat2.w));
    }
    if (bgShadow > 0.004) {
      fragColor = vec4(0.08, 0.08, 0.09, bgShadow);
      return;
    }
    discard;
  }

  // 3. Depth-sorted anodized black portal ring (with subtle brushed aluminum micro-grain!)
  if (hitRing && tRing < tBall) {
    vec3 rPos = ro + rd * tRing;
    vec3 rN = calcRingNormal(rPos);
    float brushed = (noise3(toRingLocal(rPos) * 85.0) - 0.5) * 0.04;
    vec3 lDir = normalize(vec3(-0.55, 0.72, 0.75));
    float diff = max(dot(rN, lDir), 0.0);
    float spec = pow(max(dot(rN, normalize(lDir - rd)), 0.0), 38.0);
    float rim = pow(1.0 - max(dot(rN, -rd), 0.0), 3.0);
    vec3 ringCol = vec3(0.075, 0.075, 0.08) + brushed + vec3(0.19) * diff + vec3(0.40) * spec + vec3(0.08) * rim;
    fragColor = vec4(ringCol, 1.0);
    return;
  }

  // Hit sphere!
  vec3 bPos = ro + rd * tBall;
  vec3 geomN = normalize(bPos - hitBall.xyz);
  vec3 worldN = (hitMat.w < 0.5 && (hitMat.x < 1.5 || hitMat.x > 2.5 || hitMat.y > 2.5) && hitMat.x > 0.5)
    ? calcBallNormal(bPos, hitBall, hitRot, hitMat, hitStyle)
    : geomN;
  vec3 viewDir = -rd;

  float edgeAA = smoothstep(0.0, 0.12, max(dot(geomN, viewDir), 0.0));

  // Analytical soft shadows cast by neighboring spheres AND the movable 3D black portal ring!
  vec3 lKey = normalize(vec3(-0.55, 0.72, 0.65));
  float shadow = 1.0;
  if (hitIdx != 0) shadow *= sphereSoftShadow(bPos, lKey, uBall0.xyz, uBall0.w);
  if (hitIdx != 1) shadow *= sphereSoftShadow(bPos, lKey, uBall1.xyz, uBall1.w);
  if (hitIdx != 2) shadow *= sphereSoftShadow(bPos, lKey, uBall2.xyz, uBall2.w);

  if (uRingVisible > 0.05) {
    float rDist = sdPortalRing(bPos + lKey * 0.09);
    shadow *= smoothstep(-0.02, 0.078, rDist);
  }
  shadow = mix(0.36, 1.0, shadow);

  vec3 localN = hitRot * geomN;
  vec3 col = evaluateMaterial(hitMat.x, hitIdx, localN, worldN, rd, viewDir, vUv, shadow, hitStyle);

  // Live portal slice right along the tilted plane of the movable 3D black ring!
  if (abs(hitMat.z) > 0.5 && uRingVisible > 0.05) {
    vec3 rq = toRingLocal(bPos);
    float side = (hitMat.z < 0.0)
      ? smoothstep(0.015, -0.015, rq.x)
      : smoothstep(-0.015, 0.015, rq.x);
    vec3 colPrev = evaluateMaterial(hitMat.y, hitIdx, localN, worldN, rd, viewDir, vUv, shadow, hitStyle);
    col = mix(colPrev, col, side);
  }

  if (hitMat.w > 0.005) {
    vec3 flatCol = (hitIdx == 2) ? vec3(0.078, 0.075, 0.078) : vec3(0.865, 0.858, 0.845);
    col = mix(col, flatCol, hitMat.w);
  }

  fragColor = vec4(col, edgeAA);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("AboutPortalCanvas shader error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function mat3Identity(): Float32Array {
  return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
}

function rotateMat3(m: Float32Array, ax: number, ay: number) {
  const cx = Math.cos(ax);
  const sx = Math.sin(ax);
  const cy = Math.cos(ay);
  const sy = Math.sin(ay);

  const m0 = m[0], m1 = m[1], m2 = m[2];
  const m3 = m[3], m4 = m[4], m5 = m[5];
  const m6 = m[6], m7 = m[7], m8 = m[8];

  const r0 = cy * m0 + sy * m2;
  const r1 = m1;
  const r2 = -sy * m0 + cy * m2;
  const r3 = cy * m3 + sy * m5;
  const r4 = m4;
  const r5 = -sy * m3 + cy * m5;
  const r6 = cy * m6 + sy * m8;
  const r7 = m7;
  const r8 = -sy * m6 + cy * m8;

  m[0] = r0;
  m[1] = cx * r1 - sx * r2;
  m[2] = sx * r1 + cx * r2;
  m[3] = r3;
  m[4] = cx * r4 - sx * r5;
  m[5] = sx * r4 + cx * r5;
  m[6] = r6;
  m[7] = cx * r7 - sx * r8;
  m[8] = sx * r7 + cx * r8;
}

function paintHeroBackdropTexture(w: number, h: number, lang: "es" | "en"): HTMLCanvasElement {
  const texW = Math.min(1024, Math.max(512, Math.floor(w * 0.75)));
  const texH = Math.max(320, Math.floor((texW / Math.max(1, w)) * h));
  const c = document.createElement("canvas");
  c.width = texW;
  c.height = texH;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, texW, texH);

  const scale = texW / Math.max(1, w);
  const padX = Math.max(20, Math.min(96, w * 0.05)) * scale;
  const titleSize = Math.max(46, Math.min(148, w * 0.095)) * scale;
  const bodySize = Math.max(11, Math.min(14, w * 0.011)) * scale;

  const sansFamily =
    typeof document !== "undefined"
      ? getComputedStyle(document.documentElement).getPropertyValue("--font-dm-sans").trim() || "sans-serif"
      : "sans-serif";
  ctx.fillStyle = "#141314";
  ctx.textBaseline = "middle";
  ctx.font = `400 ${titleSize}px ${sansFamily}, sans-serif`;

  const topWord = lang === "es" ? "descubre" : "discover";
  const bottomWord = lang === "es" ? "quiénes somos." : "who we are.";

  ctx.textAlign = "left";
  ctx.fillText(topWord, padX + texW * 0.04, texH * 0.41);

  ctx.textAlign = "right";
  ctx.fillText(bottomWord, texW - padX - texW * 0.02, texH * 0.59);

  ctx.fillStyle = "#4a494a";
  ctx.font = `400 ${bodySize}px ${sansFamily}, sans-serif`;
  ctx.textAlign = "left";
  const lines1 =
    lang === "es"
      ? ["Somos un estudio creativo y agencia de", "comunicación estratégica en México.", "Creamos marcas que perduran y sorprenden."]
      : ["We are a creative studio and strategic", "communication agency in Mexico.", "Building brands that last and surprise."];
  lines1.forEach((line, idx) => {
    ctx.fillText(line, texW * 0.54, texH * 0.37 + idx * bodySize * 1.55);
  });

  const lines2 =
    lang === "es"
      ? ["No hacemos diseño por moda ni ruido.", "Un equipo ágil con criterio real", "destaca por encima del resto."]
      : ["This isn't art-for-art's sake.", "A talented, agile team with sharp", "taste stands above the noise."];
  lines2.forEach((line, idx) => {
    ctx.fillText(line, padX + texW * 0.04, texH * 0.56 + idx * bodySize * 1.55);
  });

  return c;
}

interface BallBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  homeX: number;
  homeY: number;
  bobPhase: number;
  rot: Float32Array;
  mat: number;      // 0=flat, 1=cork/wood, 2=crystal, 3=quilted puffy metal
  prevMat: number;
  sliceDir: number; // -1 R->L, +1 L->R, 0 none
  flatReset: number;
  lastSideX: number;
  portalCooldown: number;
  styleVariant: number; // 0..3 random color combo for cork/wood
  bandExcite: number;   // subtle band separation excitement when moving/colliding
}

export default function AboutPortalCanvas({ className = "", onActiveChange }: AboutPortalCanvasProps) {
  const { lang } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragLabelRef = useRef<HTMLDivElement | null>(null);
  const [isPortalActive, setIsPortalActive] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const onActiveChangeRef = useRef(onActiveChange);
  const langRef = useRef(lang);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    onActiveChangeRef.current = onActiveChange;
  }, [onActiveChange]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    // Completely disable heavy WebGL2 raytracer on mobile (< 768px) to save battery & GPU!
    if (!isDesktop) return;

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

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: "high-performance",
      premultipliedAlpha: true,
    });
    if (!gl) {
      observer.disconnect();
      return;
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
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("AboutPortalCanvas link error:", gl.getProgramInfoLog(program));
      observer.disconnect();
      return;
    }

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const bgTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, bgTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const uResLoc = gl.getUniformLocation(program, "uResolution");
    const uTimeLoc = gl.getUniformLocation(program, "uTime");
    const uRingPosLoc = gl.getUniformLocation(program, "uRingPos");
    const uRingVisLoc = gl.getUniformLocation(program, "uRingVisible");
    const uBall0Loc = gl.getUniformLocation(program, "uBall0");
    const uBall1Loc = gl.getUniformLocation(program, "uBall1");
    const uBall2Loc = gl.getUniformLocation(program, "uBall2");
    const uMat0Loc = gl.getUniformLocation(program, "uMat0");
    const uMat1Loc = gl.getUniformLocation(program, "uMat1");
    const uMat2Loc = gl.getUniformLocation(program, "uMat2");
    const uStyle0Loc = gl.getUniformLocation(program, "uStyle0");
    const uStyle1Loc = gl.getUniformLocation(program, "uStyle1");
    const uStyle2Loc = gl.getUniformLocation(program, "uStyle2");
    const uRot0Loc = gl.getUniformLocation(program, "uRot0");
    const uRot1Loc = gl.getUniformLocation(program, "uRot1");
    const uRot2Loc = gl.getUniformLocation(program, "uRot2");

    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let width = 1;
    let height = 1;
    let aspect = 1.6;
    let dpr = 1;
    let initialized = false;
    let lastUploadedLang = langRef.current;

    const uploadBackdrop = () => {
      if (!bgTex) return;
      const snap = paintHeroBackdropTexture(width, height, langRef.current);
      gl.bindTexture(gl.TEXTURE_2D, bgTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, snap);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      lastUploadedLang = langRef.current;
    };

    const balls: BallBody[] = [
      {
        x: -0.22, y: 0.02, vx: 0, vy: 0, r: 0.23, homeX: -0.22, homeY: 0.02,
        bobPhase: 0.0, rot: mat3Identity(), mat: 0, prevMat: 0, sliceDir: 0, flatReset: 0,
        lastSideX: -1, portalCooldown: 0, styleVariant: 0, bandExcite: 0,
      },
      {
        x: 0.36, y: 0.02, vx: 0, vy: 0, r: 0.23, homeX: 0.36, homeY: 0.02,
        bobPhase: 2.1, rot: mat3Identity(), mat: 0, prevMat: 0, sliceDir: 0, flatReset: 0,
        lastSideX: 1, portalCooldown: 0, styleVariant: 1, bandExcite: 0,
      },
      {
        x: 1.48, y: 0.0, vx: 0, vy: 0, r: 0.23, homeX: 1.48, homeY: 0.0,
        bobPhase: 4.2, rot: mat3Identity(), mat: 0, prevMat: 0, sliceDir: 0, flatReset: 0,
        lastSideX: 1, portalCooldown: 0, styleVariant: 2, bandExcite: 0,
      },
    ];
    rotateMat3(balls[0].rot, 0.35, -0.4);
    rotateMat3(balls[1].rot, -0.25, 0.55);
    rotateMat3(balls[2].rot, 0.2, 0.3);

    // Movable, tiltable 3D black portal ring state (enters & exits elegantly to the LEFT!)
    const ring = {
      x: -2.4,
      y: 0.0,
      vx: 0.0,
      vy: 0.0,
      yawY: 0.42,
      yawVel: 0.0,
      tiltZ: 0.0,
      tiltVel: 0.0,
      active: false, // true -> glides to center (0,0); false -> slides cleanly off to the LEFT!
      visible: 0.0,
    };

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      const nw = Math.max(1, Math.floor(rect.width));
      const nh = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (nw !== width || nh !== height) {
        width = nw;
        height = nh;
        aspect = width / Math.max(1, height);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);

        const isMobile = width < 640;
        const rBase = isMobile ? 0.19 : 0.235;
        balls[0].r = rBase;
        balls[1].r = rBase;
        balls[2].r = rBase;

        balls[0].homeX = isMobile ? -aspect * 0.26 : -0.22;
        balls[0].homeY = 0.02;
        balls[1].homeX = isMobile ? aspect * 0.24 : 0.36;
        balls[1].homeY = 0.02;
        balls[2].homeX = aspect * 0.94;
        balls[2].homeY = 0.0;

        if (!initialized) {
          for (let i = 0; i < 3; i++) {
            balls[i].x = balls[i].homeX;
            balls[i].y = balls[i].homeY;
            balls[i].lastSideX = balls[i].x >= 0 ? 1 : -1;
          }
          ring.x = -aspect - 0.72;
          initialized = true;
        }
        uploadBackdrop();
      } else if (lastUploadedLang !== langRef.current) {
        uploadBackdrop();
      }
    };

    syncSize();

    const screenToWorld = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -(((clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
      return { x: nx * aspect * 0.95, y: ny * 0.95 };
    };

    const worldToScreenPx = (wx: number, wy: number) => {
      const nx = wx / (aspect * 0.95);
      const ny = wy / 0.95;
      return {
        x: (nx * 0.5 + 0.5) * width,
        y: (-ny * 0.5 + 0.5) * height,
      };
    };

    let draggedIdx = -1;
    let dragOffX = 0;
    let dragOffY = 0;
    let isReturningHome = false;
    let returnElapsed = 0;
    let releaseTimer = 0;
    let lastMoveTime = 0;
    let activeNotified = false;

    const setPortalVisualActive = (active: boolean) => {
      if (activeNotified === active) return;
      activeNotified = active;
      setIsPortalActive(active);
      onActiveChangeRef.current?.(active);
    };

    // ONLY the black sphere (balls[2] — "ARRÁSTRAME") is draggable; gray spheres react via solid collisions!
    const findHitBlackBall = (wx: number, wy: number): number => {
      const b = balls[2];
      return Math.hypot(wx - b.x, wy - b.y) <= b.r * 1.18 ? 2 : -1;
    };

    // Truly RANDOM material picker (no predictable pattern: Cork/Wood, Refractive Crystal, Quilted Puffy Metal!)
    const pickRandomMaterial = (currentMat: number): number => {
      const pool = [1, 2, 3].filter((m) => m !== currentMat);
      return pool[Math.floor(Math.random() * pool.length)];
    };

    const onPointerDown = (e: PointerEvent) => {
      const wPos = screenToWorld(e.clientX, e.clientY);
      const hit = findHitBlackBall(wPos.x, wPos.y);
      if (hit === -1) return;

      draggedIdx = hit;
      dragOffX = balls[hit].x - wPos.x;
      dragOffY = balls[hit].y - wPos.y;
      balls[hit].vx = 0;
      balls[hit].vy = 0;
      // Clear flatReset on ALL 3 balls so none ever stay washed-out / translucent!
      for (let k = 0; k < balls.length; k++) {
        balls[k].flatReset = 0;
      }
      lastMoveTime = performance.now();

      isReturningHome = false;
      returnElapsed = 0;
      releaseTimer = 0;
      if (!ring.active) {
        // Give the ring a lively swift entry from the left with subtle initial rock
        ring.vx = 2.6;
        ring.tiltVel = -0.55;
      }
      ring.active = true;
      ring.visible = 1.0;
      setPortalVisualActive(true);

      canvas.style.cursor = "grabbing";
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const wPos = screenToWorld(e.clientX, e.clientY);

      if (draggedIdx !== -1) {
        const b = balls[draggedIdx];
        const now = performance.now();
        const dtMove = Math.max(0.008, (now - lastMoveTime) * 0.001);
        const nextX = wPos.x + dragOffX;
        const nextY = wPos.y + dragOffY;

        b.vx = Math.max(-4.2, Math.min(4.2, ((nextX - b.x) / dtMove) * 0.52));
        b.vy = Math.max(-4.2, Math.min(4.2, ((nextY - b.y) / dtMove) * 0.52));

        // Clamp per-frame rotation step so holding against the ring NEVER spins wildly!
        const stepX = Math.max(-0.075, Math.min(0.075, nextX - b.x));
        const stepY = Math.max(-0.075, Math.min(0.075, nextY - b.y));
        b.x = nextX;
        b.y = nextY;
        b.bandExcite = Math.min(1, b.bandExcite + Math.hypot(stepX, stepY) * 2.0);

        rotateMat3(b.rot, -stepY * 3.2, stepX * 3.2);
        lastMoveTime = now;
      } else if (e.pointerType !== "touch") {
        const hit = findHitBlackBall(wPos.x, wPos.y);
        canvas.style.cursor = hit !== -1 ? "grab" : "default";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggedIdx === -1) return;
      const b = balls[draggedIdx];
      b.vx = Math.max(-3.2, Math.min(3.2, b.vx));
      b.vy = Math.max(-3.2, Math.min(3.2, b.vy));
      draggedIdx = -1;
      // Wait 1 full second after releasing before smoothly gliding everything home
      releaseTimer = 1.0;
      canvas.style.cursor = "grab";
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    };

    const onTouchMovePreventScroll = (e: TouchEvent) => {
      if (draggedIdx !== -1) {
        e.preventDefault();
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("touchmove", onTouchMovePreventScroll, { passive: false });
    window.addEventListener("resize", syncSize, { passive: true });

    let rafId = 0;
    const startTime = performance.now();
    let lastTime = startTime;

    const RING_MAJOR_R = 0.44;
    const RING_RIM_R = 0.062; // Generous solid rim barrier so fast balls NEVER clip through the ring!

    const frame = (now: number) => {
      rafId = requestAnimationFrame(frame);
      if (!isVisible) {
        lastTime = now;
        return;
      }

      syncSize();
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTime) * 0.001));
      lastTime = now;
      const elapsed = prefersReducedMotion ? 0 : (now - startTime) * 0.001;

      // Release countdown -> slide the 3D ring elegantly OUT TO THE LEFT & return balls to quiet 2D behind text!
      if (draggedIdx === -1 && releaseTimer > 0) {
        releaseTimer -= dt;
        if (releaseTimer <= 0) {
          releaseTimer = 0;
          ring.active = false;
          isReturningHome = true;
          returnElapsed = 0;
        }
      }

      // 4 crisp physics sub-steps per frame so fast drags & collisions NEVER tunnel through the solid ring!
      const SUB_STEPS = 4;
      const subDt = dt / SUB_STEPS;

      for (let step = 0; step < SUB_STEPS; step++) {
        // 1. Update Movable & Fluidly Rocking 3D Portal Ring spring physics
        const offscreenLeftX = -aspect - 0.78;
        const targetRingX = ring.active ? 0.0 : offscreenLeftX;
        const targetRingY = 0.0;
        const targetYaw = ring.active ? 0.42 + Math.sin(elapsed * 0.9) * 0.04 : 0.12;
        const targetTiltZ = ring.active ? Math.sin(elapsed * 0.75) * 0.025 : 0.0;

        const posK = ring.active ? 34.0 : 18.0;
        const posDamp = Math.pow(ring.active ? 0.04 : 0.08, subDt);
        ring.vx = (ring.vx + (targetRingX - ring.x) * posK * subDt) * posDamp;
        ring.vy = (ring.vy + (targetRingY - ring.y) * posK * subDt) * posDamp;
        ring.x += ring.vx * subDt;
        ring.y += ring.vy * subDt;

        if (ring.active && ring.x > -0.35) {
          ring.x = Math.max(-0.22, Math.min(0.22, ring.x));
          ring.y = Math.max(-0.16, Math.min(0.16, ring.y));
        }

        const rotDamp = Math.pow(0.06, subDt);
        ring.tiltVel = (ring.tiltVel + (targetTiltZ - ring.tiltZ) * 16.0 * subDt) * rotDamp;
        ring.tiltZ = Math.max(-0.55, Math.min(0.55, ring.tiltZ + ring.tiltVel * subDt));

        ring.yawVel = (ring.yawVel + (targetYaw - ring.yawY) * 14.0 * subDt) * rotDamp;
        ring.yawY = Math.max(-0.85, Math.min(1.05, ring.yawY + ring.yawVel * subDt));

        if (!ring.active && ring.x < -aspect - 0.42) {
          ring.visible = 0.0;
        } else if (ring.active) {
          ring.visible = 1.0;
        }

        const boundX = aspect * 0.92;
        const boundY = 0.88;
        let allHomeSettled = true;

        // 2. Update balls: magnetic follow while dragging black ball, solid rim collisions, or silky home return
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          b.bandExcite *= Math.pow(0.18, subDt);
          if (b.portalCooldown > 0) b.portalCooldown = Math.max(0, b.portalCooldown - subDt);

          if (isReturningHome && i !== draggedIdx) {
            const dxH = b.homeX - b.x;
            const dyH = b.homeY - b.y;
            const hDamp = Math.pow(0.05, subDt);
            b.vx = (b.vx + dxH * 28.0 * subDt) * hDamp;
            b.vy = (b.vy + dyH * 28.0 * subDt) * hDamp;
            b.x += b.vx * subDt;
            b.y += b.vy * subDt;
            b.sliceDir = 0;
            b.flatReset = Math.min(1, b.flatReset + subDt * 1.45);

            const rxStep = Math.max(-0.025, Math.min(0.025, b.vx * subDt));
            const ryStep = Math.max(-0.025, Math.min(0.025, b.vy * subDt));
            rotateMat3(b.rot, -ryStep * 2.2, rxStep * 2.2);

            if (Math.hypot(dxH, dyH) > 0.02 || b.flatReset < 0.96) {
              allHomeSettled = false;
            } else {
              b.x = b.homeX;
              b.y = b.homeY;
              b.vx = 0;
              b.vy = 0;
              b.mat = 0;
              b.prevMat = 0;
              b.flatReset = 0;
              b.lastSideX = b.x >= 0 ? 1 : -1;
            }
            continue;
          }

          allHomeSettled = false;

          if (i !== draggedIdx) {
            // While dragging the black ball (balls[2]), the 2 gray balls magnetically trail/follow with clean spacing!
            if (draggedIdx === 2 && i < 2) {
              const leader = balls[2];
              // Distinct trailing offsets behind/around the black ball so they move as a graceful trio
              const trailAngle = i === 0 ? Math.PI * 0.82 : -Math.PI * 0.72;
              const desiredDist = b.r * 2.75;
              const goalX = leader.x + Math.cos(trailAngle) * desiredDist;
              const goalY = leader.y + Math.sin(trailAngle) * desiredDist * 0.65;
              const dxL = goalX - b.x;
              const dyL = goalY - b.y;
              b.vx += dxL * 5.6 * subDt;
              b.vy += dyL * 5.6 * subDt;
            }

            b.x += b.vx * subDt;
            b.y += b.vy * subDt;

            const damp = Math.pow(0.16, subDt);
            b.vx *= damp;
            b.vy *= damp;
            if (Math.hypot(b.vx, b.vy) < 0.004) {
              b.vx = 0;
              b.vy = 0;
            }

            if (b.vx !== 0 || b.vy !== 0) {
              const rxStep = Math.max(-0.04, Math.min(0.04, b.vx * subDt));
              const ryStep = Math.max(-0.04, Math.min(0.04, b.vy * subDt));
              rotateMat3(b.rot, -ryStep * 3.4, rxStep * 3.4);
            }

            if (Math.hypot(b.vx, b.vy) < 0.06 && !prefersReducedMotion && draggedIdx === -1) {
              b.y += Math.sin(elapsed * 1.45 + b.bobPhase) * 0.00018;
            }

            const rightLimit = i === 2 && !activeNotified ? aspect * 0.96 : boundX - b.r;
            const leftLimit = -boundX + b.r;
            const topLimit = boundY - b.r;
            const bottomLimit = -boundY + b.r;

            if (b.x < leftLimit) {
              b.x = leftLimit;
              b.vx = Math.abs(b.vx) * 0.72;
            } else if (b.x > rightLimit) {
              b.x = rightLimit;
              b.vx = -Math.abs(b.vx) * 0.72;
            }
            if (b.y > topLimit) {
              b.y = topLimit;
              b.vy = -Math.abs(b.vy) * 0.72;
            } else if (b.y < bottomLimit) {
              b.y = bottomLimit;
              b.vy = Math.abs(b.vy) * 0.72;
            }
          }

          // SOLID MOVABLE & TILTABLE 3D RING COLLISION (continuous top/bottom solid arc checks — ZERO tunneling!)
          if (ring.active && Math.abs(ring.x) < 0.85) {
            const cosZ = Math.cos(ring.tiltZ);
            const sinZ = Math.sin(ring.tiltZ);

            // Check 3 points across the top solid rim arc & 3 across the bottom solid rim arc
            const arcSamples = [-0.14, 0, 0.14];
            for (let rimSign = -1; rimSign <= 1; rimSign += 2) {
              for (let sIdx = 0; sIdx < arcSamples.length; sIdx++) {
                const localRimX = arcSamples[sIdx];
                const localRimY = rimSign * RING_MAJOR_R;
                const rimX = ring.x + localRimX * cosZ - localRimY * sinZ;
                const rimY = ring.y + localRimX * sinZ + localRimY * cosZ;
                const dx = b.x - rimX;
                const dy = b.y - rimY;
                const minRimDist = b.r + RING_RIM_R;
                const d2 = dx * dx + dy * dy;

                if (d2 < minRimDist * minRimDist && d2 > 0.00001) {
                  const dist = Math.sqrt(d2);
                  const nx = dx / dist;
                  const ny = dy / dist;
                  const overlap = minRimDist - dist;

                  const pushRingRatio = i === draggedIdx ? 0.28 : 0.18;
                  b.x += nx * overlap * (1 - pushRingRatio);
                  b.y += ny * overlap * (1 - pushRingRatio);

                  ring.x = Math.max(-0.22, Math.min(0.22, ring.x - nx * overlap * pushRingRatio));
                  ring.y = Math.max(-0.16, Math.min(0.16, ring.y - ny * overlap * pushRingRatio));
                  ring.vx -= nx * 0.25 * pushRingRatio;
                  ring.vy -= ny * 0.25 * pushRingRatio;

                  const torque = -rimSign * (nx * cosZ + ny * sinZ) * (Math.hypot(b.vx, b.vy) * 0.28 + 0.85);
                  ring.tiltVel = Math.max(-2.6, Math.min(2.6, ring.tiltVel + torque * 0.16));
                  ring.yawVel = Math.max(-2.2, Math.min(2.2, ring.yawVel + nx * 0.16));

                  const vn = b.vx * nx + b.vy * ny;
                  if (vn < 0 && i !== draggedIdx) {
                    b.vx -= 1.62 * vn * nx;
                    b.vy -= 1.62 * vn * ny;
                  }
                  b.bandExcite = Math.min(1, b.bandExcite + 0.3);
                }
              }
            }

            // Portal crossing check strictly through the open center hole!
            const relX = b.x - ring.x;
            const relY = b.y - ring.y;
            const localX = relX * cosZ + relY * sinZ;
            const localY = -relX * sinZ + relY * cosZ;

            const curSideX = localX >= 0 ? 1 : -1;
            const insideHoleY = Math.abs(localY) < RING_MAJOR_R - b.r * 0.18;
            const touchingPortalPlane = Math.abs(localX) < b.r * 0.90 && insideHoleY;

            if (curSideX !== b.lastSideX && Math.abs(localX) > 0.025) {
              if (insideHoleY && b.portalCooldown <= 0) {
                b.prevMat = b.mat;
                b.mat = pickRandomMaterial(b.mat);
                b.styleVariant = Math.floor(Math.random() * 4);
                b.bandExcite = 0.95;
                b.sliceDir = curSideX < 0 ? -1 : 1;
                b.portalCooldown = 0.40;
                ring.yawVel += curSideX * 0.42;
              }
              b.lastSideX = curSideX;
            }

            if (!touchingPortalPlane) {
              b.sliceDir = 0;
            }
          } else {
            b.sliceDir = 0;
            b.lastSideX = b.x - ring.x >= 0 ? 1 : -1;
          }
        }

        // Solid Rigid-Body Sphere-to-Sphere Elastic Collisions
        if (!isReturningHome) {
          for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
              const a = balls[i];
              const b = balls[j];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const minDist = a.r + b.r + 0.012;
              const d2 = dx * dx + dy * dy;

              if (d2 < minDist * minDist && d2 > 0.00001) {
                const dist = Math.sqrt(d2);
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = minDist - dist;

                if (i === draggedIdx) {
                  b.x += nx * overlap;
                  b.y += ny * overlap;
                  b.vx = a.vx * 0.9 + nx * 1.15;
                  b.vy = a.vy * 0.9 + ny * 1.15;
                } else if (j === draggedIdx) {
                  a.x -= nx * overlap;
                  a.y -= ny * overlap;
                  a.vx = b.vx * 0.9 - nx * 1.15;
                  a.vy = b.vy * 0.9 - ny * 1.15;
                } else {
                  a.x -= nx * overlap * 0.5;
                  a.y -= ny * overlap * 0.5;
                  b.x += nx * overlap * 0.5;
                  b.y += ny * overlap * 0.5;

                  const rvx = b.vx - a.vx;
                  const rvy = b.vy - a.vy;
                  const vn = rvx * nx + rvy * ny;
                  if (vn < 0) {
                    const restitution = 0.85;
                    const imp = -(1 + restitution) * vn * 0.5;
                    a.vx -= imp * nx;
                    a.vy -= imp * ny;
                    b.vx += imp * nx;
                    b.vy += imp * ny;
                  }
                }
                a.bandExcite = Math.min(1, a.bandExcite + 0.35);
                b.bandExcite = Math.min(1, b.bandExcite + 0.35);
              }
            }
          }
        }

        // Guaranteed reset back BEHIND the hero text (z-[5]) once returned or after 1.15s safety timer!
        if (isReturningHome) {
          returnElapsed += subDt;
          if ((allHomeSettled && ring.visible === 0) || returnElapsed > 1.15) {
            for (let k = 0; k < balls.length; k++) {
              balls[k].x = balls[k].homeX;
              balls[k].y = balls[k].homeY;
              balls[k].vx = 0;
              balls[k].vy = 0;
              balls[k].mat = 0;
              balls[k].prevMat = 0;
              balls[k].sliceDir = 0;
              balls[k].flatReset = 0;
              balls[k].lastSideX = balls[k].x >= 0 ? 1 : -1;
            }
            ring.x = -aspect - 0.78;
            ring.y = 0;
            ring.vx = 0;
            ring.vy = 0;
            ring.visible = 0;
            isReturningHome = false;
            setPortalVisualActive(false);
            break;
          }
        }
      }

      if (dragLabelRef.current) {
        const pos = worldToScreenPx(balls[2].x, balls[2].y);
        const labelX = Math.min(width - 46, pos.x);
        dragLabelRef.current.style.transform = `translate3d(${labelX.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }

      // 4. Single WebGL2 GPU draw call!
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, bgTex);

      gl.uniform2f(uResLoc, width, height);
      gl.uniform1f(uTimeLoc, elapsed);
      gl.uniform4f(uRingPosLoc, ring.x, ring.y, ring.yawY, ring.tiltZ);
      gl.uniform1f(uRingVisLoc, ring.visible);

      gl.uniform4f(uBall0Loc, balls[0].x, balls[0].y, 0, balls[0].r);
      gl.uniform4f(uBall1Loc, balls[1].x, balls[1].y, 0, balls[1].r);
      gl.uniform4f(uBall2Loc, balls[2].x, balls[2].y, 0, balls[2].r);

      gl.uniform4f(uMat0Loc, balls[0].mat, balls[0].prevMat, balls[0].sliceDir, balls[0].flatReset);
      gl.uniform4f(uMat1Loc, balls[1].mat, balls[1].prevMat, balls[1].sliceDir, balls[1].flatReset);
      gl.uniform4f(uMat2Loc, balls[2].mat, balls[2].prevMat, balls[2].sliceDir, balls[2].flatReset);

      gl.uniform2f(uStyle0Loc, balls[0].styleVariant, balls[0].bandExcite);
      gl.uniform2f(uStyle1Loc, balls[1].styleVariant, balls[1].bandExcite);
      gl.uniform2f(uStyle2Loc, balls[2].styleVariant, balls[2].bandExcite);

      gl.uniformMatrix3fv(uRot0Loc, false, balls[0].rot);
      gl.uniformMatrix3fv(uRot1Loc, false, balls[1].rot);
      gl.uniformMatrix3fv(uRot2Loc, false, balls[2].rot);

      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("touchmove", onTouchMovePreventScroll);
      window.removeEventListener("resize", syncSize);
      gl.deleteTexture(bgTex);
      gl.deleteBuffer(quadBuf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [isDesktop]);

  if (!isDesktop) {
    // Lightweight, zero-GPU decorative flat circles behind the hero title on mobile
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden ${className}`}
      >
        <div className="h-[190px] w-[190px] rounded-full bg-[#e6e4df] -translate-x-8 translate-y-2" />
        <div className="h-[190px] w-[190px] rounded-full bg-[#dedbd4] translate-x-6 -translate-y-2" />
      </div>
    );
  }

  return (
    <div className={`absolute inset-0 select-none ${className}`}>
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label={
          lang === "es"
            ? "Esferas sólidas 3D — arrástralas a través del aro móvil para transformarlas aleatoriamente en madera, cristal rayado y metal acolchado"
            : "Solid 3D spheres — drag them through the movable ring to randomly transform into wood, scratched crystal, and quilted metal"
        }
      />

      <div
        ref={dragLabelRef}
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 top-0 z-20 transition-opacity duration-400 ${
          isPortalActive ? "opacity-0" : "opacity-100"
        }`}
      >
        <span className="font-mono text-[9px] sm:text-[10px] tracking-[0.18em] uppercase text-white underline underline-offset-4 decoration-white/60 whitespace-nowrap">
          {lang === "es" ? "ARRÁSTRAME" : "DRAG ME"}
        </span>
      </div>
    </div>
  );
}
