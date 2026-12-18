"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Columns2, LayoutGrid } from "lucide-react";
import FooterSection from "@/components/FooterSection";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";

interface ServiceItem {
  number: string;
  title: string;
  image: string;
  summary: string;
  tags: string[];
  deliverables: string[];
}

const SERVICES: ServiceItem[] = [
  {
    number: "01",
    title: "BRANDING",
    image: "/projects/1.webp",
    summary:
      "Construimos identidades memorables desde la estrategia hasta el sistema visual, conectando propósito, voz y diferenciación en el mercado.",
    tags: [
      "STORYTELLING",
      "IDENTIDAD VISUAL",
      "CONSULTORÍA Y ESTRATEGIA",
      "CREACIÓN DE MARCA",
    ],
    deliverables: [
      "Arquitectura y posicionamiento estratégico",
      "Manual de identidad visual y sistema tipográfico",
      "Naming, logotipo y tono de comunicación",
      "Rebranding integral y guías de aplicación",
    ],
  },
  {
    number: "02",
    title: "DISEÑO GRÁFICO",
    image: "/projects/2.webp",
    summary:
      "Piezas gráficas y editoriales diseñadas con precisión tipográfica y acabados pensados tanto para impresión como para entornos digitales.",
    tags: [
      "DISEÑO EDITORIAL",
      "IDENTIDAD DE MARCA",
      "MATERIALES DE MARKETING",
      "DISEÑO DE EMPAQUE",
    ],
    deliverables: [
      "Catálogos corporativos, folletos y dossiers",
      "Packaging estructural y etiquetas de producto",
      "Papelería ejecutiva y señalética comercial",
      "Material promocional para punto de venta",
    ],
  },
  {
    number: "03",
    title: "SOCIAL MEDIA",
    image: "/projects/5.webp",
    summary:
      "Estrategia, dirección creativa y gestión continua de redes sociales orientada a construir comunidad, autoridad y conversión medible.",
    tags: [
      "CREACIÓN DE CONTENIDO",
      "ESTRATEGIA DIGITAL",
      "GESTIÓN DE CAMPAÑAS",
      "PUBLICIDAD DIGITAL",
    ],
    deliverables: [
      "Calendario editorial y dirección de arte mensual",
      "Pauta segmentada en Meta Ads, TikTok y Google",
      "Email marketing, automatización y CRM",
      "Reportes ejecutivos de rendimiento y ROI",
    ],
  },
  {
    number: "04",
    title: "FOTO & VIDEO",
    image: "/projects/3.webp",
    summary:
      "Producción audiovisual cinematográfica y fotografía comercial que eleva la percepción de marca en cada punto de contacto.",
    tags: [
      "FOTOGRAFÍA COMERCIAL",
      "FOTOGRAFÍA SOCIAL",
      "VIDEO PROMOCIONAL",
      "PRODUCCIÓN CREATIVA",
    ],
    deliverables: [
      "Fotografía de producto, retrato y arquitectura",
      "Cobertura documental y eventos corporativos",
      "Reels, cápsulas sociales y comerciales",
      "Dirección de arte, edición y color grading",
    ],
  },
  {
    number: "05",
    title: "DESARROLLO WEB",
    image: "/projects/4.webp",
    summary:
      "Experiencias digitales a medida rápidas, escalables y con diseño de alto impacto que transforman visitantes en clientes.",
    tags: [
      "DISEÑO WEB",
      "OPTIMIZACIÓN WEB",
      "TIENDA EN LÍNEA",
      "MANTENIMIENTO WEB",
    ],
    deliverables: [
      "Sitios corporativos y landing pages interactivas",
      "Comercio electrónico con pasarelas de pago",
      "Optimización Core Web Vitals y SEO técnico",
      "Chatbots, integraciones y soporte continuo",
    ],
  },
  {
    number: "06",
    title: "MARCA LEGAL",
    image: "/projects/project-1.jpg",
    summary:
      "Acompañamiento integral para proteger tus activos intangibles, registros ante el IMPI y contratos de uso comercial.",
    tags: [
      "REGISTRO DE MARCA",
      "DISPONIBILIDAD",
      "CLASIFICACIÓN DE NIZA",
      "CONTRATOS Y LICENCIAS",
    ],
    deliverables: [
      "Estudio de viabilidad y antecedentes fonéticos",
      "Gestión completa de registro y avisos comerciales",
      "Vigilancia, renovaciones y defensa de marca",
      "Protección de dominios digitales y cesiones",
    ],
  },
];

export default function ServiciosPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [viewMode, setViewMode] = useState<"carousel" | "grid">("carousel");
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const { triggerPageTransition, replayPreloader } = usePreloader();

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev === 0 ? SERVICES.length - 1 : prev - 1));
  }, []);

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev === SERVICES.length - 1 ? 0 : prev + 1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== "carousel") return;
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "ArrowRight") nextSlide();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, prevSlide, nextSlide]);

  const activeService = SERVICES[activeIndex];

  return (
    <div className="min-h-screen w-full bg-[#f4f3ef] text-[#141314]">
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
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 bg-[#e6d4be] z-20 pointer-events-none animate-block-reveal"
                style={{
                  borderLeft: "6px solid #141314",
                  width: "100%",
                }}
              />
            )}
            <span
              className="inline-block transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                opacity: mounted ? 1 : 0,
                transform: mounted ? "translateY(0px)" : "translateY(14px)",
                transitionDelay: "180ms",
              }}
            >
              SERVICIOS
            </span>
          </h1>

          <p
            className="mx-auto mt-5 max-w-xl font-sans text-sm sm:text-base text-[#525152] leading-relaxed transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              opacity: mounted ? 1 : 0,
              transform: mounted ? "translateY(0px)" : "translateY(14px)",
              transitionDelay: "320ms",
            }}
          >
            Estrategia, branding, contenido audiovisual y desarrollo web diseñados para que tu marca
            destaque y venda más.
          </p>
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
          className={`flex flex-col md:flex-row items-center justify-between gap-6 border-y border-black/10 py-5 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          {/* Left: Active Index Counter */}
          <div className="flex items-center gap-3 self-start md:self-auto">
            <span className="bg-[#141314] text-[#e6d4be] font-mono text-xs font-bold tracking-[0.16em] px-3.5 py-2 uppercase">
              {activeService.number} / 0{SERVICES.length}
            </span>
            <span className="font-mono text-xs tracking-[0.14em] text-[#141314] font-semibold uppercase">
              {activeService.title}
            </span>
          </div>

          {/* Center: Clickable Thumbnail Strip */}
          <div className="flex items-center gap-2.5 overflow-x-auto max-w-full py-1">
            {SERVICES.map((srv, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={srv.number}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setExpandedIndex(idx);
                    if (viewMode === "grid") setViewMode("carousel");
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
                  <span
                    className={`h-1.5 w-1.5 transition-all duration-300 ${
                      isActive ? "bg-[#141314] scale-100" : "bg-transparent scale-0"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right: View Switcher & Prev / Next Arrows */}
          <div className="flex items-center gap-2 self-end md:self-auto">
            <button
              type="button"
              onClick={() => setViewMode("carousel")}
              aria-label="Vista carrusel"
              className={`flex h-10 w-10 items-center justify-center border transition-colors cursor-pointer ${
                viewMode === "carousel"
                  ? "bg-[#141314] text-[#e6d4be] border-[#141314]"
                  : "bg-white text-[#141314] border-black/15 hover:border-[#141314]"
              }`}
            >
              <Columns2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Vista cuadrícula"
              className={`flex h-10 w-10 items-center justify-center border transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-[#141314] text-[#e6d4be] border-[#141314]"
                  : "bg-white text-[#141314] border-black/15 hover:border-[#141314]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>

            {viewMode === "carousel" && (
              <div className="flex items-center gap-1.5 ml-2">
                <button
                  type="button"
                  onClick={prevSlide}
                  aria-label="Servicio anterior"
                  className="flex h-10 w-10 items-center justify-center border border-black/15 bg-white text-[#141314] hover:bg-[#141314] hover:text-[#e6d4be] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  aria-label="Siguiente servicio"
                  className="flex h-10 w-10 items-center justify-center border border-black/15 bg-white text-[#141314] hover:bg-[#141314] hover:text-[#e6d4be] transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Carousel or Grid Content */}
      {viewMode === "carousel" ? (
        <section className="w-full overflow-hidden pb-20">
          {/* Interactive Horizontal Track */}
          <div
            className="flex transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
            style={{
              transform: `translate3d(-${activeIndex * 100}%, 0, 0)`,
            }}
          >
            {SERVICES.map((srv, idx) => {
              const isExpanded = expandedIndex === idx;
              return (
                <div
                  key={srv.number}
                  className="w-full shrink-0"
                  style={{
                    paddingLeft: "clamp(20px, 3vw, 48px)",
                    paddingRight: "clamp(20px, 3vw, 48px)",
                  }}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] border border-black/10 bg-white shadow-[0_20px_50px_rgba(0,0,0,0.06)] overflow-hidden">
                    {/* Left Visual Showcase */}
                    <div className="relative h-[320px] sm:h-[440px] lg:h-[540px] w-full overflow-hidden bg-[#141314] group">
                      <Image
                        src={srv.image}
                        alt={srv.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 55vw"
                        className="object-cover transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                        loading={idx < 2 ? "eager" : undefined}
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
                    <div className="flex flex-col justify-between p-7 sm:p-10 lg:p-12 bg-white">
                      <div>
                        <p className="font-sans text-base sm:text-lg text-[#3a393a] leading-relaxed mb-7">
                          {srv.summary}
                        </p>

                        {/* Sharp 90-degree uppercase rectangular tags (no pills) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-7">
                          {srv.tags.map((tag) => (
                            <div
                              key={tag}
                              className="border border-black/15 bg-[#f4f3ef] px-3.5 py-2.5 font-mono text-xs tracking-[0.12em] text-[#141314] uppercase"
                            >
                              + {tag}
                            </div>
                          ))}
                        </div>

                        {/* Interactive Deliverables Toggle */}
                        <button
                          type="button"
                          onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                          className="font-mono text-xs tracking-[0.16em] uppercase text-[#141314] border-b border-[#141314] pb-1 hover:text-[#665a48] hover:border-[#665a48] transition-colors cursor-pointer"
                        >
                          {isExpanded ? "OCULTAR ENTREGABLES −" : "VER ENTREGABLES +"}
                        </button>

                        <div
                          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                            isExpanded ? "grid-rows-[1fr] opacity-100 mt-5" : "grid-rows-[0fr] opacity-0"
                          }`}
                        >
                          <div className="overflow-hidden">
                            <ul className="space-y-2 font-sans text-sm sm:text-base text-[#141314]">
                              {srv.deliverables.map((del) => (
                                <li
                                  key={del}
                                  className="before:mr-2.5 before:font-mono before:font-bold before:text-[#141314] before:content-['■']"
                                >
                                  {del}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div className="mt-8 pt-6 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
                        <InteractiveCtaButton
                          text="COTIZAR SERVICIO"
                          onClick={() =>
                            triggerPageTransition(() => {
                              replayPreloader();
                              router.push("/contacto");
                            })
                          }
                        />
                        <div className="flex items-center gap-2 font-mono text-xs text-[#666566]">
                          <button
                            type="button"
                            onClick={prevSlide}
                            className="hover:text-[#141314] cursor-pointer px-2 py-1"
                          >
                            ← ANTERIOR
                          </button>
                          <span>/</span>
                          <button
                            type="button"
                            onClick={nextSlide}
                            className="hover:text-[#141314] cursor-pointer px-2 py-1"
                          >
                            SIGUIENTE →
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((srv, idx) => (
              <div
                key={srv.number}
                onClick={() => {
                  setActiveIndex(idx);
                  setExpandedIndex(idx);
                  setViewMode("carousel");
                }}
                className="group cursor-pointer border border-black/10 bg-white overflow-hidden transition-all duration-300 hover:border-[#141314] hover:-translate-y-1 shadow-sm"
              >
                <div className="relative h-64 w-full overflow-hidden bg-[#141314]">
                  <Image
                    src={srv.image}
                    alt={srv.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span className="absolute top-4 left-4 bg-[#141314]/90 text-[#e6d4be] font-mono text-xs font-bold px-2.5 py-1">
                    {srv.number}
                  </span>
                </div>
                <div className="p-6 space-y-3">
                  <h3 className="font-sans text-2xl font-bold text-[#141314] uppercase">
                    {srv.title}
                  </h3>
                  <p className="font-sans text-sm text-[#525152] leading-relaxed">
                    {srv.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Keep Footer Dark as Requested */}
      <FooterSection />
    </div>
  );
}
