"use client";

import React, { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import ServicesOrbitalShowcase from "@/components/ServicesOrbitalShowcase";
import ElasticHeading from "@/components/ElasticHeading";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";
import { SERVICES } from "@/data/services";
import { getLocalizedService } from "@/data/services-i18n";

export default function HomeServicesSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();
  const { lang } = useLanguage();
  const localizedServices = SERVICES.map((s) => getLocalizedService(s, lang));

  const handleSelectService = useCallback(
    (slug: string) => {
      triggerPageTransition(() => {
        router.push(`/servicios/${slug}`);
      });
    },
    [router, triggerPageTransition]
  );

  return (
    <section
      id="servicios-home"
      data-light-section
      className="relative z-10 w-full bg-[#f4f3ef] text-[#141314] pt-20 sm:pt-28 pb-16 sm:pb-24 border-b border-black/10"
    >
      {/* Clean Editorial Heading */}
      <div
        className="mx-auto max-w-4xl text-center mb-8 sm:mb-12"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <ElasticHeading
          text={lang === "es" ? "NUESTROS SERVICIOS" : "OUR SERVICES"}
          className="font-sans text-4xl sm:text-5xl lg:text-[64px] font-bold tracking-[-0.04em] leading-[0.96] text-[#141314] uppercase cursor-default"
        />
        <p className="mx-auto mt-4 max-w-xl font-sans text-sm sm:text-base text-[#525152] leading-relaxed">
          {lang === "es"
            ? "Estrategia, producción audiovisual, diseño y desarrollo web construidos para que tu marca destaque."
            : "Strategy, audiovisual production, design, and web development built to make your brand stand out."}
        </p>
      </div>

      {/* Interactive Orbital Cards Showcase (clean light mode, sharp 90° cards, zero shadows) */}
      <ServicesOrbitalShowcase
        services={localizedServices}
        lang={lang}
        activeIndex={activeIndex}
        onActiveChange={setActiveIndex}
        onSelectService={handleSelectService}
        compact
      />

      {/* Clean link to full /servicios page — strictly 90° resting -> smooth 22px pill on hover */}
      <div className="mt-8 sm:mt-10 flex justify-center px-4">
        <button
          type="button"
          onClick={() =>
            triggerPageTransition(() => {
              router.push("/servicios");
            })
          }
          className="inline-flex items-center gap-2 h-11 px-7 bg-[#141314] text-white font-sans text-xs sm:text-[13px] font-medium rounded-none hover:rounded-[22px] hover:bg-[#2a2928] transition-[border-radius,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
        >
          <span>
            {lang === "es" ? "Ver todos los servicios" : "Explore all services"}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}
