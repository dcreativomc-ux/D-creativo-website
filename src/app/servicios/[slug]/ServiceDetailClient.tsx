"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import FooterSection from "@/components/FooterSection";
import ServiceEditorialHero from "@/components/ServiceEditorialHero";
import { PerspectiveGallery } from "@/components/ui/perspective-gallery";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";
import { getLocalizedService } from "@/data/services-i18n";
import type { ServiceItem } from "@/data/services";

interface ServiceDetailClientProps {
  service: ServiceItem;
  nextService: ServiceItem;
}

export default function ServiceDetailClient({
  service,
  nextService,
}: ServiceDetailClientProps) {
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();
  const { lang } = useLanguage();
  const localizedService = getLocalizedService(service, lang);
  const localizedNext = getLocalizedService(nextService, lang);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [service.slug]);

  const navigateWithTransition = (href: string) => {
    triggerPageTransition(() => {
      router.push(href);
    });
  };

  return (
    <div className="min-h-screen w-full bg-[#f4f3ef] text-[#141314]">
      {/* Clean dark editorial hero (white text, ready for a real 3D model) */}
      <ServiceEditorialHero
        service={localizedService}
        onBack={() => navigateWithTransition("/servicios")}
        onQuote={() => navigateWithTransition("/contacto")}
      />

      {/* 3D Perspective Gallery with iPad Stage Manager-style inline extension */}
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
        onQuote={() => navigateWithTransition("/contacto")}
      />

      {/* Deliverables & Tags */}
      <section
        className="py-16 sm:py-20 border-t border-black/10 bg-white"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-12">
          <div>
            <p className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-3">
              {lang === "es" ? "ALCANCE" : "SCOPE"}
            </p>
            <h2 className="font-[family-name:var(--font-dm-serif-display)] text-3xl sm:text-5xl font-normal tracking-[-0.02em] text-[#141314] uppercase mb-6">
              {lang === "es" ? "Qué incluye" : "What's included"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {localizedService.tags.map((tag) => (
                <div
                  key={tag}
                  className="border border-black/15 bg-[#f4f3ef] px-3.5 py-2.5 font-mono text-xs tracking-[0.12em] text-[#141314] uppercase"
                >
                  + {tag}
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-3">
              {lang === "es" ? "ENTREGABLES CLAVE" : "KEY DELIVERABLES"}
            </p>
            <ul className="divide-y divide-black/10 border-y border-black/10">
              {localizedService.deliverables.map((del, idx) => (
                <li
                  key={del}
                  className="flex items-start gap-4 py-4 font-sans text-base sm:text-lg text-[#141314]"
                >
                  <span className="font-mono text-xs font-bold text-[#665a48] pt-1">
                    0{idx + 1}
                  </span>
                  <span>{del}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Process */}
      <section
        className="py-16 sm:py-20 border-t border-black/10 bg-[#f4f3ef]"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-3">
                {lang === "es" ? "METODOLOGÍA" : "PROCESS"}
              </p>
              <h2 className="font-[family-name:var(--font-dm-serif-display)] text-3xl sm:text-5xl font-normal tracking-[-0.02em] text-[#141314] uppercase">
                {lang === "es" ? "Cómo trabajamos" : "How we work"}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-black/10 bg-white divide-y sm:divide-y-0 sm:divide-x divide-black/10">
            {localizedService.process.map((step) => (
              <div key={step.step} className="p-6 sm:p-7 flex flex-col justify-between gap-6">
                <span className="inline-block w-fit bg-[#141314] text-[#e6d4be] font-mono text-[11px] font-bold tracking-[0.16em] px-2.5 py-1">
                  {step.step}
                </span>
                <div>
                  <h3 className="font-sans text-lg font-bold text-[#141314] uppercase mb-2">
                    {step.title}
                  </h3>
                  <p className="font-sans text-sm text-[#525152] leading-relaxed">
                    {step.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Next Service Band */}
      <section
        className="border-t border-black/10 bg-white"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div className="mx-auto max-w-6xl py-12 sm:py-16">
          <button
            type="button"
            onClick={() => navigateWithTransition(`/servicios/${nextService.slug}`)}
            className="group w-full flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-left border border-black/10 bg-[#f4f3ef] px-7 py-8 sm:px-10 sm:py-10 transition-colors duration-300 hover:bg-[#141314] hover:text-[#e6d4be] cursor-pointer"
          >
            <div>
              <span className="block font-mono text-[11px] tracking-[0.2em] uppercase opacity-70 mb-2">
                {lang === "es" ? "SIGUIENTE SERVICIO" : "NEXT SERVICE"} — {localizedNext.number}
              </span>
              <span className="block font-[family-name:var(--font-dm-serif-display)] text-2xl sm:text-4xl lg:text-5xl uppercase tracking-[-0.02em]">
                {localizedNext.title}
              </span>
            </div>
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-current transition-transform duration-300 group-hover:translate-x-1.5">
              <ArrowRight className="h-5 w-5" />
            </span>
          </button>
        </div>
      </section>

      <FooterSection />
    </div>
  );
}
