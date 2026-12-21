"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import HeroThinkerWebGL from "./HeroThinkerWebGL";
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
  const mouseParallaxRef = useRef({ x: 0, y: 0 });
  const targetMouseRef = useRef({ x: 0, y: 0 });
  const bulbAnchorRef = useRef({ cx: 0, cy: 0, r: 64 });

  // Direct DOM animation refs
  const brandWrapRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);
  const crosshairsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const bulbHaloRef = useRef<HTMLDivElement | null>(null);
  const bulbBlastFlashRef = useRef<HTMLDivElement | null>(null);
  const originalThinkerWrapRef = useRef<HTMLDivElement | null>(null);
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

      // 3. Architectural crosshair `+` reticle row (amplified 3D depth parallax + scroll spin)
      for (let i = 0; i < 5; i++) {
        const ch = crosshairsRef.current[i];
        if (!ch) continue;
        const depthMul = i === 2 ? 24 : i === 1 || i === 3 ? 16 : 10;
        const rot = smoothScroll * (i % 2 === 0 ? 120 : -120);
        const opacity = (0.42 - smoothScroll * 0.14) * exitFade;
        ch.style.transform = `translate3d(${(-mp.x * depthMul).toFixed(2)}px, ${(-mp.y * depthMul * 0.65).toFixed(2)}px, 0) rotate(${rot.toFixed(1)}deg)`;
        ch.style.opacity = opacity.toFixed(3);
      }

      // 4. Act 1 Monumental D-CREATIVO kinetic letter transformation (0.04 -> 0.30)
      const wordMorph = smoothstep(0.04, 0.30, smoothScroll);
      if (brandWrapRef.current) {
        const microPx = -mp.x * 16 * (1 - wordMorph);
        const microPy = -mp.y * 9 * (1 - wordMorph);
        brandWrapRef.current.style.transform = `translate3d(${microPx.toFixed(2)}px, ${microPy.toFixed(2)}px, 0)`;
        brandWrapRef.current.style.pointerEvents = wordMorph < 0.45 ? "auto" : "none";
      }

      const len = BRAND_LETTERS.length;
      const centerIdx = (len - 1) * 0.5;
      for (let i = 0; i < len; i++) {
        const span = letterRefs.current[i];
        if (!span) continue;

        const distFromCenter = Math.abs(i - centerIdx) / centerIdx;
        const localStart = 0.02 + distFromCenter * 0.10;
        const localEnd = Math.min(0.30, localStart + 0.17);
        const lt = smoothstep(localStart, localEnd, smoothScroll);
        const eased = lt * lt * (3 - 2 * lt);

        const spreadX = (i - centerIdx) * eased * 24;
        const liftY = -eased * (95 + (i % 3) * 28);
        const scale = 1 - eased * 0.24;
        const rotX = eased * 54;
        const opacity = Math.max(0, 1 - eased * 1.18);

        span.style.transform = `perspective(900px) translate3d(${spreadX.toFixed(2)}px, ${liftY.toFixed(2)}px, 0) rotateX(${rotX.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        span.style.opacity = opacity.toFixed(3);

        if (lt > 0.22 && lt < 0.78) {
          const gIdx = Math.abs(Math.floor(now * 0.022 + i * 5)) % SCRAMBLE_GLYPHS.length;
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

      // 6. Seamless handoff to 100% EXACT ORIGINAL Canvas2D Thinker (0.38 -> 0.48 IN, 0.63 -> 0.70 OUT into WebGL bulb blast)
      const originalIn = smoothstep(0.38, 0.47, smoothScroll);
      const originalOut = 1 - smoothstep(0.63, 0.70, smoothScroll);
      const originalOpacity = originalIn * originalOut;
      if (originalThinkerWrapRef.current) {
        originalThinkerWrapRef.current.style.opacity = originalOpacity.toFixed(3);
        originalThinkerWrapRef.current.style.pointerEvents = originalOpacity > 0.5 ? "auto" : "none";
      }

      // 7. Coquette warm golden incandescent halo right behind the Edison bulb when Thinker forms!
      const ba = bulbAnchorRef.current;
      const bulbScreenX = ba.cx - mp.x * 24;
      const bulbScreenY = ba.cy - mp.y * 16;

      if (bulbHaloRef.current && ba.cx > 0) {
        const haloIn = smoothstep(0.40, 0.50, smoothScroll);
        const haloOut = 1 - smoothstep(0.66, 0.78, smoothScroll);
        const breathe = 0.88 + Math.sin(now * 0.0042) * 0.12;
        const haloOpacity = haloIn * haloOut * breathe;
        const haloScale = 0.85 + haloIn * 0.2 + Math.sin(now * 0.003) * 0.04;
        bulbHaloRef.current.style.opacity = haloOpacity.toFixed(3);
        bulbHaloRef.current.style.transform = `translate3d(${bulbScreenX.toFixed(1)}px, ${bulbScreenY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${haloScale.toFixed(3)})`;
      }

      // 8. Dramatic golden bulb explosion flash right as scroll passes 0.64!
      if (bulbBlastFlashRef.current && ba.cx > 0) {
        const blastT = clamp01((smoothScroll - 0.635) / 0.16);
        const flashEnvelope = blastT > 0 && blastT < 1 ? Math.sin(blastT * Math.PI) * (1 - blastT * 0.45) : 0;
        const blastScale = 0.35 + blastT * 2.4;
        bulbBlastFlashRef.current.style.opacity = (flashEnvelope * 0.95).toFixed(3);
        bulbBlastFlashRef.current.style.transform = `translate3d(${bulbScreenX.toFixed(1)}px, ${bulbScreenY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${blastScale.toFixed(3)})`;
      }

      // 9. Subtle vertical spotlight beam behind the Thinker
      if (beamRef.current) {
        const beamIn = smoothstep(0.24, 0.50, smoothScroll) * exitFade;
        beamRef.current.style.opacity = (beamIn * 0.72).toFixed(3);
        beamRef.current.style.transform = `translate3d(${(-mp.x * 28).toFixed(2)}px, 0, 0) scaleX(${(0.75 + beamIn * 0.25).toFixed(3)})`;
      }

      // 10. Act 2 Editorial Manifesto (enters 0.30 -> 0.50, holds through peak, slowly dissolves 0.68 -> 0.96)
      const act2Vis = smoothstep(0.28, 0.38, smoothScroll) * exitFade;
      if (act2BlockRef.current) {
        act2BlockRef.current.style.opacity = act2Vis.toFixed(3);
      }

      for (let i = 0; i < 4; i++) {
        const line = leftLineRefs.current[i];
        if (!line) continue;
        const start = 0.30 + i * 0.04;
        const end = start + 0.14;
        const lt = smoothstep(start, end, smoothScroll);
        const yPct = (1 - lt) * 115;
        const skew = (1 - lt) * 4;
        line.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0) skewY(${skew.toFixed(2)}deg)`;
        line.style.opacity = Math.min(1, lt * 1.25).toFixed(3);
      }

      for (let i = 0; i < 2; i++) {
        const line = rightLineRefs.current[i];
        if (!line) continue;
        const start = 0.36 + i * 0.045;
        const end = start + 0.14;
        const lt = smoothstep(start, end, smoothScroll);
        const yPct = (1 - lt) * 115;
        line.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0)`;
        line.style.opacity = Math.min(1, lt * 1.25).toFixed(3);
      }

      if (ctaWrapRef.current) {
        const ctaIn = smoothstep(0.44, 0.56, smoothScroll);
        const ctaT = ctaIn * exitFade;
        ctaWrapRef.current.style.opacity = ctaT.toFixed(3);
        ctaWrapRef.current.style.transform = `translate3d(0, ${((1 - ctaIn) * 24).toFixed(2)}px, 0)`;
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

        {/* Coquette warm golden-amber light glow emanating from the Edison bulb when Thinker forms */}
        <div
          ref={bulbHaloRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[6] h-[340px] w-[340px] sm:h-[420px] sm:w-[420px] opacity-0 will-change-transform"
          style={{
            background:
              "radial-gradient(circle at center, rgba(255,236,156,0.42) 0%, rgba(255,196,72,0.24) 24%, rgba(235,148,36,0.09) 52%, transparent 74%)",
          }}
        />

        {/* Incandescent golden burst flash right when the lightbulb explodes on scroll exit */}
        <div
          ref={bulbBlastFlashRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[15] h-[280px] w-[280px] sm:h-[360px] sm:w-[360px] opacity-0 will-change-transform"
          style={{
            background:
              "radial-gradient(circle at center, rgba(255,250,220,0.85) 0%, rgba(255,212,86,0.52) 28%, rgba(255,145,28,0.18) 56%, transparent 76%)",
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

        {/* WebGL2 3D Sculpted Floating Glyphs -> Convergence -> Lightbulb Explosion Dissolve */}
        <div className="absolute inset-0 z-[11] pointer-events-none">
          <HeroThinkerWebGL
            scrollProgressRef={scrollProgressRef}
            mouseParallaxRef={mouseParallaxRef}
            imageSrc="/Thinkerr.jpeg"
            cellSize={6.5}
          />
        </div>

        {/* 100% EXACT ORIGINAL Canvas2D Rodin's Thinker (pixel-for-pixel untouched ASCII design!) */}
        <div
          ref={originalThinkerWrapRef}
          className="absolute inset-0 z-[13] opacity-0 pointer-events-none will-change-opacity"
        >
          <AsciiCanvas
            imageSrc="/Thinkerr.jpeg"
            cellSize={6.5}
            alignCenter
            scrollProgressRef={scrollProgressRef}
            parallaxRef={mouseParallaxRef}
            bulbAnchorRef={bulbAnchorRef}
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

          {/* Scroll to explore cue (bottom-right, clean Lusion layout) */}
          <div className="mt-3 sm:mt-4 flex items-center justify-end">
            <button
              ref={scrollCueRef}
              type="button"
              onClick={handleScrollToThinker}
              className="group flex items-center gap-3 font-mono text-[11px] sm:text-xs font-medium tracking-[0.22em] uppercase text-[#eeeeee]/85 hover:text-[#e6d4be] transition-colors cursor-pointer pointer-events-auto will-change-transform"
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

        {/* Act 2: Editorial Manifesto + CTA flanking the exact original Thinker */}
        <div
          ref={act2BlockRef}
          className="absolute inset-x-0 bottom-0 z-[20] opacity-0 pointer-events-none"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
            paddingBottom: "clamp(24px, 4.2vh, 48px)",
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-56 sm:h-48 -z-10"
            style={{
              background:
                "linear-gradient(to top, rgba(20,19,20,0.9) 0%, rgba(20,19,20,0.4) 58%, transparent 100%)",
            }}
          />

          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            {/* Bottom-left: Stacked Editorial Agency Manifesto */}
            <div className="max-w-[480px] pointer-events-none">
              <div className="flex flex-col space-y-0.5 sm:space-y-1">
                {leftManifestoLines.map((line, i) => (
                  <span key={line.text} className="block overflow-hidden py-[1px]">
                    <span
                      ref={(el) => {
                        leftLineRefs.current[i] = el;
                      }}
                      className={`block will-change-transform uppercase leading-[1.04] tracking-[-0.025em] ${
                        line.italic
                          ? "font-sans italic font-light text-[20px] sm:text-[26px] lg:text-[31px] xl:text-[35px] text-[#e6d4be]"
                          : line.accent
                          ? "font-sans font-bold text-[24px] sm:text-[32px] lg:text-[38px] xl:text-[43px] text-[#e6d4be]"
                          : "font-sans font-medium text-[20px] sm:text-[26px] lg:text-[31px] xl:text-[35px] text-[#f5f4f2]"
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
                      className={`block will-change-transform font-sans italic uppercase leading-[1.06] tracking-[-0.02em] text-[19px] sm:text-[24px] lg:text-[29px] xl:text-[33px] ${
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
