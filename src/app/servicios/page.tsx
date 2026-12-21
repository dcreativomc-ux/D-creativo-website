"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Columns2, Grid2x2, LayoutGrid } from "lucide-react";
import FooterSection from "@/components/FooterSection";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import GlitchText from "@/components/GlitchText";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";
import { SERVICES } from "@/data/services";
import { getLocalizedService } from "@/data/services-i18n";

export default function ServiciosPage() {
  // trackIndex: 1..SERVICES.length are real slides; 0 is clone of last, SERVICES.length + 1 is clone of first
  const [trackIndex, setTrackIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [isDeliverablesOpen, setIsDeliverablesOpen] = useState(true);
  const [viewMode, setViewMode] = useState<"carousel" | "grid2" | "grid3">("carousel");
  const [hoveredGridIdx, setHoveredGridIdx] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [indexDotSpin, setIndexDotSpin] = useState(0);
  const [jumpKey, setJumpKey] = useState(0);
  const [sparkKey, setSparkKey] = useState(0);
  const prevActiveIdxRef = React.useRef(0);
  const serviceTabsRef = React.useRef<HTMLElement | null>(null);
  const footerCurtainInnerRef = React.useRef<HTMLDivElement | null>(null);
  const footerCurtainRef = React.useRef<HTMLDivElement | null>(null);
  const router = useRouter();
  const { triggerPageTransition, replayPreloader } = usePreloader();
  const { lang } = useLanguage();
  const localizedServices = SERVICES.map((s) => getLocalizedService(s, lang));

  const activeIndex =
    (trackIndex - 1 + SERVICES.length) % SERVICES.length;

  useEffect(() => {
    const prev = prevActiveIdxRef.current;
    if (activeIndex !== prev) {
      let delta = activeIndex - prev;
      // Handle infinite wrap cleanly (4 -> 0 moves forward, 0 -> 4 moves backward)
      if (delta === -(SERVICES.length - 1)) delta = 1;
      else if (delta === SERVICES.length - 1) delta = -1;
      setIndexDotSpin((s) => s + delta * 360);
      setJumpKey((k) => k + 1);
      prevActiveIdxRef.current = activeIndex;

      // Trigger subtle ASCII sparks right as the square lands (~58% of 720ms)
      const sparkTimer = setTimeout(() => {
        setSparkKey((k) => k + 1);
      }, 410);
      return () => clearTimeout(sparkTimer);
    }
  }, [activeIndex]);

  const extendedServices = [
    localizedServices[localizedServices.length - 1],
    ...localizedServices,
    localizedServices[0],
  ];

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setIsDeliverablesOpen(false);
    }
    return () => cancelAnimationFrame(id);
  }, []);

  const goToService = useCallback((idx: number) => {
    setIsTransitioning(true);
    setTrackIndex(idx + 1);
  }, []);

  const prevSlide = useCallback(() => {
    setIsTransitioning(true);
    setTrackIndex((prev) => (prev <= 0 ? 0 : prev - 1));
  }, []);

  const nextSlide = useCallback(() => {
    setIsTransitioning(true);
    setTrackIndex((prev) =>
      prev >= SERVICES.length + 1 ? SERVICES.length + 1 : prev + 1
    );
  }, []);

  const handleTrackTransitionEnd = useCallback(
    (e: React.TransitionEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget) return;
      if (trackIndex === 0) {
        setIsTransitioning(false);
        setTrackIndex(SERVICES.length);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setIsTransitioning(true));
        });
      } else if (trackIndex === SERVICES.length + 1) {
        setIsTransitioning(false);
        setTrackIndex(1);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => setIsTransitioning(true));
        });
      }
    },
    [trackIndex]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== "carousel") return;
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, prevSlide, nextSlide]);

  // GPU-composited curtain reveal for the dark footer (safe for any viewport height and keeps Header intact)
  useEffect(() => {
    let rafId: number | null = null;

    const updateCurtain = () => {
      rafId = null;
      const wrapper = footerCurtainRef.current;
      const inner = footerCurtainInnerRef.current;
      if (!wrapper || !inner) return;

      const rect = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 when the top of the footer wrapper is just entering the bottom of the viewport,
      // 1 once the footer wrapper top reaches the top of the viewport (fully revealed).
      const progress = Math.min(Math.max((vh - rect.top) / vh, 0), 1);
      const offsetY = (1 - progress) * -32; // starts slightly tucked under the white curtain
      inner.style.transform = `translate3d(0, ${offsetY.toFixed(2)}%, 0)`;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateCurtain);
      }
    };

    updateCurtain();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const activeService = localizedServices[activeIndex];

  return (
    <div className="relative min-h-screen w-full bg-[#141314] text-[#141314]">
      <div className="relative z-10 bg-[#f4f3ef] shadow-[0_28px_70px_rgba(0,0,0,0.45)]">
      {/* Light Editorial Hero */}
      <section
        className="pt-32 sm:pt-40 pb-10 sm:pb-14 text-center"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div className="mx-auto max-w-4xl">
          <h1
            className="relative inline-block font-[family-name:var(--font-dm-serif-display)] text-5xl sm:text-7xl lg:text-[92px] font-normal tracking-[-0.03em] leading-[1.02] text-[#141314] uppercase"
          >
            {mounted && (
              <>
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[#e6d4be] z-20 pointer-events-none animate-block-reveal"
                  style={{
                    borderLeft: "6px solid #141314",
                    width: "100%",
                  }}
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[#141314] z-10 pointer-events-none animate-block-reveal"
                  style={{
                    width: "100%",
                    animationDelay: "95ms",
                  }}
                />
              </>
            )}
            <span
              className="inline-block transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? "translateY(0px)" : "translateY(14px)",
                transitionDelay: "180ms",
              }}
            >
              {lang === "es" ? "SERVICIOS" : "SERVICES"}
            </span>
          </h1>

          <div className="relative mx-auto mt-5 max-w-xl overflow-hidden">
            {mounted && (
              <>
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[#e6d4be] z-20 pointer-events-none animate-block-reveal"
                  style={{
                    borderLeft: "4px solid #141314",
                    width: "100%",
                    animationDelay: "220ms",
                  }}
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[#141314] z-10 pointer-events-none animate-block-reveal"
                  style={{
                    width: "100%",
                    animationDelay: "315ms",
                  }}
                />
              </>
            )}
            <p
              className="font-sans text-sm sm:text-base text-[#525152] leading-relaxed transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? "translateY(0px)" : "translateY(14px)",
                transitionDelay: "400ms",
              }}
            >
              {lang === "es"
                ? "Estrategia, branding, contenido audiovisual y desarrollo web diseñados para que tu marca destaque y venda más."
                : "Strategy, branding, audiovisual content, and web development built to help your brand stand out and convert."}
            </p>
          </div>
        </div>
      </section>

      {/* Quick Service Index List (desktop only — keeps mobile super minimalist like the reference) */}
      <section
        ref={serviceTabsRef}
        className="hidden lg:block pb-5 scroll-mt-[90px]"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div
          className={`relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-black/10 bg-white divide-y sm:divide-y-0 sm:divide-x divide-black/10 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
          }`}
        >
          {/* Single traveling active square that dips downward in an arc and lands on the next */}
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute top-0 left-0 h-full w-1/5 z-20 transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
            }}
          >
            <span
              key={jumpKey}
              className={`absolute bottom-4 right-4 block ${jumpKey > 0 ? "animate-square-arc-jump-down" : ""}`}
            >
              <span
                className="block h-3 w-3 bg-[#e6d4be] transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `rotate(${indexDotSpin}deg)`,
                }}
              />
            </span>
            {sparkKey > 0 && (
              <span key={`sparks-${sparkKey}`} className="pointer-events-none absolute bottom-4 right-4 h-3 w-3">
                {[
                  { char: "*", x: -16, y: 12 },
                  { char: "·", x: 14, y: 16 },
                  { char: "+", x: -22, y: 4 },
                  { char: "°", x: 20, y: 6 },
                  { char: "░", x: -6, y: 20 },
                  { char: "·", x: 8, y: 10 },
                ].map((sp, i) => (
                  <span
                    key={i}
                    className="absolute left-1/2 top-1/2 font-mono text-[10px] leading-none text-[#e6d4be] animate-landing-spark"
                    style={
                      {
                        "--sx": `${sp.x}px`,
                        "--sy": `${sp.y}px`,
                      } as React.CSSProperties
                    }
                  >
                    {sp.char}
                  </span>
                ))}
              </span>
            )}
          </div>

          {localizedServices.map((srv, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={srv.number}
                type="button"
                onClick={() => {
                  goToService(idx);
                  if (viewMode !== "carousel") setViewMode("carousel");
                }}
                className={`group flex items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-300 cursor-pointer ${
                  isActive
                    ? "bg-[#141314] text-[#e6d4be]"
                    : "bg-white text-[#141314] hover:bg-[#f4f3ef]"
                }`}
              >
                <div className="min-w-0 pr-5">
                  <span
                    className={`block font-mono text-[10px] tracking-[0.16em] uppercase mb-1 ${
                      isActive ? "text-[#e6d4be]/75" : "text-[#666566]"
                    }`}
                  >
                    {srv.number}
                  </span>
                  <span className="block font-sans text-xs sm:text-[13px] font-bold tracking-[0.04em] uppercase leading-snug">
                    {srv.title}
                  </span>
                </div>
                {isActive && (
                  <span
                    key={`m-dot-${jumpKey}`}
                    className={`lg:hidden relative mt-1 inline-block h-2.5 w-2.5 shrink-0 ${
                      jumpKey > 0 ? "animate-square-arc-jump" : ""
                    }`}
                  >
                    <span
                      className="block h-full w-full bg-[#e6d4be] transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        transform: `rotate(${indexDotSpin}deg)`,
                      }}
                    />
                    {sparkKey > 0 && (
                      <span
                        key={`m-sparks-${sparkKey}`}
                        className="pointer-events-none absolute inset-0"
                      >
                        {[
                          { char: "*", x: -12, y: -12 },
                          { char: "·", x: 12, y: -14 },
                          { char: "+", x: -16, y: -2 },
                          { char: "°", x: 14, y: -4 },
                        ].map((sp, i) => (
                          <span
                            key={i}
                            className="absolute left-1/2 top-1/2 font-mono text-[9px] leading-none text-[#e6d4be] animate-landing-spark"
                            style={
                              {
                                "--sx": `${sp.x}px`,
                                "--sy": `${sp.y}px`,
                              } as React.CSSProperties
                            }
                          >
                            {sp.char}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Carousel Controls Bar (Good-Fella Inspired) */}
      <section
        className="pb-8"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div
          className={`flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center gap-5 lg:gap-6 border-y border-black/10 py-5 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          {/* Left: Active Service Title (centered on mobile & iPad portrait) */}
          <div className="flex items-center justify-center lg:justify-start self-center lg:self-auto">
            <span className="font-mono text-xs tracking-[0.14em] text-[#141314] font-semibold uppercase">
              {activeService.title}
            </span>
          </div>

          {/* Center: Clickable Thumbnail Strip (sweeps out in grid mode) */}
          <div
            className={`relative flex items-center justify-center max-w-full py-1.5 px-1 pb-8 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              viewMode === "carousel"
                ? "opacity-100 scale-100 translate-y-0"
                : "opacity-0 scale-95 -translate-y-2 pointer-events-none"
            }`}
            aria-hidden={viewMode !== "carousel"}
          >
            <div className="relative flex items-center gap-2.5">
              {localizedServices.map((srv, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={srv.number}
                    type="button"
                    onClick={() => {
                      goToService(idx);
                      if (viewMode !== "carousel") setViewMode("carousel");
                    }}
                    aria-label={`Ver servicio ${srv.title}`}
                    className="group flex flex-col items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <div
                      className={`relative h-11 w-16 sm:h-12 sm:w-20 overflow-hidden border transition-all duration-300 ${
                        isActive
                          ? "border-[#141314] ring-1 ring-[#141314] scale-105 opacity-100"
                          : "border-black/15 opacity-55 hover:opacity-90"
                      }`}
                    >
                      <Image
                        src={srv.image}
                        alt={srv.title}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                  </button>
                );
              })}

              {/* Single traveling black square under thumbnails that moves in a downward U-arc */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 left-0 h-1.5 transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `calc((100% - ${(localizedServices.length - 1) * 10}px) / ${localizedServices.length})`,
                  transform: `translate3d(calc(${activeIndex * 100}% + ${activeIndex * 10}px), 0, 0)`,
                }}
              >
                <span
                  key={`thumb-u-${jumpKey}`}
                  className={`mx-auto block h-1.5 w-1.5 bg-[#141314] ${
                    jumpKey > 0 ? "animate-thumb-u-arc" : ""
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Right: View Switcher & Prev / Next Arrows (centered on mobile & iPad portrait) */}
          <div className="flex items-center justify-center lg:justify-end gap-2 self-center lg:self-auto">
            <button
              type="button"
              onClick={() => setViewMode("carousel")}
              aria-label="Vista carrusel"
              className={`hidden md:flex h-10 w-10 items-center justify-center border transition-colors cursor-pointer ${
                viewMode === "carousel"
                  ? "bg-[#141314] text-[#e6d4be] border-[#141314]"
                  : "bg-white text-[#141314] border-black/15 hover:border-[#141314]"
              }`}
            >
              <Columns2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid2")}
              aria-label="Vista cuadrícula 2 columnas"
              className={`hidden md:flex h-10 w-10 items-center justify-center border transition-colors cursor-pointer ${
                viewMode === "grid2"
                  ? "bg-[#141314] text-[#e6d4be] border-[#141314]"
                  : "bg-white text-[#141314] border-black/15 hover:border-[#141314]"
              }`}
            >
              <Grid2x2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid3")}
              aria-label="Vista cuadrícula 3 columnas"
              className={`hidden lg:flex h-10 w-10 items-center justify-center border transition-colors cursor-pointer ${
                viewMode === "grid3"
                  ? "bg-[#141314] text-[#e6d4be] border-[#141314]"
                  : "bg-white text-[#141314] border-black/15 hover:border-[#141314]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>

            <div
              className={`flex items-center gap-1.5 overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                viewMode === "carousel"
                  ? "max-w-[100px] ml-2 opacity-100 translate-x-0"
                  : "max-w-0 ml-0 opacity-0 translate-x-3 pointer-events-none"
              }`}
              aria-hidden={viewMode !== "carousel"}
            >
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Servicio anterior"
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-black/15 bg-white text-[#141314] hover:bg-[#141314] hover:text-[#e6d4be] transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Siguiente servicio"
                className="flex h-10 w-10 shrink-0 items-center justify-center border border-black/15 bg-white text-[#141314] hover:bg-[#141314] hover:text-[#e6d4be] transition-colors cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Carousel or Grid Content */}
      {viewMode === "carousel" ? (
        <section className="w-full overflow-hidden pb-20">
          {/* Interactive Horizontal Track (infinite loop with cloned ends) */}
          <div
            onTransitionEnd={handleTrackTransitionEnd}
            className={`flex will-change-transform ${
              isTransitioning
                ? "transition-transform duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                : "transition-none"
            }`}
            style={{
              transform: `translate3d(-${trackIndex * 100}%, 0, 0)`,
            }}
          >
            {extendedServices.map((srv, idx) => {
              const isCurrentSlide = idx === trackIndex;
              return (
                <div
                  key={`${srv.number}-${idx}`}
                  className="w-full shrink-0"
                  style={{
                    paddingLeft: "clamp(20px, 3vw, 48px)",
                    paddingRight: "clamp(20px, 3vw, 48px)",
                  }}
                >
                  <div
                    className={`grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] lg:min-h-[580px] border border-black/10 bg-white shadow-[0_20px_50px_rgba(0,0,0,0.06)] overflow-hidden transition-[opacity,transform] duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isCurrentSlide
                        ? "opacity-100 scale-100"
                        : "opacity-55 scale-[0.985]"
                    }`}
                  >
                    {/* Left Visual Showcase (click image or title to open service detail) */}
                    <div
                      role="link"
                      tabIndex={0}
                      onClick={() =>
                        triggerPageTransition(() => {
                          router.push(`/servicios/${srv.slug}`);
                        })
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          triggerPageTransition(() => {
                            router.push(`/servicios/${srv.slug}`);
                          });
                        }
                      }}
                      className="relative h-[220px] sm:h-[360px] lg:h-auto lg:min-h-[580px] w-full overflow-hidden bg-[#141314] group cursor-pointer"
                    >
                      <Image
                        src={srv.image}
                        alt={srv.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 55vw"
                        className="object-cover transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                        loading={idx <= 2 ? "eager" : undefined}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                      <div className="absolute top-6 left-6 bg-[#141314]/90 text-[#e6d4be] font-mono text-sm font-bold px-3.5 py-1.5 tracking-[0.16em]">
                        {srv.number}
                      </div>
                      <div className="absolute bottom-6 left-6 right-6">
                        <h2 className="font-sans text-3xl sm:text-5xl font-bold tracking-tight text-white uppercase">
                          {srv.title}
                        </h2>
                      </div>
                    </div>

                    {/* Right Interactive Details */}
                    <div className="flex flex-col justify-between p-5 sm:p-10 lg:p-11 bg-white lg:h-full">
                      <div>
                        {/* Mobile card-level Prev/Next controls (outside the photo so they clearly switch the whole card) */}
                        <div className="flex lg:hidden items-center justify-between gap-3 pb-3.5 mb-4 border-b border-black/10">
                          <span className="font-mono text-[11px] tracking-[0.16em] text-[#666566] uppercase">
                            {srv.number} / 0{SERVICES.length}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              aria-label="Servicio anterior"
                              onClick={prevSlide}
                              className="grid h-9 w-9 place-items-center border border-black/15 bg-[#f4f3ef] text-[#141314] active:scale-95 transition-transform cursor-pointer"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Siguiente servicio"
                              onClick={nextSlide}
                              className="grid h-9 w-9 place-items-center border border-black/15 bg-[#f4f3ef] text-[#141314] active:scale-95 transition-transform cursor-pointer"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        <p className="font-sans text-sm sm:text-lg text-[#3a393a] leading-relaxed mb-4 sm:mb-6">
                          {srv.summary}
                        </p>

                        {/* Sharp 90-degree uppercase rectangular tags (2-col compact on mobile) */}
                        <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5 mb-5 sm:mb-6">
                          {srv.tags.map((tag) => (
                            <div
                              key={tag}
                              className="border border-black/15 bg-[#f4f3ef] px-2.5 py-2 sm:px-3.5 sm:py-2.5 font-mono text-[10px] sm:text-xs tracking-[0.08em] sm:tracking-[0.12em] text-[#141314] uppercase leading-tight"
                            >
                              + {tag}
                            </div>
                          ))}
                        </div>

                        {/* Interactive Deliverables Toggle */}
                        <button
                          type="button"
                          onClick={() => setIsDeliverablesOpen((prev) => !prev)}
                          className="font-mono text-xs tracking-[0.16em] uppercase text-[#141314] border-b border-[#141314] pb-1 hover:text-[#665a48] hover:border-[#665a48] transition-colors cursor-pointer"
                        >
                            {isDeliverablesOpen
                              ? lang === "es"
                                ? "ENTREGABLES −"
                                : "DELIVERABLES −"
                              : lang === "es"
                                ? "VER ENTREGABLES +"
                                : "VIEW DELIVERABLES +"}
                        </button>

                        <div
                          className={`grid transition-[grid-template-rows,opacity,margin] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isDeliverablesOpen
                              ? "grid-rows-[1fr] opacity-100 mt-4"
                              : "grid-rows-[0fr] opacity-0 mt-0"
                          }`}
                        >
                          <div className="overflow-hidden">
                            <ul className="space-y-2 font-sans text-sm sm:text-base text-[#141314]">
                              {srv.deliverables.map((del, delIdx) => (
                                <li
                                  key={del}
                                  className={`before:mr-2.5 before:font-mono before:font-bold before:text-[#141314] before:content-['■'] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                    isDeliverablesOpen
                                      ? "opacity-100 translate-y-0"
                                      : "opacity-0 -translate-y-2"
                                  }`}
                                  style={{
                                    transitionDelay: isDeliverablesOpen
                                      ? `${delIdx * 80}ms`
                                      : `${(srv.deliverables.length - 1 - delIdx) * 45}ms`,
                                  }}
                                >
                                  {del}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div className="mt-8 pt-6 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <InteractiveCtaButton
                            text={lang === "es" ? "COTIZAR SERVICIO" : "GET A QUOTE"}
                            onClick={() =>
                              triggerPageTransition(() => {
                                replayPreloader();
                                router.push("/contacto");
                              })
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              triggerPageTransition(() => {
                                router.push(`/servicios/${srv.slug}`);
                              })
                            }
                            className="font-mono text-xs tracking-[0.16em] uppercase text-[#141314] border-b border-[#141314] pb-1 hover:text-[#665a48] hover:border-[#665a48] transition-colors cursor-pointer"
                          >
                            {lang === "es" ? "VER DETALLE →" : "VIEW DETAILS →"}
                          </button>
                        </div>
                        <div className="hidden lg:flex items-center gap-2 font-mono text-xs text-[#666566]">
                          <button
                            type="button"
                            onClick={prevSlide}
                            className="hover:text-[#141314] cursor-pointer px-2 py-1"
                          >
                            {lang === "es" ? "← ANTERIOR" : "← PREV"}
                          </button>
                          <span>/</span>
                          <button
                            type="button"
                            onClick={nextSlide}
                            className="hover:text-[#141314] cursor-pointer px-2 py-1"
                          >
                            {lang === "es" ? "SIGUIENTE →" : "NEXT →"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        /* Grid View */
        <section
          className="pb-20"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
          }}
        >
          <div
            className={`grid grid-cols-1 gap-6 ${
              viewMode === "grid3" ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2"
            }`}
          >
            {SERVICES.map((srv, idx) => (
              <div
                key={srv.number}
                onClick={() => {
                  triggerPageTransition(() => {
                    router.push(`/servicios/${srv.slug}`);
                  });
                }}
                onMouseEnter={() => setHoveredGridIdx(idx)}
                onMouseLeave={() => setHoveredGridIdx(null)}
                style={{
                  animationDelay: `${idx * 85}ms`,
                }}
                className="group cursor-pointer border border-black/10 bg-white overflow-hidden transition-[transform,box-shadow] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 shadow-sm hover:shadow-[0_18px_40px_rgba(0,0,0,0.08)] animate-grid-card-reveal flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-[#141314]">
                    <Image
                      src={srv.image}
                      alt={srv.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                    />
                    <span className="absolute top-4 left-4 bg-[#141314]/90 text-[#e6d4be] font-mono text-xs font-bold px-2.5 py-1 transition-transform duration-300 group-hover:translate-x-1">
                      {srv.number}
                    </span>
                  </div>
                  <div className="p-6 sm:p-7 space-y-4">
                    <h3 className="font-sans text-2xl sm:text-3xl font-bold text-[#141314] uppercase">
                      <GlitchText
                        text={srv.title}
                        active={hoveredGridIdx === idx}
                        waveColorClass="text-[#a89070]"
                      />
                    </h3>
                    <p className="font-sans text-sm sm:text-base text-[#525152] leading-relaxed">
                      {srv.summary}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {srv.tags.map((tag) => (
                        <div
                          key={tag}
                          className="border border-black/10 bg-[#f4f3ef] px-3 py-1.5 font-mono text-[11px] tracking-[0.1em] text-[#141314] uppercase"
                        >
                          + {tag}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="px-6 sm:px-7 py-4 border-t border-black/10 flex items-center justify-between font-mono text-xs tracking-[0.14em] text-[#141314] uppercase">
                  <span>{srv.deliverables.length} {lang === "es" ? "ENTREGABLES" : "DELIVERABLES"}</span>
                  <span className="transition-transform duration-300 group-hover:translate-x-1">
                    {lang === "es" ? "EXPLORAR →" : "EXPLORE →"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      </div>

      {/* Curtain Reveal Footer (parallax GPU-composited, zero clipping, preserves Header behavior) */}
      <div
        ref={footerCurtainRef}
        data-footer-boundary
        className="relative z-0 overflow-hidden bg-[#141314]"
      >
        <div
          ref={footerCurtainInnerRef}
          className="will-change-transform"
          style={{ transform: "translate3d(0, -32%, 0)" }}
        >
          <FooterSection />
        </div>
      </div>
    </div>
  );
}
