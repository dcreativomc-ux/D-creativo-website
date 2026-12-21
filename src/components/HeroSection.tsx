"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import HeroNebulaCanvas from "./HeroNebulaCanvas";
import AsciiCanvas from "./AsciiCanvas";
import InteractiveCtaButton from "./InteractiveCtaButton";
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
  const { isLoading, replayPreloader, triggerPageTransition } = usePreloader();
  const { lang } = useLanguage();
  const router = useRouter();
  const [hasRevealed, setHasRevealed] = useState(false);

  // Scroll & mouse 3D depth refs (zero React re-renders per frame -> locked 60-120fps)
  const runwayRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef(0);
  const thinkerProgressRef = useRef(0);
  const mouseParallaxRef = useRef({ x: 0, y: 0 });
  const targetMouseRef = useRef({ x: 0, y: 0 });

  // Direct DOM animation refs
  const brandWrapRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);
  const crosshairsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const thinkerWrapRef = useRef<HTMLDivElement | null>(null);
  const leftLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const rightLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const act2BlockRef = useRef<HTMLDivElement | null>(null);
  const ctaWrapRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setHasRevealed(!isLoading);
    }, isLoading ? 0 : 80);
    return () => clearTimeout(timer);
  }, [isLoading]);

  useEffect(() => {
    let rafId = 0;
    let smoothScroll = 0;
    let isHeroActive = true;

    const runway = runwayRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        isHeroActive = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "200px" }
    );
    if (runway) observer.observe(runway);

    const onPointerMove = (e: PointerEvent) => {
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      targetMouseRef.current.x = (e.clientX / vw) * 2 - 1;
      targetMouseRef.current.y = (e.clientY / vh) * 2 - 1;
    };

    const onPointerLeave = () => {
      targetMouseRef.current.x = 0;
      targetMouseRef.current.y = 0;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!isHeroActive) return;

      // 1. Compute normalized scroll progress across the sticky runway (0.0 -> 1.0)
      let rawScroll = 0;
      const el = runwayRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        rawScroll = clamp01(-rect.top / scrollable);
      }

      smoothScroll += (rawScroll - smoothScroll) * 0.14;
      if (Math.abs(rawScroll - smoothScroll) < 0.0004) {
        smoothScroll = rawScroll;
      }

      scrollProgressRef.current = smoothScroll;

      // Thinker assembles from swirling cosmic particles between scroll 0.08 -> 0.78
      const thinkerT = smoothstep(0.08, 0.78, smoothScroll);
      thinkerProgressRef.current = thinkerT;

      // 2. Smooth 3D mouse depth parallax with spring inertia
      const mp = mouseParallaxRef.current;
      const tm = targetMouseRef.current;
      mp.x += (tm.x - mp.x) * 0.065;
      mp.y += (tm.y - mp.y) * 0.065;

      // 3. Architectural crosshair `+` reticle row (subtle parallax + scroll spin)
      for (let i = 0; i < 5; i++) {
        const ch = crosshairsRef.current[i];
        if (!ch) continue;
        const depthMul = i === 2 ? 14 : i === 1 || i === 3 ? 10 : 7;
        const rot = smoothScroll * (i % 2 === 0 ? 90 : -90);
        const opacity = 0.42 - smoothScroll * 0.14;
        ch.style.transform = `translate3d(${(-mp.x * depthMul).toFixed(2)}px, ${(-mp.y * depthMul * 0.65).toFixed(2)}px, 0) rotate(${rot.toFixed(1)}deg)`;
        ch.style.opacity = opacity.toFixed(3);
      }

      // 4. Act 1 Monumental D-CREATIVO kinetic letter transformation & morph-out (0.04 -> 0.42)
      const wordMorph = smoothstep(0.04, 0.42, smoothScroll);
      if (brandWrapRef.current) {
        const microPx = -mp.x * 11 * (1 - wordMorph);
        const microPy = -mp.y * 6 * (1 - wordMorph);
        brandWrapRef.current.style.transform = `translate3d(${microPx.toFixed(2)}px, ${microPy.toFixed(2)}px, 0)`;
        brandWrapRef.current.style.pointerEvents = wordMorph < 0.45 ? "auto" : "none";
      }

      const len = BRAND_LETTERS.length;
      const centerIdx = (len - 1) * 0.5;
      for (let i = 0; i < len; i++) {
        const span = letterRefs.current[i];
        if (!span) continue;

        // Staggered center-outward kinetic lift & morph
        const distFromCenter = Math.abs(i - centerIdx) / centerIdx;
        const localStart = 0.03 + distFromCenter * 0.16;
        const localEnd = Math.min(0.44, localStart + 0.24);
        const lt = smoothstep(localStart, localEnd, smoothScroll);
        const eased = lt * lt * (3 - 2 * lt);

        const spreadX = (i - centerIdx) * eased * 26;
        const liftY = -eased * (95 + (i % 3) * 28);
        const scale = 1 - eased * 0.24;
        const rotX = eased * 54;
        const opacity = Math.max(0, 1 - eased * 1.18);

        span.style.transform = `perspective(900px) translate3d(${spreadX.toFixed(2)}px, ${liftY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        span.style.opacity = opacity.toFixed(3);

        // Kinetic glyph-scramble flash right in the heart of the transformation
        if (lt > 0.22 && lt < 0.78) {
          const gIdx = Math.abs(Math.floor(now * 0.022 + i * 5)) % SCRAMBLE_GLYPHS.length;
          const nextChar = SCRAMBLE_GLYPHS[gIdx];
          if (span.textContent !== nextChar) span.textContent = nextChar;
        } else {
          const orig = BRAND_LETTERS[i];
          if (span.textContent !== orig) span.textContent = orig;
        }
      }

      // 5. Scroll-to-explore cue fades out immediately on first scroll
      if (scrollCueRef.current) {
        const cueOut = smoothstep(0.0, 0.16, smoothScroll);
        scrollCueRef.current.style.opacity = (1 - cueOut).toFixed(3);
        scrollCueRef.current.style.transform = `translate3d(0, ${(cueOut * 22).toFixed(2)}px, 0)`;
        scrollCueRef.current.style.pointerEvents = cueOut < 0.6 ? "auto" : "none";
      }

      // 6. Luminous volumetric vertical beam behind the Thinker's Edison bulb in Act 2
      if (beamRef.current) {
        const beamIn = smoothstep(0.22, 0.72, smoothScroll);
        beamRef.current.style.opacity = (beamIn * 0.85).toFixed(3);
        beamRef.current.style.transform = `translate3d(${(-mp.x * 24).toFixed(2)}px, 0, 0) scaleX(${(0.75 + beamIn * 0.25).toFixed(3)})`;
      }

      // 7. Thinker wrapper interactivity & gentle entrance scale
      if (thinkerWrapRef.current) {
        const scaleT = 0.94 + thinkerT * 0.06;
        thinkerWrapRef.current.style.transform = `translate3d(0, ${((1 - thinkerT) * 18).toFixed(2)}px, 0) scale(${scaleT.toFixed(4)})`;
        thinkerWrapRef.current.style.pointerEvents = thinkerT > 0.55 ? "auto" : "none";
      }

      // 8. Act 2 Editorial Manifesto (Image 2 inspired bottom-left & bottom-right choreography)
      const act2Vis = smoothstep(0.30, 0.42, smoothScroll);
      if (act2BlockRef.current) {
        act2BlockRef.current.style.opacity = act2Vis.toFixed(3);
      }

      for (let i = 0; i < 4; i++) {
        const line = leftLineRefs.current[i];
        if (!line) continue;
        const start = 0.34 + i * 0.065;
        const end = start + 0.20;
        const lt = smoothstep(start, end, smoothScroll);
        const yPct = (1 - lt) * 115;
        const skew = (1 - lt) * 4;
        line.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0) skewY(${skew.toFixed(2)}deg)`;
        line.style.opacity = Math.min(1, lt * 1.25).toFixed(3);
      }

      for (let i = 0; i < 2; i++) {
        const line = rightLineRefs.current[i];
        if (!line) continue;
        const start = 0.44 + i * 0.075;
        const end = start + 0.20;
        const lt = smoothstep(start, end, smoothScroll);
        const yPct = (1 - lt) * 115;
        line.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`;
        line.style.opacity = Math.min(1, lt * 1.25).toFixed(3);
      }

      if (ctaWrapRef.current) {
        const ctaT = smoothstep(0.58, 0.78, smoothScroll);
        ctaWrapRef.current.style.opacity = ctaT.toFixed(3);
        ctaWrapRef.current.style.transform = `translate3d(0, ${((1 - ctaT) * 24).toFixed(2)}px, 0)`;
        ctaWrapRef.current.style.pointerEvents = ctaT > 0.4 ? "auto" : "none";
      }

      // 9. Right-edge minimal scroll progress hairline
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleY(${Math.max(0.06, smoothScroll).toFixed(3)})`;
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  const handleScrollToAct2 = () => {
    const el = runwayRef.current;
    if (!el) return;
    const targetY = el.offsetTop + (el.offsetHeight - window.innerHeight) * 0.86;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const leftManifestoLines =
    lang === "es"
      ? [
          { text: "SOMOS", accent: false, italic: false },
          { text: "D-CREATIVO", accent: true, italic: false },
          { text: "UNA AGENCIA DE MARKETING", accent: false, italic: false },
          { text: "Y COMUNICACIÓN DIGITAL", accent: false, italic: true },
        ]
      : [
          { text: "WE ARE", accent: false, italic: false },
          { text: "D-CREATIVO", accent: true, italic: false },
          { text: "A DIGITAL MARKETING", accent: false, italic: false },
          { text: "& COMMUNICATION AGENCY", accent: false, italic: true },
        ];

  const rightManifestoLines =
    lang === "es"
      ? [
          { text: "CREANDO EXPERIENCIAS", accent: false },
          { text: "DIGITALES ÚNICAS", accent: true },
        ]
      : [
          { text: "CRAFTING UNIQUE", accent: false },
          { text: "DIGITAL EXPERIENCES", accent: true },
        ];

  return (
    <section
      ref={runwayRef}
      aria-label="Hero D-CREATIVO"
      className="relative w-full h-[270svh] sm:h-[295svh] bg-[#141314] text-[#eeeeee] select-none"
    >
      {/* Sticky full-viewport stage driven smoothly by scroll & 3D mouse depth */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#141314]">
        {/* Layer 0: Continuous GPU WebGL2 Volumetric 3D Particle Nebula */}
        <div
          className={`absolute inset-0 z-0 transition-opacity duration-1000 ease-out ${
            hasRevealed ? "opacity-100" : "opacity-0"
          }`}
        >
          <HeroNebulaCanvas
            scrollProgressRef={scrollProgressRef}
            mouseParallaxRef={mouseParallaxRef}
          />
        </div>

        {/* Subtle atmospheric vignette for luxury studio contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              "radial-gradient(circle at 50% 44%, transparent 26%, rgba(20,19,20,0.52) 78%, rgba(20,19,20,0.92) 100%)",
          }}
        />

        {/* Layer 1: Luminous vertical volumetric light beam rising behind Thinker in Act 2 */}
        <div
          ref={beamRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 bottom-0 z-[4] opacity-0 will-change-transform"
          style={{
            background:
              "radial-gradient(ellipse 26% 62% at 50% 24%, rgba(230,212,190,0.16) 0%, rgba(255,255,255,0.06) 36%, transparent 74%)",
          }}
        />

        {/* Layer 1b: Architectural 5-point horizontal crosshair `+` reticle row (Lusion studio feel) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-[8] flex items-center justify-between transition-opacity duration-1000 ${
            hasRevealed ? "opacity-100" : "opacity-0"
          }`}
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
          }}
        >
          {[0, 1, 2, 3, 4].map((idx) => (
            <span
              key={idx}
              ref={(el) => {
                crosshairsRef.current[idx] = el;
              }}
              className="font-mono text-sm sm:text-base font-light text-[#e6d4be]/60 will-change-transform leading-none"
            >
              +
            </span>
          ))}
        </div>

        {/* Layer 2: Rodin's Thinker ASCII Canvas — Assembles from cosmic particles on scroll! */}
        <div
          ref={thinkerWrapRef}
          className="absolute inset-x-0 top-[72px] bottom-[88px] sm:top-[76px] sm:bottom-[26px] md:top-[80px] md:bottom-[14px] z-[12] flex items-center justify-center pointer-events-none will-change-transform"
        >
          <div className="relative h-full w-[min(92vw,540px)] sm:w-[min(70vw,640px)] md:w-[min(56vw,700px)] lg:w-[min(48vw,740px)]">
            <AsciiCanvas
              imageSrc="/Thinkerr.jpeg"
              cellSize={6.5}
              alignCenter
              assemblyProgressRef={thinkerProgressRef}
              parallaxRef={mouseParallaxRef}
              className="w-full h-full"
            />
          </div>
        </div>

        {/* Layer 3 (Act 1): Monumental Edge-to-Edge D-CREATIVO Wordmark + Scroll Cue */}
        <div
          className={`absolute inset-x-0 bottom-0 z-[18] flex flex-col justify-end pointer-events-none transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            hasRevealed ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
          }`}
          style={{
            paddingLeft: "clamp(14px, 2.2vw, 34px)",
            paddingRight: "clamp(14px, 2.2vw, 34px)",
            paddingBottom: "clamp(16px, 2.6vh, 30px)",
          }}
        >
          <div
            ref={brandWrapRef}
            className="w-full will-change-transform"
          >
            <h1
              aria-label="D-CREATIVO"
              className="w-full flex items-baseline justify-between font-sans font-bold uppercase text-[#f5f4f2] leading-[0.82] tracking-[-0.045em]"
              style={{
                fontSize: "clamp(38px, 13.6vw, 232px)",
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

          {/* Scroll to explore cue (bottom-right, razor sharp 90° aesthetic) */}
          <div className="mt-3 sm:mt-4 flex items-center justify-between">
            <span className="hidden sm:inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] uppercase text-[#8e8d8e]">
              <span className="inline-block h-1.5 w-1.5 bg-[#e6d4be]" />
              {lang === "es" ? "ESTUDIO CREATIVO DIGITAL" : "DIGITAL CREATIVE STUDIO"}
            </span>

            <button
              ref={scrollCueRef}
              type="button"
              onClick={handleScrollToAct2}
              className="group ml-auto flex items-center gap-3 font-mono text-[11px] sm:text-xs font-medium tracking-[0.22em] uppercase text-[#eeeeee]/85 hover:text-[#e6d4be] transition-colors cursor-pointer pointer-events-auto will-change-transform"
            >
              <span>{lang === "es" ? "SCROLL PARA EXPLORAR" : "SCROLL TO EXPLORE"}</span>
              <span
                aria-hidden="true"
                className="relative flex h-5 w-[1px] overflow-hidden bg-white/20"
              >
                <span className="absolute inset-x-0 top-0 h-2.5 bg-[#e6d4be] animate-hero-scroll-scan" />
              </span>
            </button>
          </div>
        </div>

        {/* Layer 4 (Act 2): Editorial Manifesto + CTA flanking the assembled Thinker */}
        <div
          ref={act2BlockRef}
          className="absolute inset-x-0 bottom-0 z-[20] opacity-0 pointer-events-none"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
            paddingBottom: "clamp(24px, 4.2vh, 48px)",
          }}
        >
          {/* Subtle bottom gradient protection so typography reads effortlessly on small screens */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-56 sm:h-48 -z-10"
            style={{
              background:
                "linear-gradient(to top, rgba(20,19,20,0.92) 0%, rgba(20,19,20,0.45) 58%, transparent 100%)",
            }}
          />

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            {/* Bottom-left: Stacked Editorial Agency Manifesto (Lusion Image 2 rhythm) */}
            <div className="max-w-[540px] pointer-events-none">
              <div className="flex flex-col space-y-0.5 sm:space-y-1">
                {leftManifestoLines.map((line, i) => (
                  <span key={line.text} className="block overflow-hidden py-[1px]">
                    <span
                      ref={(el) => {
                        leftLineRefs.current[i] = el;
                      }}
                      className={`block will-change-transform uppercase leading-[1.04] tracking-[-0.025em] ${
                        line.italic
                          ? "font-sans italic font-light text-[20px] sm:text-[26px] lg:text-[32px] xl:text-[36px] text-[#e6d4be]"
                          : line.accent
                          ? "font-sans font-bold text-[24px] sm:text-[32px] lg:text-[38px] xl:text-[44px] text-[#e6d4be]"
                          : "font-sans font-medium text-[20px] sm:text-[26px] lg:text-[32px] xl:text-[36px] text-[#f5f4f2]"
                      }`}
                    >
                      {line.text}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom-right: Mirrored Editorial Statement + Sharp 90° CTA */}
            <div className="flex flex-col items-start md:items-end md:text-right">
              <div className="flex flex-col space-y-0.5 sm:space-y-1 pointer-events-none">
                {rightManifestoLines.map((line, i) => (
                  <span key={line.text} className="block overflow-hidden py-[1px]">
                    <span
                      ref={(el) => {
                        rightLineRefs.current[i] = el;
                      }}
                      className={`block will-change-transform font-sans italic uppercase leading-[1.06] tracking-[-0.02em] text-[19px] sm:text-[25px] lg:text-[30px] xl:text-[34px] ${
                        line.accent ? "text-[#e6d4be] font-normal" : "text-[#f5f4f2] font-light"
                      }`}
                    >
                      {line.text}
                    </span>
                  </span>
                ))}
              </div>

              <div
                ref={ctaWrapRef}
                className="mt-5 sm:mt-6 opacity-0 pointer-events-none will-change-transform"
              >
                <InteractiveCtaButton
                  text={lang === "es" ? "AGENDA UNA CITA" : "BOOK A CALL"}
                  className="[&>span:first-child]:w-[210px] [&>span:first-child]:justify-center sm:[&>span:first-child]:w-[240px]"
                  onClick={() =>
                    triggerPageTransition(() => {
                      replayPreloader();
                      router.push("/contacto");
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Minimal right-edge 90° scroll progress rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute right-3 top-1/2 -translate-y-1/2 z-[19] h-20 w-[2px] bg-white/10 overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-top bg-[#e6d4be] will-change-transform"
            style={{ transform: "scaleY(0.06)" }}
          />
        </div>
      </div>
    </section>
  );
}
