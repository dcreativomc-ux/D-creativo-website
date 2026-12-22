"use client";

import React, { useEffect, useRef, useState } from "react";
import HeroThinkerWebGL from "./HeroThinkerWebGL";
import AsciiCanvas from "./AsciiCanvas";
import ClientLogos from "./ClientLogos";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";

const BRAND_LETTERS = Array.from("D-CREATIVO");
const SCRAMBLE_GLYPHS = "✦✱❖◇⚹+×/01DCRTVO";

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export default function HeroSection() {
  const { isLoading } = usePreloader();
  const { lang } = useLanguage();
  const [, setHasRevealed] = useState(false);

  // Scroll & bulb refs (zero React re-renders per frame -> locked 60-120fps)
  const runwayRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef(0);
  const bulbAnchorRef = useRef({ cx: 0, cy: 0, r: 64 });
  const bulbOnRef = useRef(true);
  const hasRevealedRef = useRef(false);
  const introStartRef = useRef<number | null>(null);

  // Direct DOM animation refs
  const stickyStageRef = useRef<HTMLDivElement | null>(null);
  const brandContainerRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const centerHeroRef = useRef<HTMLDivElement | null>(null);
  const centerLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);
  const crosshairsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const originalThinkerWrapRef = useRef<HTMLDivElement | null>(null);
  const act2FooterRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        const revealed = !isLoading;
        setHasRevealed(revealed);
        hasRevealedRef.current = revealed;
        if (revealed && introStartRef.current === null) {
          introStartRef.current = performance.now();
        }
      },
      isLoading ? 0 : 80
    );
    return () => clearTimeout(timer);
  }, [isLoading]);

  useEffect(() => {
    let rafId = 0;
    let smoothScroll = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);

      // 1. Normalized scroll progress across sticky runway
      let rawScroll = 0;
      const el = runwayRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        rawScroll = Math.max(0, Math.min(1.4, -rect.top / scrollable));
      }

      smoothScroll += (rawScroll - smoothScroll) * 0.092;
      if (Math.abs(rawScroll - smoothScroll) < 0.0004) {
        smoothScroll = rawScroll;
      }
      scrollProgressRef.current = smoothScroll;

      // Once scrolled past 0.96, disable pointer events so incoming cards stay 100% interactive
      const stageActive = smoothScroll < 0.96;
      if (stickyStageRef.current) {
        stickyStageRef.current.style.pointerEvents = stageActive ? "auto" : "none";
      }

      // Brief initial materialization right after preloader (~0.6s)
      if (hasRevealedRef.current && introStartRef.current === null) {
        introStartRef.current = now;
      }
      const introSec =
        hasRevealedRef.current && introStartRef.current !== null
          ? Math.max(0, (now - introStartRef.current) / 1000)
          : 0;
      const introAlpha = smoothstep(0.0, 0.45, introSec);

      const exitFade = 1 - smoothstep(0.68, 0.96, smoothScroll);

      // 2. Architectural crosshair `+` reticle row
      for (let i = 0; i < 5; i++) {
        const ch = crosshairsRef.current[i];
        if (!ch) continue;
        const rot = smoothScroll * (i % 2 === 0 ? 110 : -110);
        const opacity = introAlpha * (0.34 - smoothScroll * 0.1) * exitFade;
        ch.style.transform = `rotate(${rot.toFixed(1)}deg)`;
        ch.style.opacity = opacity.toFixed(3);
      }

      // 3. MONUMENTAL D-CREATIVO CHOREOGRAPHY (100% scroll-driven & reversible!):
      //    - scroll = 0.00: Centered HUGE right in the middle of the Hero with generous side margins
      //    - scroll 0.00 -> 0.22: Glides smoothly from center DOWN to its bottom anchor
      //    - scroll 0.23 -> 0.44: Letters scramble into Thinker ASCII glyphs & disperse into particles!
      const moveDownT = smoothstep(0.0, 0.22, smoothScroll);
      const isDesktop = window.innerWidth >= 768;
      const centerLiftVh = isDesktop ? -34 : -30;
      const currentYVh = (1 - moveDownT) * centerLiftVh;
      const currentScale = 1 + (1 - moveDownT) * 0.04;

      if (brandContainerRef.current) {
        brandContainerRef.current.style.transform = `translate3d(0, ${currentYVh.toFixed(2)}vh, 0) scale(${currentScale.toFixed(4)})`;
        brandContainerRef.current.style.opacity = introAlpha.toFixed(3);
      }

      const len = BRAND_LETTERS.length;
      const centerIdx = (len - 1) * 0.5;
      for (let i = 0; i < len; i++) {
        const span = letterRefs.current[i];
        if (!span) continue;

        const distFromCenter = Math.abs(i - centerIdx) / centerIdx;

        // Brief electric ASCII materialization on initial load
        const introScramble =
          introSec > 0.02 &&
          introSec < 0.32 + distFromCenter * 0.18 &&
          smoothScroll < 0.02;

        // Scroll-driven dissolve into ASCII particles (0.23 -> 0.43)
        const localStart = 0.23 + distFromCenter * 0.08;
        const localEnd = Math.min(0.44, localStart + 0.16);
        const lt = smoothstep(localStart, localEnd, smoothScroll);
        const eased = lt * lt * (3 - 2 * lt);

        const spreadX = (i - centerIdx) * eased * 32;
        const liftY = -eased * (110 + (i % 3) * 32);
        const scale = 1 - eased * 0.28;
        const rotX = eased * 58;
        const opacity = Math.max(0, 1 - eased * 1.18);

        span.style.transform = `perspective(920px) translate3d(${spreadX.toFixed(2)}px, ${liftY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        span.style.opacity = opacity.toFixed(3);

        if (introScramble || (lt > 0.14 && lt < 0.84)) {
          const gIdx = Math.abs(Math.floor(now * 0.026 + i * 5)) % SCRAMBLE_GLYPHS.length;
          const nextChar = SCRAMBLE_GLYPHS[gIdx];
          if (span.textContent !== nextChar) span.textContent = nextChar;
        } else {
          const orig = BRAND_LETTERS[i];
          if (span.textContent !== orig) span.textContent = orig;
        }
      }

      // 4. CENTER "QUÉ SOMOS" MANIFESTO (appears as D-CREATIVO glides down, then EVERY LETTER transforms into ASCII particles!)
      //    - Enters smoothly: 0.08 -> 0.22
      //    - Holds crisp in center: 0.22 -> 0.28
      //    - Letter-by-letter ASCII scramble + particle scatter: 0.28 -> 0.44 (100% reversible!)
      const whoIn = smoothstep(0.08, 0.22, smoothScroll);
      const whoOutContainer = smoothstep(0.38, 0.46, smoothScroll);
      const whoVis = whoIn * (1 - whoOutContainer);

      if (centerHeroRef.current) {
        const containerY = (1 - whoIn) * 32;
        const containerScale = 0.96 + whoIn * 0.04;
        centerHeroRef.current.style.opacity = whoVis.toFixed(3);
        centerHeroRef.current.style.transform = `translate3d(0, ${containerY.toFixed(2)}px, 0) scale(${containerScale.toFixed(4)})`;
      }

      // Per-character particle morph for the center "qué somos" text
      const charSpans = centerLineRefs.current;
      const totalChars = charSpans.length;
      const charMid = Math.max(1, (totalChars - 1) * 0.5);
      for (let i = 0; i < totalChars; i++) {
        const ch = charSpans[i];
        if (!ch) continue;
        const origChar = ch.dataset.char ?? "";
        if (origChar === " ") continue;

        const distNorm = Math.abs(i - charMid) / charMid;
        // Deterministic pseudo-random spread per character so particles burst organically
        const seed = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
        const r = seed - Math.floor(seed);
        const seed2 = Math.sin(i * 41.123 + 19.713) * 24634.6345;
        const r2 = seed2 - Math.floor(seed2);

        const localStart = 0.27 + distNorm * 0.06 + r * 0.03;
        const localEnd = Math.min(0.45, localStart + 0.13);
        const lt = smoothstep(localStart, localEnd, smoothScroll);
        const eased = lt * lt * (3 - 2 * lt);

        const dirX = i < charMid ? -1 : 1;
        const spreadX = dirX * (18 + r * 52) * eased + (r2 - 0.5) * 28 * eased;
        const liftY = -(48 + r2 * 96) * eased;
        const rotZ = (r - 0.5) * 48 * eased;
        const rotX = eased * 62;
        const scale = 1 - eased * 0.35;
        const opacity = Math.max(0, 1 - eased * 1.18);

        ch.style.transform = `perspective(720px) translate3d(${spreadX.toFixed(1)}px, ${liftY.toFixed(1)}px, 0) rotateX(${rotX.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        ch.style.opacity = opacity.toFixed(3);

        if (lt > 0.1 && lt < 0.86) {
          const gIdx = Math.abs(Math.floor(now * 0.028 + i * 7)) % SCRAMBLE_GLYPHS.length;
          const nextGlyph = SCRAMBLE_GLYPHS[gIdx];
          if (ch.textContent !== nextGlyph) ch.textContent = nextGlyph;
        } else if (ch.textContent !== origChar) {
          ch.textContent = origChar;
        }
      }

      // 5. Prominent "DESLIZA PARA DESCUBRIR" cue at scroll = 0
      if (scrollCueRef.current) {
        const cueIn = smoothstep(0.35, 0.75, introSec);
        const cueOut = smoothstep(0.0, 0.1, smoothScroll);
        const cueAlpha = cueIn * (1 - cueOut);
        scrollCueRef.current.style.opacity = cueAlpha.toFixed(3);
        scrollCueRef.current.style.transform = `translate3d(-50%, ${(cueOut * 24).toFixed(2)}px, 0)`;
        scrollCueRef.current.style.pointerEvents = cueAlpha > 0.4 ? "auto" : "none";
      }

      // 6. Seamless handoff to exact original Canvas2D Thinker (synced 1:1 with HeroThinkerWebGL)
      const originalIn = smoothstep(0.41, 0.49, smoothScroll);
      const originalOut = 1 - smoothstep(0.60, 0.67, smoothScroll);
      const originalOpacity = originalIn * originalOut;
      if (originalThinkerWrapRef.current) {
        originalThinkerWrapRef.current.style.opacity = originalOpacity.toFixed(3);
        originalThinkerWrapRef.current.style.pointerEvents =
          originalOpacity > 0.5 ? "auto" : "none";
      }

      // 7. Subtle vertical spotlight beam behind the Thinker
      if (beamRef.current) {
        const beamIn = smoothstep(0.28, 0.49, smoothScroll) * exitFade;
        beamRef.current.style.opacity = (beamIn * 0.44).toFixed(3);
      }

      // 8. Act 2 minimal bottom-left ClientLogos while Thinker shines (no CTA button)
      if (act2FooterRef.current) {
        const act2In = smoothstep(0.38, 0.48, smoothScroll);
        const act2Alpha = act2In * exitFade;
        act2FooterRef.current.style.opacity = act2Alpha.toFixed(3);
        act2FooterRef.current.style.transform = `translate3d(0, ${((1 - act2In) * 16).toFixed(2)}px, 0)`;
        act2FooterRef.current.style.pointerEvents = act2Alpha > 0.4 ? "auto" : "none";
      }

      // 9. Right-edge minimal scroll progress hairline
      if (progressBarRef.current) {
        progressBarRef.current.style.opacity = (introAlpha * exitFade).toFixed(3);
        progressBarRef.current.style.transform = `scaleY(${Math.max(0.06, Math.min(1, smoothScroll)).toFixed(3)})`;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleScrollDown = () => {
    const el = runwayRef.current;
    if (!el) return;
    const targetY = el.offsetTop + (el.offsetHeight - window.innerHeight) * 0.25;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const centerManifestoLines =
    lang === "es"
      ? [
          { text: "SOMOS UNA AGENCIA DE", type: "main" as const },
          { text: "MARKETING Y COMUNICACIÓN", type: "accent" as const },
        ]
      : [
          { text: "WE ARE A DIGITAL", type: "main" as const },
          { text: "MARKETING & COMMUNICATION", type: "accent" as const },
        ];

  return (
    <section
      ref={runwayRef}
      aria-label="Hero D-CREATIVO"
      className="relative z-10 w-full h-[275svh] sm:h-[290svh] bg-[#141314] text-[#eeeeee] select-none"
    >
      {/* Full-viewport FIXED WebGL2 layer (z-25) so exploding particles fly out in 3D over Nuestros Servicios */}
      <HeroThinkerWebGL
        scrollProgressRef={scrollProgressRef}
        bulbOnRef={bulbOnRef}
        imageSrc="/Thinkerr.jpeg"
        cellSize={6.5}
      />

      {/* Sticky full-viewport Hero stage */}
      <div
        ref={stickyStageRef}
        className="sticky top-0 h-[100svh] w-full overflow-x-clip bg-[#141314] pointer-events-auto"
      >
        {/* Subtle dark radial vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              "radial-gradient(circle at 50% 44%, transparent 30%, rgba(20,19,20,0.45) 82%, rgba(20,19,20,0.88) 100%)",
          }}
        />

        {/* Subtle vertical spotlight beam behind the Thinker */}
        <div
          ref={beamRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 bottom-0 z-[4] opacity-0"
          style={{
            background:
              "radial-gradient(ellipse 26% 60% at 50% 24%, rgba(230,212,190,0.09) 0%, transparent 72%)",
          }}
        />

        {/* Architectural 5-point horizontal crosshair `+` reticle row */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-[8] flex items-center justify-between"
          style={{
            paddingLeft: "clamp(16px, 3vw, 48px)",
            paddingRight: "clamp(16px, 3vw, 48px)",
          }}
        >
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              ref={(el) => {
                crosshairsRef.current[idx] = el;
              }}
              className="font-mono text-sm sm:text-base font-light text-[#e6d4be]/55 will-change-transform leading-none opacity-0"
            >
              +
            </span>
          ))}
        </div>

        {/* Exact original Canvas2D Thinker — FLUSH bottom, interactive bulb */}
        <div
          ref={originalThinkerWrapRef}
          className="absolute inset-0 z-[13] opacity-0 pointer-events-none will-change-opacity"
        >
          <AsciiCanvas
            imageSrc="/Thinkerr.jpeg"
            cellSize={6.5}
            alignCenter
            scrollProgressRef={scrollProgressRef}
            bulbAnchorRef={bulbAnchorRef}
            bulbOnRef={bulbOnRef}
            className="w-full h-full"
          />
        </div>

        {/* DEAD-CENTER "QUÉ SOMOS" (every letter transforms into ASCII particles on scroll!) */}
        <div
          ref={centerHeroRef}
          className="absolute inset-0 z-[19] flex flex-col items-center justify-center text-center px-6 sm:px-10 pb-24 sm:pb-32 opacity-0 pointer-events-none will-change-transform"
        >
          <div className="max-w-4xl mx-auto flex flex-col items-center gap-1.5 sm:gap-2">
            {(() => {
              let runningIdx = 0;
              return centerManifestoLines.map((line) => (
                <div
                  key={line.text}
                  aria-label={line.text}
                  className={`flex flex-wrap items-center justify-center uppercase ${
                    line.type === "accent"
                      ? "font-sans font-bold text-[28px] sm:text-[46px] md:text-[58px] lg:text-[68px] leading-[1.04] tracking-[-0.03em] text-[#e6d4be]"
                      : "font-sans font-medium text-[24px] sm:text-[40px] md:text-[50px] lg:text-[58px] leading-[1.06] tracking-[-0.03em] text-[#f5f4f2]"
                  }`}
                >
                  {line.text.split(" ").map((word, wIdx, words) => (
                    <span
                      key={`${line.text}-${wIdx}`}
                      className="inline-flex whitespace-nowrap"
                    >
                      {Array.from(word).map((ch) => {
                        const myIdx = runningIdx++;
                        return (
                          <span
                            key={myIdx}
                            ref={(el) => {
                              centerLineRefs.current[myIdx] = el;
                            }}
                            data-char={ch}
                            aria-hidden="true"
                            className="inline-block will-change-transform"
                          >
                            {ch}
                          </span>
                        );
                      })}
                      {wIdx < words.length - 1 && (
                        <span aria-hidden="true" className="inline-block w-[0.26em]">
                          &nbsp;
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              ));
            })()}
          </div>
        </div>

        {/* MONUMENTAL D-CREATIVO WORDMARK (starts centered with generous side margins -> glides down -> morphs into particles!) */}
        <div
          className="absolute inset-x-0 bottom-0 z-[18] flex flex-col justify-end pointer-events-none"
          style={{
            paddingLeft: "clamp(24px, 5.5vw, 88px)",
            paddingRight: "clamp(24px, 5.5vw, 88px)",
            paddingBottom: "clamp(18px, 3vh, 36px)",
          }}
        >
          <div
            ref={brandContainerRef}
            className="w-full will-change-transform opacity-0"
          >
            <h1
              aria-label="D-CREATIVO"
              className="w-full flex items-baseline justify-between font-sans font-bold uppercase text-[#f5f4f2] leading-[0.82] tracking-[-0.045em]"
              style={{
                fontSize: "clamp(34px, 12.2vw, 206px)",
              }}
            >
              {BRAND_LETTERS.map((char, idx) => (
                <span
                  key={`${char}-${idx}`}
                  ref={(el) => {
                    letterRefs.current[idx] = el;
                  }}
                  aria-hidden="true"
                  className={`inline-block will-change-transform ${
                    char === "-" ? "text-[#e6d4be]" : "text-[#f5f4f2]"
                  }`}
                >
                  {char}
                </span>
              ))}
            </h1>
          </div>
        </div>

        {/* PROMINENT "DESLIZA PARA DESCUBRIR" EDITORIAL SCROLL CUE AT BOTTOM CENTER */}
        <button
          ref={scrollCueRef}
          type="button"
          onClick={handleScrollDown}
          className="group absolute bottom-8 sm:bottom-10 left-1/2 z-[21] flex flex-col items-center gap-3 cursor-pointer pointer-events-auto will-change-transform opacity-0"
          style={{ transform: "translate3d(-50%, 0, 0)" }}
        >
          <span className="font-sans text-sm sm:text-base md:text-lg font-medium tracking-[0.28em] uppercase text-[#f5f4f2] group-hover:text-[#e6d4be] transition-colors whitespace-nowrap">
            {lang === "es" ? "DESLIZA PARA DESCUBRIR" : "SCROLL TO DISCOVER"}
          </span>
          <span
            aria-hidden="true"
            className="relative flex h-9 sm:h-11 w-[1.5px] overflow-hidden bg-white/20"
          >
            <span className="absolute inset-x-0 top-0 h-5 bg-[#e6d4be] animate-hero-scroll-scan" />
          </span>
        </button>

        {/* ACT 2 — CLEAN SUBTLE CLIENT LOGOS BOTTOM-LEFT WHILE THINKER SHINES */}
        <div
          ref={act2FooterRef}
          className="absolute inset-x-0 bottom-0 z-[20] opacity-0 pointer-events-none will-change-transform"
          style={{
            paddingLeft: "clamp(16px, 3vw, 48px)",
            paddingRight: "clamp(16px, 3vw, 48px)",
            paddingBottom: "clamp(18px, 3.2vh, 38px)",
          }}
        >
          <div className="pointer-events-auto max-w-[420px]">
            <p className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#e6d4be]/75 mb-2.5">
              {lang === "es" ? "MARCAS QUE CONFÍAN EN NOSOTROS" : "BRANDS THAT TRUST US"}
            </p>
            <ClientLogos className="max-w-[420px]" />
          </div>
        </div>

        {/* Minimal right-edge 90° scroll progress rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute right-3 top-1/2 -translate-y-1/2 z-[19] h-20 w-[2px] bg-white/10 overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-top bg-[#e6d4be] will-change-transform opacity-0"
            style={{ transform: "scaleY(0.06)" }}
          />
        </div>
      </div>
    </section>
  );
}
