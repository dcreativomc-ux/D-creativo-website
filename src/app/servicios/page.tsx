"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import FooterSection from "@/components/FooterSection";
import ServicesOrbitalShowcase from "@/components/ServicesOrbitalShowcase";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";
import { SERVICES } from "@/data/services";
import { getLocalizedService } from "@/data/services-i18n";

export default function ServiciosPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  const heroContentRef = useRef<HTMLDivElement | null>(null);
  const detailsPanelRef = useRef<HTMLElement | null>(null);
  const footerCurtainInnerRef = useRef<HTMLDivElement | null>(null);
  const footerCurtainRef = useRef<HTMLDivElement | null>(null);

  const router = useRouter();
  const { triggerPageTransition, replayPreloader } = usePreloader();
  const { lang } = useLanguage();
  const localizedServices = SERVICES.map((s) => getLocalizedService(s, lang));
  const activeService = localizedServices[activeIndex] ?? localizedServices[0];

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const handleOpenService = useCallback(
    (slug: string) => {
      triggerPageTransition(() => {
        router.push(`/servicios/${slug}`);
      });
    },
    [router, triggerPageTransition]
  );

  // Smooth bidirectional scroll choreography (down AND up)
  useEffect(() => {
    let rafId: number | null = null;

    const updateScrollEffects = () => {
      rafId = null;
      const vh = window.innerHeight || 1;
      const scrollY = window.scrollY;

      // 1. Subtle hero parallax
      const heroEl = heroContentRef.current;
      if (heroEl) {
        const heroProgress = Math.min(Math.max(scrollY / (vh * 0.55), 0), 1);
        heroEl.style.transform = `translate3d(0, ${(heroProgress * -22).toFixed(2)}px, 0)`;
        heroEl.style.opacity = (1 - heroProgress * 0.3).toFixed(3);
      }

      // 2. Editorial breakdown bidirectional scroll lift
      const detailsEl = detailsPanelRef.current;
      if (detailsEl) {
        const rect = detailsEl.getBoundingClientRect();
        const enter = Math.min(Math.max((vh * 1.05 - rect.top) / (vh * 0.45), 0), 1);
        const offsetY = (1 - enter) * 28;
        detailsEl.style.transform = `translate3d(0, ${offsetY.toFixed(2)}px, 0)`;
        detailsEl.style.opacity = (0.3 + enter * 0.7).toFixed(3);
      }

      // 3. Dark footer curtain reveal
      const wrapper = footerCurtainRef.current;
      const inner = footerCurtainInnerRef.current;
      if (wrapper && inner) {
        const rect = wrapper.getBoundingClientRect();
        const progress = Math.min(Math.max((vh - rect.top) / vh, 0), 1);
        const offsetY = (1 - progress) * -32;
        inner.style.transform = `translate3d(0, ${offsetY.toFixed(2)}%, 0)`;
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateScrollEffects);
      }
    };

    updateScrollEffects();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full bg-[#141314] text-[#141314]">
      <div className="relative z-10 bg-[#f4f3ef] shadow-[0_28px_70px_rgba(0,0,0,0.45)]">
        {/* Clean Light Editorial Hero (no eyebrow label) */}
        <section
          className="pt-28 sm:pt-36 lg:pt-40 pb-6 sm:pb-8 text-center"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
          }}
        >
          <div
            ref={heroContentRef}
            className="mx-auto max-w-4xl will-change-transform"
          >
            <h1 className="relative inline-block font-sans text-4xl sm:text-6xl lg:text-[84px] font-bold tracking-[-0.04em] leading-[0.96] text-[#141314] uppercase">
              {mounted && (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-[#141314] z-10 pointer-events-none animate-block-reveal"
                    style={{
                      width: "100%",
                    }}
                  />
                </>
              )}
              <span
                className="inline-block transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? "translateY(0px)" : "translateY(14px)",
                  transitionDelay: "140ms",
                }}
              >
                {lang === "es" ? "NUESTROS SERVICIOS" : "OUR SERVICES"}
              </span>
            </h1>

            <p
              className="mx-auto mt-4 sm:mt-5 max-w-xl font-sans text-sm sm:text-base text-[#525152] leading-relaxed transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? "translateY(0px)" : "translateY(14px)",
                transitionDelay: "260ms",
              }}
            >
              {lang === "es"
                ? "Estrategia, branding, contenido audiovisual y desarrollo web diseñados para que tu marca destaque y venda más."
                : "Strategy, branding, audiovisual content, and web development built to help your brand stand out and convert."}
            </p>
          </div>
        </section>

        {/* Orbital Circular Arc Services Showcase */}
        <section className="relative w-full pb-12 sm:pb-16">
          <ServicesOrbitalShowcase
            services={localizedServices}
            lang={lang}
            activeIndex={activeIndex}
            onActiveChange={setActiveIndex}
            onSelectService={handleOpenService}
          />
        </section>

        {/* Open Editorial Breakdown — Monochrome, zero nested boxes, zero flashy colors */}
        <section
          ref={detailsPanelRef}
          className="pb-20 sm:pb-28 will-change-transform"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
          }}
        >
          <div className="mx-auto max-w-6xl border-t border-black/15 pt-10 sm:pt-14">
            <div
              key={activeService.slug}
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 transition-opacity duration-500"
            >
              {/* Left Column: Index + Title + Summary + Clean Monochrome Actions */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-8">
                <div>
                  <div className="flex items-baseline gap-4 mb-4">
                    <span className="font-mono text-4xl sm:text-5xl font-medium tracking-[-0.04em] text-[#141314]">
                      {activeService.number}
                    </span>
                    <span className="font-mono text-[11px] tracking-[0.18em] text-[#666566] uppercase">
                      {activeService.chapter}
                    </span>
                  </div>

                  <h2 className="font-sans text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#141314] uppercase leading-[1.04]">
                    {activeService.title}
                  </h2>

                  <p className="mt-4 font-sans text-sm sm:text-base text-[#4a494a] leading-relaxed">
                    {activeService.description}
                  </p>

                  {/* Subtle monochrome discipline chips (90° -> smooth 16px pill on hover) */}
                  <div className="mt-6 flex flex-wrap gap-2">
                    {activeService.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-3.5 py-1.5 bg-[#e7e5e0] text-[#141314] font-mono text-[10px] tracking-[0.14em] uppercase rounded-none hover:rounded-[16px] hover:bg-[#141314] hover:text-white transition-[border-radius,background-color,color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-default"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Clean White-on-Black & Black-on-White CTAs (90° -> smooth 22px pill on hover) */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      triggerPageTransition(() => {
                        replayPreloader();
                        router.push("/contacto");
                      })
                    }
                    className="inline-flex items-center gap-2 h-11 px-6 bg-[#141314] text-white font-sans text-xs sm:text-[13px] font-medium rounded-none hover:rounded-[22px] hover:bg-[#2a2928] transition-[border-radius,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                  >
                    <span>{lang === "es" ? "Cotizar servicio" : "Get a quote"}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenService(activeService.slug)}
                    className="inline-flex items-center gap-2 h-11 px-5 bg-white text-[#141314] border border-black/15 font-sans text-xs sm:text-[13px] font-medium rounded-none hover:rounded-[22px] hover:bg-[#141314] hover:text-white hover:border-[#141314] transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                  >
                    <span>{lang === "es" ? "Ver detalle" : "View details"}</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Clean Hairline Rows for Deliverables & Process */}
              <div className="lg:col-span-7 flex flex-col gap-10 lg:pl-6">
                {/* Deliverables List */}
                <div>
                  <h3 className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#666566] mb-3">
                    {lang === "es" ? "Qué incluye" : "What's included"}
                  </h3>
                  <ul className="divide-y divide-black/10 border-t border-b border-black/10">
                    {activeService.deliverables.map((del, idx) => (
                      <li
                        key={del}
                        className="flex items-center justify-between gap-4 py-3.5 sm:py-4 font-sans text-sm sm:text-[15px] text-[#141314]"
                      >
                        <span>{del}</span>
                        <span className="font-mono text-[11px] text-[#8a8885] shrink-0">
                          0{idx + 1}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Process Steps */}
                <div>
                  <h3 className="font-mono text-[11px] tracking-[0.2em] uppercase text-[#666566] mb-3">
                    {lang === "es" ? "Cómo trabajamos" : "How we work"}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5 border-t border-black/10 pt-5">
                    {activeService.process.map((step) => (
                      <div key={step.step} className="flex flex-col gap-1">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-[11px] text-[#8a8885]">
                            {step.step}
                          </span>
                          <span className="font-sans text-sm sm:text-[15px] font-semibold text-[#141314]">
                            {step.title}
                          </span>
                        </div>
                        <p className="font-sans text-xs sm:text-[13px] text-[#525152] leading-relaxed pl-6">
                          {step.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Curtain Reveal Footer */}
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
