"use client";

import React, { useEffect, useRef, useState } from "react";
import HeroThinkerUnified from "./HeroThinkerUnified";
import ClientLogos from "./ClientLogos";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";

const BRAND_WORD = "D-CREATIVO";

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Cinematic blur-reveal: translateY + blur + opacity in, subtle lift + blur out.
 * Only transform/opacity are animated, plus a short-lived blur filter that is
 * cleared (`none`) whenever the element is fully visible or hidden.
 */
function applyReveal(
  el: HTMLElement | null,
  s: number,
  inA: number,
  inB: number,
  outA: number,
  outB: number,
  dy = 44,
  blurPx = 14,
  extraX = 0,
  extraRot = 0,
  extraScale = 1
) {
  if (!el) return;
  const tin = smoothstep(inA, inB, s);
  const tout = smoothstep(outA, outB, s);
  const o = tin * (1 - tout);
  if (o < 0.004) {
    el.style.opacity = "0";
    el.style.visibility = "hidden";
    return;
  }
  const blur = (1 - tin) * blurPx + tout * (blurPx * 0.7);
  el.style.visibility = "visible";
  el.style.opacity = o.toFixed(3);
  el.style.transform = `translate3d(${extraX.toFixed(1)}px, ${((1 - tin) * dy - tout * dy * 0.6).toFixed(1)}px, 0) rotate(${extraRot.toFixed(2)}deg) scale(${extraScale.toFixed(4)})`;
  el.style.filter = blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : "none";
}

export default function HeroSection() {
  const { isLoading } = usePreloader();
  const { lang } = useLanguage();
  const [hasRevealed, setHasRevealed] = useState(false);

  const runwayRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const bulbOnRef = useRef(true);

  const brandWrapRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);
  const crosshairsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const beamRef = useRef<HTMLDivElement | null>(null);
  const introRefs = useRef<(HTMLElement | null)[]>([]);
  const ideaRefs = useRef<(HTMLElement | null)[]>([]);
  const leftCalloutRef = useRef<HTMLDivElement | null>(null);
  const rightCalloutRef = useRef<HTMLDivElement | null>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const letterPos = useRef<{ x: number; y: number; k: number }[]>([]);
  const blastOriginRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const timer = setTimeout(() => setHasRevealed(!isLoading), isLoading ? 0 : 80);
    return () => clearTimeout(timer);
  }, [isLoading]);

  useEffect(() => {
    let rafId = 0;
    let smoothScroll = 0;
    let isHeroActive = true;

    const runway = runwayRef.current;
    const hideStage = (scrolledPast: boolean) => {
      const stage = stageRef.current;
      if (stage) {
        stage.style.opacity = "0";
        stage.style.visibility = "hidden";
      }
      smoothScroll = scrolledPast ? 1 : 0;
      scrollProgressRef.current = smoothScroll;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const active = entry?.isIntersecting ?? true;
        isHeroActive = active;
        if (!active && entry) {
          hideStage(entry.boundingClientRect.top < 0);
        }
      },
      { rootMargin: "200px" }
    );
    if (runway) observer.observe(runway);

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!isHeroActive) return;

      let rawScroll = 0;
      let rectBottom = window.innerHeight;
      const el = runwayRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        rectBottom = rect.bottom;
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        rawScroll = clamp01(-rect.top / scrollable);
      }

      // If the user scrolled fast enough that the next section fully covers the viewport,
      // force-hide the fixed hero stage immediately so it can never freeze over the footer.
      if (rectBottom <= 0) {
        hideStage(true);
        return;
      }

      smoothScroll += (rawScroll - smoothScroll) * 0.14;
      if (Math.abs(rawScroll - smoothScroll) < 0.0004) smoothScroll = rawScroll;
      const s = smoothScroll;
      const vwAll = window.innerWidth;
      scrollProgressRef.current = s;

      // Fixed stage: clean fade-out into the next section (Cierre 0.94 - 1.00)
      const stage = stageRef.current;
      if (stage) {
        const stageOut = smoothstep(0.975, 0.999, s);
        stage.style.opacity = (1 - stageOut).toFixed(3);
        stage.style.visibility = rawScroll >= 0.999 && s >= 0.998 ? "hidden" : "visible";
      }

      // 1. Hero 0.00 - 0.14: D-CREATIVO fly-through (scale up + fade + blur)
      const fly = smoothstep(0.0, 0.12, s);
      const wrap = brandWrapRef.current;
      if (wrap) {
        wrap.style.transform = `translate3d(0, ${(-fly * 6).toFixed(2)}vh, 0) scale(${(1 + fly * fly * 3.2).toFixed(3)})`;
        wrap.style.opacity = Math.max(0, 1 - fly * 1.08).toFixed(3);
        wrap.style.filter = fly > 0.01 ? `blur(${(fly * 22).toFixed(1)}px)` : "none";
        wrap.style.visibility = fly >= 0.995 ? "hidden" : "visible";
      }
      if (scrollCueRef.current) {
        const cueOut = smoothstep(0.0, 0.04, s);
        scrollCueRef.current.style.opacity = (1 - cueOut).toFixed(3);
        scrollCueRef.current.style.transform = `translate3d(0, ${(cueOut * 22).toFixed(2)}px, 0)`;
        scrollCueRef.current.style.pointerEvents = cueOut < 0.6 ? "auto" : "none";
      }

      // Crosshair reticle (existing design) — fades with the climax blast
      const exitFade = 1 - smoothstep(0.9, 0.99, s);
      for (let i = 0; i < 5; i++) {
        const ch = crosshairsRef.current[i];
        if (!ch) continue;
        ch.style.transform = `translate3d(0, 0, 0) rotate(${(s * (i % 2 === 0 ? 120 : -120)).toFixed(1)}deg)`;
        ch.style.opacity = ((0.42 - s * 0.14) * exitFade).toFixed(3);
      }

      // 2. Presentación 0.14 - 0.30
      applyReveal(introRefs.current[0], s, 0.09, 0.15, 0.25, 0.29, 54, 16, (s - 0.17) * vwAll * -0.05, 0, 1 + (s - 0.17) * 0.3);
      applyReveal(introRefs.current[1], s, 0.11, 0.17, 0.25, 0.29, 40, 12, (s - 0.17) * vwAll * 0.035, 0, 1);
      applyReveal(introRefs.current[2], s, 0.13, 0.19, 0.25, 0.29, 30, 10, (s - 0.17) * vwAll * -0.02, 0, 1);

      // 3. El Foco 0.30 - 0.50: "Todo empieza con una idea" (words keep drifting with the scroll)
      for (let i = 0; i < 5; i++) {
        applyReveal(
          ideaRefs.current[i],
          s,
          0.25 + i * 0.01,
          0.31 + i * 0.01,
          0.45,
          0.49,
          40,
          14,
          (s - 0.37) * vwAll * 0.07 * (i % 2 === 0 ? 1 : -1) * (0.6 + i * 0.22),
          Math.sin(s * 34 + i * 1.3) * 1.6,
          1 + Math.sin(s * 26 + i) * 0.025
        );
      }

      // 4. Giro de El Pensador 0.50 - 0.78: callouts laterales
      applyReveal(leftCalloutRef.current, s, 0.5, 0.57, 0.69, 0.73, 36, 12, (s - 0.6) * vwAll * -0.06, 0, 1);
      applyReveal(rightCalloutRef.current, s, 0.52, 0.59, 0.69, 0.73, 36, 12, (s - 0.6) * vwAll * 0.06, 0, 1);
      if (beamRef.current) {
        const beamIn = smoothstep(0.5, 0.6, s) * (1 - smoothstep(0.72, 0.8, s));
        beamRef.current.style.opacity = (beamIn * 0.55).toFixed(3);
        beamRef.current.style.transform = `translate3d(0, 0, 0) scaleX(${(0.78 + beamIn * 0.22).toFixed(3)})`;
      }

      // 5. Clímax 0.78 - 0.94 (+ salida en Cierre): "IMPULSA TU MARCA"
      const letters = letterRefs.current;
      const n = letters.length;
      const reveal = smoothstep(0.77, 0.86, s);
      const E = smoothstep(0.9, 0.995, s);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const maxD = Math.hypot(vw, vh);
      const ox = blastOriginRef.current.x || vw * 0.3;
      const oy = blastOriginRef.current.y || vh * 0.3;
      for (let i = 0; i < n; i++) {
        const l = letters[i];
        if (!l) continue;
        const lt = clamp01(reveal * 1.7 - (i / Math.max(1, n)) * 0.7);
        if (lt <= 0.003) {
          l.style.opacity = "0";
          continue;
        }
        const e = 1 - Math.pow(1 - lt, 3);
        let tx = -(1 - e) * vw * 0.12;
        let ty = 0;
        let rot = 0;
        let op = e;
        let blur = (1 - e) * 12;
        const pos = letterPos.current[i];
        if (E > 0.001 && pos) {
          const dx = pos.x - ox;
          const dy = pos.y - oy;
          const dist = Math.hypot(dx, dy) || 1;
          const dn = Math.min(1, dist / maxD);
          const le = clamp01((E - dn * 0.3) / (1 - dn * 0.3));
          const ee = le * le;
          const spd = 0.7 + pos.k * 0.9;
          tx += (dx / dist) * ee * vw * 0.95 * spd;
          ty += (dy / dist) * ee * vw * 0.95 * spd + ee * ee * vh * 0.35;
          rot = (pos.k - 0.5) * 900 * ee;
          op *= 1 - clamp01(le * 1.15);
          blur += le * 8;
        }
        // Life: arrival glow (white-hot -> champagne), idle wave float, 3D tilt on entry
        const glow = (1 - e) * 0.9 + (E > 0.001 ? clamp01(E * 6) * 0.6 : 0);
        if (E <= 0.001) {
          ty += Math.sin(now * 0.0016 + i * 0.55) * 4 * e;
        }
        l.style.textShadow =
          glow > 0.02
            ? `0 0 ${(glow * 34).toFixed(0)}px rgba(255,232,170,${(glow * 0.75).toFixed(2)})`
            : "0 0 22px rgba(230,212,190,0.14)";
        l.style.opacity = op.toFixed(3);
        l.style.transform = `perspective(700px) translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotateY(${((1 - e) * -70).toFixed(1)}deg) rotate(${rot.toFixed(1)}deg) scale(${(1 + (1 - e) * 0.18).toFixed(3)})`;
        l.style.filter = blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : "none";
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const es0 = lang === "es";
  const sloganLines = es0 ? ["IMPULSA TU", "MARCA"] : ["POWER UP YOUR", "BRAND"];
  const sloganKey = sloganLines.join("|");

  useEffect(() => {
    const measure = () => {
      const ls = letterRefs.current;
      const prev = ls.map((l) => (l ? l.style.transform : ""));
      ls.forEach((l) => {
        if (l) l.style.transform = "none";
      });
      letterPos.current = ls.map((l, i) => {
        if (!l) return { x: 0, y: 0, k: 0.5 };
        const r = l.getBoundingClientRect();
        return {
          x: r.left + r.width / 2,
          y: r.top + r.height / 2,
          k: ((i * 7919) % 97) / 97,
        };
      });
      ls.forEach((l, i) => {
        if (l) l.style.transform = prev[i];
      });
    };
    const t = window.setTimeout(measure, 400);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, [sloganKey]);

  const handleScrollDown = () => {
    const el = runwayRef.current;
    if (!el) return;
    const targetY = el.offsetTop + (el.offsetHeight - window.innerHeight) * 0.2;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const es = lang === "es";
  const introTitle = es ? "Somos una agencia de marketing" : "We are a marketing agency";
  const introSub = es
    ? "Estrategia digital y producción audiovisual para marcas que quieren destacar."
    : "Digital strategy and audiovisual production for brands that want to stand out.";
  const ideaWords = es
    ? ["Todo", "empieza", "con", "una", "idea"]
    : ["Everything", "starts", "with", "an", "idea"];
  const leftCallout = es ? "Dirección creativa" : "Creative direction";
  const rightCallout = es ? "Producción audiovisual" : "Audiovisual production";

  return (
    <section
      ref={runwayRef}
      aria-label="Hero D-CREATIVO"
      className="relative w-full h-[1150vh] bg-[#141314] text-[#eeeeee] select-none"
    >
      {/* Fixed full-viewport stage (no sticky): driven by scroll through the tall runway */}
      <div
        ref={stageRef}
        className="fixed inset-0 z-[5] h-[100svh] w-full overflow-hidden bg-[#141314] pointer-events-none"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2]"
          style={{
            background:
              "radial-gradient(circle at 50% 44%, transparent 30%, rgba(20,19,20,0.42) 82%, rgba(20,19,20,0.88) 100%)",
          }}
        />

        <div
          ref={beamRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 bottom-0 z-[4] opacity-0 will-change-transform"
          style={{
            background:
              "radial-gradient(ellipse 28% 66% at 50% 24%, rgba(230,212,190,0.14) 0%, rgba(255,255,255,0.04) 38%, transparent 74%)",
          }}
        />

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

        {/* Unchanged particle engine: floating cloud -> foco -> El Pensador (spin) -> radial blast */}
        <div className="absolute inset-0 z-[12]">
          <HeroThinkerUnified
            scrollProgressRef={scrollProgressRef}
            bulbOnRef={bulbOnRef}
            blastOriginRef={blastOriginRef}
            imageSrc="/Thinkerr.jpeg"
            cellSize={6.5}
            className="w-full h-full"
          />
        </div>

        {/* 1. Hero: monumental wordmark + scroll cue */}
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
          <div className="mb-6 sm:mb-8 flex items-center justify-center">
            <button
              ref={scrollCueRef}
              type="button"
              onClick={handleScrollDown}
              className="group flex flex-col items-center gap-2 bg-transparent border-0 p-0 font-mono text-xs sm:text-[15px] font-medium tracking-[0.3em] uppercase text-[#e6d4be] hover:text-white transition-colors cursor-pointer pointer-events-auto will-change-transform"
            >
              <span>{es ? "SCROLL PARA BAJAR" : "SCROLL DOWN"}</span>
              <svg
                viewBox="0 0 16 10"
                className="h-2.5 w-4 stroke-[#e6d4be] fill-none stroke-[1.5] transition-transform duration-300 group-hover:translate-y-0.5"
                aria-hidden="true"
              >
                <path d="M1 1.5L8 8.5L15 1.5" />
              </svg>
            </button>
          </div>

          <div
            ref={brandWrapRef}
            className="w-full will-change-transform"
            style={{ transformOrigin: "50% 100%" }}
          >
            <h1
              aria-label={BRAND_WORD}
              className="w-full flex items-baseline justify-between font-sans font-bold uppercase text-[#f5f4f2] leading-[0.82] tracking-[-0.045em]"
              style={{ fontSize: "clamp(38px, 13.6vw, 232px)" }}
            >
              {Array.from(BRAND_WORD).map((char, idx) => (
                <span
                  key={`${char}-${idx}`}
                  aria-hidden="true"
                  className={`inline-block ${char === "-" ? "text-[#e6d4be]" : "text-[#f5f4f2]"}`}
                >
                  {char}
                </span>
              ))}
            </h1>
          </div>
        </div>

        {/* 2. Presentación */}
        <div className="absolute inset-0 z-[20] flex flex-col items-center justify-center text-center px-[6vw]">
          <h2
            ref={(el) => {
              introRefs.current[0] = el;
            }}
            className="font-sans font-bold text-[#f5f4f2] opacity-0 will-change-transform"
            style={{
              fontSize: "clamp(2.3rem, 6.6vw, 7rem)",
              lineHeight: 1.02,
              letterSpacing: "-0.04em",
              maxWidth: "16ch",
            }}
          >
            {introTitle}
          </h2>
          <p
            ref={(el) => {
              introRefs.current[1] = el;
            }}
            className="mt-6 sm:mt-8 max-w-[40rem] font-sans font-normal text-[#eeeeee]/70 opacity-0 will-change-transform"
            style={{ fontSize: "clamp(0.95rem, 1.35vw, 1.3rem)", lineHeight: 1.5 }}
          >
            {introSub}
          </p>
          <div
            ref={(el) => {
              introRefs.current[2] = el;
            }}
            className="mt-10 sm:mt-14 w-full flex justify-center opacity-0 will-change-transform"
          >
            <ClientLogos className="max-w-[420px]" />
          </div>
        </div>

        {/* 3. El Foco */}
        <div className="absolute inset-0 z-[20] flex items-end md:items-center justify-start px-[6vw] pb-[12vh] md:pb-0">
          <div
            className="flex flex-wrap font-sans font-bold text-[#f5f4f2]"
            style={{
              maxWidth: "min(88vw, 40rem)",
              columnGap: "0.28em",
              fontSize: "clamp(2.45rem, 5.8vw, 6.2rem)",
              lineHeight: 1.02,
              letterSpacing: "-0.04em",
            }}
          >
            {ideaWords.map((word, i) => (
              <span
                key={word + i}
                ref={(el) => {
                  ideaRefs.current[i] = el;
                }}
                className={`inline-block opacity-0 will-change-transform ${
                  i === ideaWords.length - 1 ? "text-[#e6d4be]" : ""
                }`}
              >
                {word}
              </span>
            ))}
          </div>
        </div>

        {/* 4. Callouts laterales mientras gira El Pensador */}
        <div
          ref={leftCalloutRef}
          className="absolute z-[20] left-[5vw] top-[13%] md:top-1/2 md:-mt-[3.2vw] md:left-[3.5vw] w-[82vw] md:w-[21vw] text-left font-sans font-bold text-[#f5f4f2] opacity-0 will-change-transform"
          style={{ fontSize: "clamp(2.15rem, 6.2vw, 3.6rem)", lineHeight: 1.02, letterSpacing: "-0.035em" }}
        >
          {leftCallout}
        </div>
        <div
          ref={rightCalloutRef}
          className="absolute z-[20] right-[5vw] top-[27%] md:top-1/2 md:-mt-[3.2vw] md:right-[3.5vw] w-[82vw] md:w-[24vw] text-right font-sans font-bold text-[#e6d4be] opacity-0 will-change-transform"
          style={{ fontSize: "clamp(2.15rem, 6.2vw, 3.6rem)", lineHeight: 1.02, letterSpacing: "-0.035em" }}
        >
          {rightCallout}
        </div>

        {/* 5. Clímax: on mobile sits at the bottom under the upside-down bulb; on desktop sits right of Thinker */}
        <div
          aria-label={sloganLines.join(" ")}
          className="absolute z-[22] inset-x-0 bottom-[7vh] md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:left-[48vw] md:right-[2vw] md:inset-x-auto px-[3.5vw] md:px-0 text-center md:text-left pointer-events-none"
        >
          {(() => {
            let idx = 0;
            return sloganLines.map((line, li) => (
              <div
                key={line}
                aria-hidden="true"
                className={`font-sans font-bold uppercase whitespace-nowrap ${
                  li === 0 ? "text-[#f5f4f2]" : "text-[#e6d4be]"
                }`}
                style={{
                  fontSize: es0
                    ? li === 0
                      ? "clamp(2.7rem, min(13.2vw, 7.6vw + 1vh), 9rem)"
                      : "clamp(3.8rem, min(20vw, 11.4vw + 1vh), 14rem)"
                    : li === 0
                      ? "clamp(2.1rem, min(8.8vw, 4.9vw + 0.7vh), 6.2rem)"
                      : "clamp(3.2rem, min(15.5vw, 9vw + 0.9vh), 11rem)",
                  lineHeight: 0.9,
                  letterSpacing: "-0.045em",
                }}
              >
                {Array.from(line).map((ch) => {
                  const i = idx++;
                  return (
                    <span
                      key={i}
                      ref={(el) => {
                        letterRefs.current[i] = el;
                      }}
                      className="inline-block opacity-0 will-change-transform"
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  );
                })}
              </div>
            ));
          })()}
        </div>
      </div>
    </section>
  );
}
