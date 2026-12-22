"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import HeroThinkerUnified from "./HeroThinkerUnified";
import InteractiveCtaButton from "./InteractiveCtaButton";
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
  const { isLoading, replayPreloader, triggerPageTransition } = usePreloader();
  const { lang } = useLanguage();
  const router = useRouter();
  const [hasRevealed, setHasRevealed] = useState(false);

  // Scroll & mouse 3D depth refs (zero React re-renders per frame -> locked 60-120fps)
  const runwayRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef(0);
  const mouseParallaxRef = useRef({ x: 0, y: 0 });
  const targetMouseRef = useRef({ x: 0, y: 0 });
  const bulbOnRef = useRef(true); // Starts YELLOW (ON); click the lightbulb to toggle white/gray OFF!

  // Direct DOM animation refs
  const brandWrapRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);
  const crosshairsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const leftLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const rightLineRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const act2BlockRef = useRef<HTMLDivElement | null>(null);
  const ctaWrapRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        setHasRevealed(!isLoading);
      },
      isLoading ? 0 : 80
    );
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

      // 1. Normalized scroll progress across sticky runway (0.0 -> 1.0)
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

      // 2. Smooth 3D mouse depth parallax with responsive spring inertia
      const mp = mouseParallaxRef.current;
      const tm = targetMouseRef.current;
      mp.x += (tm.x - mp.x) * 0.075;
      mp.y += (tm.y - mp.y) * 0.075;

      const exitFade = 1 - smoothstep(0.68, 0.96, smoothScroll);

      // 3. Architectural crosshair `+` reticle row (centered, zero parallax, gentle scroll spin)
      for (let i = 0; i < 5; i++) {
        const ch = crosshairsRef.current[i];
        if (!ch) continue;
        const rot = smoothScroll * (i % 2 === 0 ? 120 : -120);
        const opacity = (0.42 - smoothScroll * 0.14) * exitFade;
        ch.style.transform = `translate3d(0, 0, 0) rotate(${rot.toFixed(1)}deg)`;
        ch.style.opacity = opacity.toFixed(3);
      }

      // 4. Act 1 Monumental D-CREATIVO smoothly dissolves straight into the real ASCII particle stream rising into the Thinker!
      const wordMorph = smoothstep(0.01, 0.16, smoothScroll);
      if (brandWrapRef.current) {
        brandWrapRef.current.style.transform = `translate3d(0, 0, 0)`;
        brandWrapRef.current.style.pointerEvents = wordMorph < 0.45 ? "auto" : "none";
      }

      const len = BRAND_LETTERS.length;
      const centerIdx = (len - 1) * 0.5;
      for (let i = 0; i < len; i++) {
        const span = letterRefs.current[i];
        if (!span) continue;

        const distFromCenter = Math.abs(i - centerIdx) / centerIdx;
        const localStart = 0.005 + distFromCenter * 0.03;
        const localEnd = Math.min(0.18, localStart + 0.11);
        const lt = smoothstep(localStart, localEnd, smoothScroll);
        const opacity = Math.max(0, 1 - lt);

        // Quick crisp handoff straight into the canvas pixel particles rising out of the exact same letter positions!
        span.style.transform = `translate3d(0, ${(-lt * 10).toFixed(1)}px, 0)`;
        span.style.opacity = opacity.toFixed(3);

        if (lt > 0.08 && lt < 0.92) {
          const gIdx = Math.abs(Math.floor(now * 0.025 + i * 5)) % SCRAMBLE_GLYPHS.length;
          const nextChar = SCRAMBLE_GLYPHS[gIdx];
          if (span.textContent !== nextChar) span.textContent = nextChar;
        } else {
          const orig = BRAND_LETTERS[i];
          if (span.textContent !== orig) span.textContent = orig;
        }
      }

      // 5. Scroll-to-explore cue fades out on first scroll
      if (scrollCueRef.current) {
        const cueOut = smoothstep(0.0, 0.11, smoothScroll);
        scrollCueRef.current.style.opacity = (1 - cueOut).toFixed(3);
        scrollCueRef.current.style.transform = `translate3d(0, ${(cueOut * 22).toFixed(2)}px, 0)`;
        scrollCueRef.current.style.pointerEvents = cueOut < 0.6 ? "auto" : "none";
      }

      // 6. Single-canvas unified Thinker — zero handoff, zero flicker, zero 1px shift!

      // 7. Subtle centered vertical spotlight beam behind the Thinker (zero parallax, zero bulb glow)
      if (beamRef.current) {
        const beamIn = smoothstep(0.24, 0.50, smoothScroll) * exitFade;
        beamRef.current.style.opacity = (beamIn * 0.55).toFixed(3);
        beamRef.current.style.transform = `translate3d(0, 0, 0) scaleX(${(0.78 + beamIn * 0.22).toFixed(3)})`;
      }

      // 10. Act 2 Editorial Manifesto (enters 0.30 -> 0.50, holds through peak, slowly dissolves 0.68 -> 0.96)
      const act2Vis = smoothstep(0.28, 0.38, smoothScroll) * exitFade;
      if (act2BlockRef.current) {
        act2BlockRef.current.style.opacity = act2Vis.toFixed(3);
      }

      // Smooth editorial clip-reveal on enter + physical shockwave push outward on bulb explosion exit!
      const blastOut = smoothstep(0.64, 0.98, smoothScroll);
      const blastEase = blastOut * blastOut;

      for (let i = 0; i < 4; i++) {
        const line = leftLineRefs.current[i];
        if (!line) continue;
        const start = 0.28 + i * 0.045;
        const lt = smoothstep(start, start + 0.16, smoothScroll);
        const eased = 1 - Math.pow(1 - lt, 3);
        const enterY = (1 - eased) * 105;
        const pushX = -blastEase * (58 + i * 16);
        const pushY = blastEase * (18 + i * 10);
        const pushRot = -blastEase * (1.2 + i * 0.45);
        line.style.transform = `translate3d(${pushX.toFixed(1)}px, calc(${enterY.toFixed(1)}% + ${pushY.toFixed(1)}px), 0) rotate(${pushRot.toFixed(2)}deg)`;
        line.style.opacity = Math.max(0, Math.min(1, eased * 1.15) * (1 - blastEase * 1.15)).toFixed(3);
      }

      for (let i = 0; i < 2; i++) {
        const line = rightLineRefs.current[i];
        if (!line) continue;
        const start = 0.34 + i * 0.05;
        const lt = smoothstep(start, start + 0.16, smoothScroll);
        const eased = 1 - Math.pow(1 - lt, 3);
        const enterY = (1 - eased) * 105;
        const pushX = blastEase * (64 + i * 18);
        const pushY = blastEase * (20 + i * 12);
        const pushRot = blastEase * (1.4 + i * 0.5);
        line.style.transform = `translate3d(${pushX.toFixed(1)}px, calc(${enterY.toFixed(1)}% + ${pushY.toFixed(1)}px), 0) rotate(${pushRot.toFixed(2)}deg)`;
        line.style.opacity = Math.max(0, Math.min(1, eased * 1.15) * (1 - blastEase * 1.15)).toFixed(3);
      }

      if (ctaWrapRef.current) {
        const ctaIn = smoothstep(0.44, 0.56, smoothScroll);
        const ctaT = ctaIn * (1 - blastEase * 1.2);
        const pushY = (1 - ctaIn) * 20 + blastEase * 44;
        const pushX = blastEase * 32;
        ctaWrapRef.current.style.opacity = Math.max(0, ctaT).toFixed(3);
        ctaWrapRef.current.style.transform = `translate3d(${pushX.toFixed(1)}px, ${pushY.toFixed(1)}px, 0) scale(${(1 - blastEase * 0.08).toFixed(3)})`;
        ctaWrapRef.current.style.pointerEvents = ctaT > 0.4 ? "auto" : "none";
      }

      // 11. Right-edge minimal scroll progress hairline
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

  const handleScrollToThinker = () => {
    const el = runwayRef.current;
    if (!el) return;
    // Land squarely at the Thinker peak showcase (~54%)
    const targetY = el.offsetTop + (el.offsetHeight - window.innerHeight) * 0.54;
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
      className="relative w-full h-[300svh] sm:h-[320svh] bg-[#141314] text-[#eeeeee] select-none"
    >
      {/* Sticky full-viewport stage driven smoothly by scroll & deep 3D mouse parallax */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#141314]">
        {/* Subtle atmospheric vignette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              "radial-gradient(circle at 50% 44%, transparent 30%, rgba(20,19,20,0.42) 82%, rgba(20,19,20,0.88) 100%)",
          }}
        />

        {/* Subtle vertical spotlight beam behind the Thinker */}
        <div
          ref={beamRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 bottom-0 z-[4] opacity-0 will-change-transform"
          style={{
            background:
              "radial-gradient(ellipse 28% 66% at 50% 24%, rgba(230,212,190,0.14) 0%, rgba(255,255,255,0.04) 38%, transparent 74%)",
          }}
        />

        {/* Architectural 5-point horizontal crosshair `+` reticle row */}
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

        {/* Single unified zero-flicker Thinker canvas (floating particles -> formed Thinker -> bulb explosion) */}
        <div className="absolute inset-0 z-[12]">
          <HeroThinkerUnified
            scrollProgressRef={scrollProgressRef}
            bulbOnRef={bulbOnRef}
            imageSrc="/Thinkerr.jpeg"
            cellSize={6.5}
            className="w-full h-full"
          />
        </div>

        {/* Act 1: Monumental Edge-to-Edge D-CREATIVO Wordmark + Scroll Cue */}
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
          {/* Prominent, unmistakable clean centered scroll cue directly above D-CREATIVO (zero badge/box) */}
          <div className="mb-6 sm:mb-8 flex items-center justify-center">
            <button
              ref={scrollCueRef}
              type="button"
              onClick={handleScrollToThinker}
              className="group flex flex-col items-center gap-2 bg-transparent border-0 p-0 font-mono text-xs sm:text-[15px] font-medium tracking-[0.3em] uppercase text-[#e6d4be] hover:text-white transition-colors cursor-pointer pointer-events-auto will-change-transform"
            >
              <span>{lang === "es" ? "SCROLL PARA BAJAR" : "SCROLL DOWN"}</span>
              <span
                aria-hidden="true"
                className="relative flex h-8 w-[1.5px] overflow-hidden bg-white/25"
              >
                <span className="absolute inset-x-0 top-0 h-4 bg-[#e6d4be] animate-hero-scroll-scan" />
              </span>
              <svg
                viewBox="0 0 16 10"
                className="h-2.5 w-4 stroke-[#e6d4be] fill-none stroke-[1.5] transition-transform duration-300 group-hover:translate-y-0.5"
                aria-hidden="true"
              >
                <path d="M1 1.5L8 8.5L15 1.5" />
              </svg>
            </button>
          </div>

          <div ref={brandWrapRef} className="w-full will-change-transform">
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
        </div>

        {/* Act 2: Editorial Manifesto + CTA — cleanly distributed top/bottom on mobile, flanking left/right on desktop */}
        <div
          ref={act2BlockRef}
          className="absolute inset-x-0 top-0 bottom-0 z-[20] opacity-0 pointer-events-none flex flex-col justify-between md:justify-end pt-24 md:pt-0"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
            paddingBottom: "clamp(20px, 4vh, 48px)",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 sm:h-48 -z-10"
            style={{
              background:
                "linear-gradient(to top, rgba(20,19,20,0.92) 0%, rgba(20,19,20,0.4) 60%, transparent 100%)",
            }}
          />

          <div className="flex flex-1 md:flex-none flex-col justify-between gap-6 md:flex-row md:items-end md:justify-between">
            {/* Top on mobile / Bottom-left on desktop: Stacked Editorial Agency Manifesto */}
            <div className="max-w-[480px] pointer-events-none">
              <div className="flex flex-col space-y-0.5 sm:space-y-1">
                {leftManifestoLines.map((line, i) => (
                  <span key={line.text} className="block overflow-hidden py-[1px]">
                    <span
                      ref={(el) => {
                        leftLineRefs.current[i] = el;
                      }}
                      className={`block will-change-transform uppercase leading-[1.06] tracking-[-0.025em] ${
                        line.italic
                          ? "font-sans italic font-light text-[23px] sm:text-[28px] lg:text-[33px] xl:text-[38px] text-[#e6d4be]"
                          : line.accent
                          ? "font-sans font-bold text-[30px] sm:text-[36px] lg:text-[42px] xl:text-[48px] text-[#e6d4be]"
                          : "font-sans font-medium text-[23px] sm:text-[28px] lg:text-[33px] xl:text-[38px] text-[#f5f4f2]"
                      }`}
                    >
                      {line.text}
                    </span>
                  </span>
                ))}
              </div>
              {/* Desktop client logos beneath manifesto */}
              <div className="hidden md:block mt-7 pointer-events-auto">
                <ClientLogos className="max-w-[420px]" />
              </div>
            </div>

            {/* Bottom on mobile / Bottom-right on desktop: Statement + ClientLogos (mobile) + CTA */}
            <div className="flex flex-col items-start md:items-end md:text-right">
              <div className="hidden md:flex flex-col space-y-0.5 sm:space-y-1 pointer-events-none">
                {rightManifestoLines.map((line, i) => (
                  <span key={line.text} className="block overflow-hidden py-[1px]">
                    <span
                      ref={(el) => {
                        rightLineRefs.current[i] = el;
                      }}
                      className={`block will-change-transform font-sans italic uppercase leading-[1.06] tracking-[-0.02em] text-[19px] sm:text-[24px] lg:text-[29px] xl:text-[33px] ${
                        line.accent ? "text-[#e6d4be] font-normal" : "text-[#f5f4f2] font-light"
                      }`}
                    >
                      {line.text}
                    </span>
                  </span>
                ))}
              </div>

              {/* Mobile client logos cleanly above CTA with breathing room */}
              <div className="md:hidden mb-4 w-full pointer-events-auto">
                <ClientLogos className="max-w-[340px]" />
              </div>

              <div
                ref={ctaWrapRef}
                className="mt-0 sm:mt-6 opacity-0 pointer-events-none will-change-transform"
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
