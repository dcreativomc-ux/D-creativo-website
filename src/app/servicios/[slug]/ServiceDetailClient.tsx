"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import FooterSection from "@/components/FooterSection";
import FooterCurtainReveal from "@/components/FooterCurtainReveal";
import ServiceEditorialHero from "@/components/ServiceEditorialHero";
import PrismaticTag from "@/components/PrismaticTag";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import { PerspectiveGallery } from "@/components/ui/perspective-gallery";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";
import { SERVICES, type ServiceItem } from "@/data/services";
import { getLocalizedService } from "@/data/services-i18n";

interface ServiceDetailClientProps {
  service: ServiceItem;
  nextService: ServiceItem;
}

export default function ServiceDetailClient({
  service,
}: ServiceDetailClientProps) {
  const router = useRouter();
  const { triggerPageTransition, replayPreloader } = usePreloader();
  const { lang } = useLanguage();
  const localizedService = getLocalizedService(service, lang);
  const otherServices = SERVICES.filter((s) => s.slug !== service.slug).map((s) =>
    getLocalizedService(s, lang)
  );

  const scopeSectionRef = useRef<HTMLElement | null>(null);
  const [scopeVisible, setScopeVisible] = useState(false);
  const [activeDeliverable, setActiveDeliverable] = useState<number | null>(null);
  const [hoveredOtherIdx, setHoveredOtherIdx] = useState<number | null>(null);
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0 });
  const otherBandRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [service.slug]);

  useEffect(() => {
    const el = scopeSectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setScopeVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.16 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const navigateWithTransition = (href: string, withPreloader = false) => {
    triggerPageTransition(() => {
      if (withPreloader) replayPreloader();
      router.push(href);
    });
  };

  const handleDeliverablePointerMove = (
    e: React.PointerEvent<HTMLLIElement>,
    idx: number
  ) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    e.currentTarget.style.setProperty("--prism-x", `${xPct.toFixed(1)}%`);
    if (activeDeliverable !== idx) setActiveDeliverable(idx);
  };

  const handleOtherPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const rect = otherBandRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPreviewPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div className="relative min-h-screen w-full bg-[#141314] text-[#141314]">
      <div className="relative z-10 bg-[#f4f3ef] shadow-[0_28px_70px_rgba(0,0,0,0.48)]">
        {/* Clean dark editorial hero */}
        <ServiceEditorialHero
          service={localizedService}
          onBack={() => navigateWithTransition("/servicios")}
          onQuote={() => navigateWithTransition(`/contacto?servicio=${service.slug}`, true)}
        />

        {/* 3D Perspective Gallery with Stage Manager inline extension */}
        <PerspectiveGallery
          title={
            lang === "es"
              ? `Proyectos de ${localizedService.title.toLowerCase()}.`
              : `${localizedService.title.toLowerCase()} projects.`
          }
          description={
            lang === "es"
              ? "Haz clic en una pieza para centrarla y vuelve a hacer clic para ver el proyecto."
              : "Click a card to center it and click again to explore the project."
          }
          items={localizedService.gallery}
          onQuote={() => navigateWithTransition(`/contacto?servicio=${service.slug}`, true)}
        />

        {/* Interactive Prismatic Scope ("Qué incluye") & Kinetic Deliverables */}
        <section
          ref={scopeSectionRef}
          data-light-section
          className="relative overflow-hidden py-20 sm:py-28 bg-white"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
          }}
        >
          <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-[0.92fr_1.08fr] gap-14 lg:gap-16 items-start">
            {/* Left: Scope & Translucent Prismatic Tags */}
            <div>
              <p
                className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-3 transition-all duration-700 ease-out"
                style={{
                  opacity: scopeVisible ? 1 : 0,
                  transform: scopeVisible ? "translate3d(0,0,0)" : "translate3d(0,14px,0)",
                }}
              >
                {lang === "es" ? "ALCANCE" : "SCOPE"}
              </p>
              <h2
                className="font-sans text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.035em] leading-[1.0] text-[#141314] uppercase mb-8 transition-all duration-700 ease-out"
                style={{
                  opacity: scopeVisible ? 1 : 0,
                  transform: scopeVisible ? "translate3d(0,0,0)" : "translate3d(0,18px,0)",
                  transitionDelay: "70ms",
                }}
              >
                {lang === "es" ? "Qué incluye" : "What's included"}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {localizedService.tags.map((tag, idx) => (
                  <PrismaticTag
                    key={tag}
                    label={tag}
                    index={idx}
                    visible={scopeVisible}
                  />
                ))}
              </div>
            </div>

            {/* Right: Cursor-Tracked Prismatic Glass Deliverables */}
            <div>
              <p
                className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-4 transition-all duration-700 ease-out"
                style={{
                  opacity: scopeVisible ? 1 : 0,
                  transform: scopeVisible ? "translate3d(0,0,0)" : "translate3d(0,14px,0)",
                }}
              >
                {lang === "es" ? "ENTREGABLES CLAVE" : "KEY DELIVERABLES"}
              </p>

              <ul className="divide-y divide-black/10 border-y border-black/10">
                {localizedService.deliverables.map((del, idx) => {
                  const isActive = activeDeliverable === idx;
                  return (
                    <li
                      key={del}
                      onPointerMove={(e) => handleDeliverablePointerMove(e, idx)}
                      onPointerLeave={() => setActiveDeliverable(null)}
                      onClick={() =>
                        setActiveDeliverable((prev) => (prev === idx ? null : idx))
                      }
                      className="group relative overflow-hidden cursor-pointer select-none py-5 px-3 -mx-3 transition-[opacity,transform,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        opacity: scopeVisible ? 1 : 0,
                        transform: scopeVisible
                          ? "translate3d(0, 0, 0)"
                          : "translate3d(0, 20px, 0)",
                        transitionDelay: scopeVisible ? `${120 + idx * 75}ms` : "0ms",
                      }}
                    >
                      {/* Translucent Prismatic Sweep Spotlight on Hover / Tap */}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 transition-opacity duration-350 ${
                          isActive ? "opacity-100" : "opacity-0"
                        }`}
                        style={{
                          background:
                            "radial-gradient(340px circle at var(--prism-x, 50%) 50%, rgba(126,232,255,0.22) 0%, rgba(206,164,255,0.2) 28%, rgba(255,172,216,0.18) 52%, rgba(230,212,190,0.26) 76%, transparent 100%)",
                        }}
                      />

                      <div className="relative z-10 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <span
                            className={`inline-flex h-7 w-8 shrink-0 items-center justify-center font-mono text-[11px] font-bold tracking-[0.1em] transition-all duration-300 ${
                              isActive
                                ? "bg-[#141314] text-[#e6d4be] scale-105"
                                : "bg-[#f4f3ef] text-[#665a48]"
                            }`}
                          >
                            0{idx + 1}
                          </span>
                          <span
                            className={`font-sans text-base sm:text-lg text-[#141314] transition-transform duration-300 ease-out ${
                              isActive ? "translate-x-2" : "translate-x-0"
                            }`}
                          >
                            {del}
                          </span>
                        </div>

                        <span
                          aria-hidden="true"
                          className={`font-mono text-xs transition-all duration-300 ${
                            isActive
                              ? "opacity-100 translate-x-0 text-[#141314]"
                              : "opacity-0 -translate-x-2 text-[#665a48]"
                          }`}
                        >
                          ✦
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <InteractiveCtaButton
                  text={lang === "es" ? "COTIZAR ESTE SERVICIO" : "QUOTE THIS SERVICE"}
                  onClick={() => navigateWithTransition(`/contacto?servicio=${service.slug}`, true)}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Ecosystem Explorer — Explore the Other 4 Real D-CREATIVO Services
            (replaces the generic "How we work" block with a floating cursor-tracked preview & direct switcher!) */}
        <section
          data-light-section
          className="relative py-20 sm:py-28 bg-[#f4f3ef]"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
          }}
        >
          <div
            ref={otherBandRef}
            onPointerMove={handleOtherPointerMove}
            onPointerLeave={() => setHoveredOtherIdx(null)}
            className="relative mx-auto max-w-6xl"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-2.5">
                  {lang === "es" ? "ECOSISTEMA D-CREATIVO" : "D-CREATIVO ECOSYSTEM"}
                </p>
                <h2 className="font-sans text-3xl sm:text-5xl font-bold tracking-[-0.035em] leading-[1.0] text-[#141314] uppercase">
                  {lang === "es" ? "Explora más servicios" : "Explore more services"}
                </h2>
              </div>
              <span className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase">
                01 — 05
              </span>
            </div>

            {/* Floating Cursor-Tracked Service Preview Image (Desktop) */}
            <div
              aria-hidden="true"
              className={`pointer-events-none hidden lg:block absolute z-30 h-[210px] w-[300px] overflow-hidden border border-black/15 bg-[#141314] shadow-[0_24px_60px_rgba(0,0,0,0.28)] transition-[opacity,transform] duration-300 ease-out ${
                hoveredOtherIdx !== null ? "opacity-100 scale-100" : "opacity-0 scale-90"
              }`}
              style={{
                left: 0,
                top: 0,
                transform: `translate3d(${(previewPos.x + 28).toFixed(0)}px, ${(previewPos.y - 105).toFixed(0)}px, 0) rotate(${hoveredOtherIdx !== null ? (hoveredOtherIdx % 2 === 0 ? -2.5 : 2.5) : 0}deg)`,
              }}
            >
              {hoveredOtherIdx !== null && otherServices[hoveredOtherIdx] && (
                <Image
                  src={otherServices[hoveredOtherIdx].image}
                  alt={otherServices[hoveredOtherIdx].title}
                  fill
                  sizes="300px"
                  className="object-cover"
                />
              )}
            </div>

            {/* Interactive Kinetic Service Rows */}
            <div className="divide-y divide-black/10 border-y border-black/10">
              {otherServices.map((item, idx) => {
                const isHov = hoveredOtherIdx === idx;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onMouseEnter={() => setHoveredOtherIdx(idx)}
                    onClick={() => navigateWithTransition(`/servicios/${item.slug}`)}
                    className="group relative flex w-full items-center justify-between gap-4 py-6 sm:py-7 px-3 -mx-3 text-left transition-colors duration-300 hover:bg-white/75 cursor-pointer"
                  >
                    <div className="flex items-baseline gap-4 sm:gap-8 min-w-0">
                      <span
                        className={`font-mono text-xs tracking-[0.18em] transition-colors duration-300 ${
                          isHov ? "text-[#141314] font-bold" : "text-[#8b8a8b]"
                        }`}
                      >
                        {item.number}
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`block font-sans text-xl sm:text-3xl lg:text-[36px] font-medium tracking-[-0.025em] text-[#141314] uppercase transition-transform duration-300 ease-out ${
                            isHov ? "translate-x-2.5" : "translate-x-0"
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="mt-1 block font-sans text-xs sm:text-sm text-[#666566] line-clamp-1">
                          {item.summary}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center border transition-all duration-300 ${
                        isHov
                          ? "border-[#141314] bg-[#141314] text-[#e6d4be] translate-x-1 -translate-y-0.5"
                          : "border-black/15 bg-white text-[#141314]"
                      }`}
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Signature Dark Curtain Reveal Footer */}
      <FooterCurtainReveal>
        <FooterSection />
      </FooterCurtainReveal>
    </div>
  );
}
