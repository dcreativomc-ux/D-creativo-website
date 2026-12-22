"use client";

import React, { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

interface BrandLogo {
  src: string;
  alt: string;
  widthClass: string;
  heightClass: string;
}

const BRANDS: BrandLogo[] = [
  { src: "/barcelo.svg", alt: "Barceló", widthClass: "w-[138px] sm:w-[172px]", heightClass: "h-9 sm:h-11" },
  { src: "/cemex.svg", alt: "CEMEX", widthClass: "w-[134px] sm:w-[168px]", heightClass: "h-8 sm:h-10" },
  { src: "/honda.svg", alt: "Honda", widthClass: "w-[126px] sm:w-[154px]", heightClass: "h-8 sm:h-10" },
  { src: "/circa.svg", alt: "Circa", widthClass: "w-[118px] sm:w-[144px]", heightClass: "h-8 sm:h-10" },
  { src: "/gurrion-com.svg", alt: "Gurrion", widthClass: "w-[154px] sm:w-[192px]", heightClass: "h-10 sm:h-12" },
  { src: "/ucsa.svg", alt: "UCSA", widthClass: "w-[122px] sm:w-[148px]", heightClass: "h-8 sm:h-10" },
];

// Duplicate twice so one seamless half-track loops infinitely with zero gap on ultra-wide screens
const TRACK_ITEMS = [...BRANDS, ...BRANDS];

export default function BrandsMarqueeSection() {
  const { lang } = useLanguage();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const groupARef = useRef<HTMLDivElement | null>(null);
  const isHoveredRef = useRef(false);

  useEffect(() => {
    isHoveredRef.current = hoveredKey !== null;
  }, [hoveredKey]);

  // Smooth GPU-composited infinite marquee with real scroll-velocity surge & subtle skewX
  useEffect(() => {
    const track = trackRef.current;
    const groupA = groupARef.current;
    if (!track || !groupA) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let offset = 0;
    let scrollBoost = 0;
    let smoothSkew = 0;
    let speedMul = 1;
    let direction = 1; // flips gently with scroll direction

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;

      const curScrollY = window.scrollY;
      const dScroll = curScrollY - lastScrollY;
      lastScrollY = curScrollY;

      if (Math.abs(dScroll) > 0.5) {
        direction = dScroll > 0 ? 1 : -1;
        scrollBoost = Math.min(340, scrollBoost + Math.abs(dScroll) * 3.8);
      }
      scrollBoost *= Math.pow(0.06, dt);

      const targetMul = isHoveredRef.current ? 0.14 : 1;
      speedMul += (targetMul - speedMul) * Math.min(1, dt * 6);

      const baseSpeed = 48; // px/sec silky cruise
      const curSpeed = (baseSpeed * speedMul + scrollBoost * speedMul) * direction;
      offset += curSpeed * dt;

      const loopWidth = groupA.offsetWidth;
      if (loopWidth > 0) {
        if (offset >= loopWidth) offset -= loopWidth;
        else if (offset < 0) offset += loopWidth;
      }

      const targetSkew = Math.max(-9, Math.min(9, (scrollBoost / 46) * direction * speedMul));
      smoothSkew += (targetSkew - smoothSkew) * Math.min(1, dt * 10);

      track.style.transform = `translate3d(${-offset}px, 0, 0) skewX(${smoothSkew.toFixed(2)}deg)`;
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section
      aria-label={lang === "es" ? "Marcas con las que hemos trabajado" : "Brands we have worked with"}
      className="relative z-10 w-full bg-[#141314] py-20 sm:py-28 overflow-hidden select-none"
    >
      {/* Quiet Centered Label (zero box, zero clutter) */}
      <div className="mx-auto max-w-[1440px] px-6 text-center mb-12 sm:mb-16">
        <p className="font-mono text-[10px] sm:text-[11px] tracking-[0.28em] uppercase text-white/38">
          {lang === "es" ? "MARCAS QUE HAN CONFIADO EN NOSOTROS" : "BRANDS WE'VE WORKED WITH"}
        </p>
      </div>

      {/* Edge-Faded Open Canvas Marquee (ZERO cards, ZERO borders, ZERO backgrounds behind logos!) */}
      <div
        className="relative w-full overflow-hidden"
        style={{
          maskImage: "linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(90deg, transparent 0%, black 12%, black 88%, transparent 100%)",
        }}
      >
        <div
          ref={trackRef}
          className="flex w-max items-center will-change-transform"
        >
          {/* Group A (measured for exact infinite wrap width) */}
          <div ref={groupARef} className="flex items-center gap-14 sm:gap-24 pr-14 sm:pr-24">
            {TRACK_ITEMS.map((brand, idx) => {
              const key = `a-${idx}`;
              const isActive = hoveredKey === key;
              const isDimmed = hoveredKey !== null && !isActive;

              return (
                <button
                  key={key}
                  type="button"
                  aria-label={brand.alt}
                  onPointerEnter={() => setHoveredKey(key)}
                  onPointerLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(key)}
                  onBlur={() => setHoveredKey(null)}
                  className={`brand-logo-item relative shrink-0 flex items-center justify-center bg-transparent border-0 p-2 cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isActive
                      ? "opacity-100 scale-115 is-brand-ignited"
                      : isDimmed
                        ? "opacity-15 scale-95"
                        : "opacity-55 hover:opacity-100"
                  }`}
                >
                  <span className={`relative block ${brand.widthClass} ${brand.heightClass}`}>
                    {/* Pure white base SVG mark */}
                    <img
                      src={brand.src}
                      alt={brand.alt}
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className="brand-logo-img absolute inset-0 h-full w-full object-contain brightness-0 invert"
                    />
                    {/* Signature D-CREATIVO electric dual-slice glitch ghost on hover */}
                    <img
                      src={brand.src}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className="brand-logo-ghost-a pointer-events-none absolute inset-0 h-full w-full object-contain brightness-0 invert opacity-0"
                    />
                    <img
                      src={brand.src}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className="brand-logo-ghost-b pointer-events-none absolute inset-0 h-full w-full object-contain brightness-0 invert opacity-0"
                    />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Group B (exact mirror copy for seamless infinite loop) */}
          <div aria-hidden="true" className="flex items-center gap-14 sm:gap-24 pr-14 sm:pr-24">
            {TRACK_ITEMS.map((brand, idx) => {
              const key = `b-${idx}`;
              const isActive = hoveredKey === key;
              const isDimmed = hoveredKey !== null && !isActive;

              return (
                <button
                  key={key}
                  type="button"
                  tabIndex={-1}
                  onPointerEnter={() => setHoveredKey(key)}
                  onPointerLeave={() => setHoveredKey(null)}
                  className={`brand-logo-item relative shrink-0 flex items-center justify-center bg-transparent border-0 p-2 cursor-pointer transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isActive
                      ? "opacity-100 scale-115 is-brand-ignited"
                      : isDimmed
                        ? "opacity-15 scale-95"
                        : "opacity-55 hover:opacity-100"
                  }`}
                >
                  <span className={`relative block ${brand.widthClass} ${brand.heightClass}`}>
                    <img
                      src={brand.src}
                      alt=""
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className="brand-logo-img absolute inset-0 h-full w-full object-contain brightness-0 invert"
                    />
                    <img
                      src={brand.src}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className="brand-logo-ghost-a pointer-events-none absolute inset-0 h-full w-full object-contain brightness-0 invert opacity-0"
                    />
                    <img
                      src={brand.src}
                      alt=""
                      aria-hidden="true"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      className="brand-logo-ghost-b pointer-events-none absolute inset-0 h-full w-full object-contain brightness-0 invert opacity-0"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
