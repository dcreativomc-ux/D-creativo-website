"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import type { ServiceItem } from "@/data/services";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import { useLanguage } from "@/context/LanguageContext";

interface ServiceEditorialHeroProps {
  service: ServiceItem;
  onBack: () => void;
  onQuote: () => void;
}

/**
 * Full-bleed sticky parallax photo hero inspired by editorial case-study pages:
 * the service photograph fills the viewport and stays visible as you scroll,
 * with the oversized white service title emerging cleanly across the bottom edge
 * right before transitioning into the light #f4f3ef overview band.
 */
export default function ServiceEditorialHero({
  service,
  onBack,
  onQuote,
}: ServiceEditorialHeroProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);
  const { lang } = useLanguage();
  const [isTitleSolid, setIsTitleSolid] = useState(false);
  const [sweepKey, setSweepKey] = useState(1);

  // Subtle ambient sweep every 6s so it stays noticeable without breaking on hover
  useEffect(() => {
    const interval = setInterval(() => {
      setSweepKey((k) => k + 1);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const wrap = wrapperRef.current;
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      const total = Math.max(1, wrap.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, -rect.top / total));

      // Subtle depth zoom on the background photo (GPU transform only, negative inset prevents edge gaps)
      if (bgRef.current) {
        const scale = 1.04 + progress * 0.08;
        const ty = progress * 24;
        bgRef.current.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      }

      // Giant title rises gently from inside the safe bottom area (big & crisp on mobile from load)
      if (titleRef.current) {
        const rise = (1 - Math.min(1, progress * 1.45)) * 18;
        const opacity = Math.min(1, 0.72 + progress * 0.35);
        titleRef.current.style.transform = `translate3d(0, ${rise.toFixed(1)}px, 0)`;
        titleRef.current.style.opacity = opacity.toFixed(3);
      }

      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = String(Math.max(0, 1 - progress * 3.5));
      }

      setIsTitleSolid(progress >= 0.45);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      {/* Scrollable container with sticky full-bleed photograph */}
      <div ref={wrapperRef} className="relative h-[125svh] w-full bg-[#141314]">
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#141314]">
          {/* Parallax full-bleed background image */}
          <div
            ref={bgRef}
            className="absolute -inset-4 will-change-transform"
          >
            <Image
              src={service.image}
              alt={service.title}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
            />
          </div>

          {/* Subtle dark vignette for navbar and emerging title legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/5 to-black/45"
          />

          {/* Top-left back link */}
          <div
            className="absolute top-24 sm:top-28 left-0 right-0 z-20"
            style={{
              paddingLeft: "clamp(20px, 3vw, 48px)",
              paddingRight: "clamp(20px, 3vw, 48px)",
            }}
          >
            <button
              type="button"
              onClick={onBack}
              className="group inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] uppercase text-white/85 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
              <span>{lang === "es" ? "Volver a servicios" : "Back to services"}</span>
            </button>
          </div>

          {/* Giant white title emerging along the bottom edge */}
          <div
            ref={titleRef}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 overflow-hidden will-change-transform"
            style={{
              paddingLeft: "clamp(16px, 2.5vw, 40px)",
              paddingRight: "clamp(16px, 2.5vw, 40px)",
            }}
          >
            <h1
              key={`sweep-${sweepKey}-${isTitleSolid}`}
              className={`font-sans font-bold uppercase text-white tracking-[-0.04em] leading-[0.88] sm:leading-[0.84] text-[clamp(2.8rem,12.5vw,11rem)] select-none pb-10 sm:pb-4 ${
                isTitleSolid
                  ? "card-title-shimmer-dark-sweep"
                  : "hero-title-shimmer-white"
              }`}
            >
              {service.title}
            </h1>
          </div>

          {/* Subtle scroll indicator that fades as you scroll */}
          <div
            ref={scrollHintRef}
            className="pointer-events-none hidden sm:flex items-center gap-2 absolute top-24 sm:top-28 right-[clamp(20px,3vw,48px)] z-20 font-mono text-[10px] tracking-[0.2em] text-white/75 uppercase"
          >
            <span>Scroll</span>
            <span>↓</span>
          </div>

          {/* Bottom scroll progress hairline */}
          <div
            ref={progressRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-[2px] origin-left bg-[#e6d4be]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>

      {/* Light Editorial Overview Band (Powerade-inspired 2-column split) */}
      <section
        className="relative z-10 w-full bg-[#f4f3ef] text-[#141314] py-16 sm:py-24 border-b border-black/10"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-[0.85fr_1.15fr] gap-12 lg:gap-16 items-start">
          {/* Left: Service Name, CTA & Meta Table */}
          <div>
            <h2 className="font-[family-name:var(--font-dm-serif-display)] text-4xl sm:text-5xl font-normal tracking-[-0.025em] leading-[1.05] text-[#141314] uppercase">
              {service.title}
            </h2>

            <div className="mt-7">
              <InteractiveCtaButton
                text={lang === "es" ? "COTIZAR SERVICIO" : "GET A QUOTE"}
                onClick={onQuote}
              />
            </div>

            <div className="mt-10 border-t border-black/15 divide-y divide-black/15 font-mono text-xs tracking-[0.12em] uppercase">
              <div className="py-3.5 flex items-center justify-between gap-4">
                <span className="text-[#666566]">{lang === "es" ? "Agencia" : "Agency"}</span>
                <span className="text-[#141314] font-semibold">D-CREATIVO</span>
              </div>
              {service.tags.map((tag) => (
                <div key={tag} className="py-3.5 flex items-center justify-between gap-4">
                  <span className="text-[#666566]">{lang === "es" ? "Especialidad" : "Specialty"}</span>
                  <span className="text-[#141314] text-right">{tag}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Editorial Lead & Full Description */}
          <div className="lg:pt-2">
            <h3 className="font-sans text-2xl sm:text-4xl font-semibold tracking-[-0.025em] leading-[1.18] text-[#141314] pb-8 border-b border-black/15">
              {service.summary}
            </h3>

            <p className="mt-8 font-sans text-base sm:text-lg text-[#3a393a] leading-relaxed">
              {service.description}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
