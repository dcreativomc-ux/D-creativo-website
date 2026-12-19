"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import InteractiveCtaButton from "./InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";

interface ProjectItem {
  id: string;
  title: string;

  description: string;
  services?: string[];
  image: string;
}

const PROJECTS: ProjectItem[] = [
  {
    id: "produccion-audiovisual",
    title: "PRODUCCION AUDIOVISUAL",

    description: "FOTOGRAFÍA DE PRODUCTO Y/O SERVICIO / FOTOGRAFÍA DE ARQUITECTURA E INTERIORES / FOTOGRAFÍA DOCUMENTAL / FOTOGRAFÍA SOCIAL /  FOTOGRAFÍA DE RETRATO / PRODUCCIÓN DE VÍDEO COMERCIAL / PRODUCCIÓN DE VÍDEO SOCIAL / PRODUCCIÓN DE VÍDEO DOCUMENTAL / PRODUCCIÓN DE VIDEO PROMOCIONAL.",
    services: [
      "Fotografía de producto y/o servicio",
      "Arquitectura e interiores",
      "Fotografía documental",
      "Fotografía social",
      "Fotografía de retrato",
      "Vídeo comercial",
      "Vídeo social",
      "Vídeo documental",
      "Vídeo promocional",
    ],
    image: "/projects/3.webp",
  },
  {
    id: "marketing-y-comunicacion",
    title: "MARKETING Y COMUNICACION",
    description: "Escultura de marca computacional y experiencia web cinética para laboratorio de tecnología creativa.",
    services: [
      "Estrategia de marca",
      "Posicionamiento y narrativa",
      "Plan de comunicación",
      "Campañas digitales",
      "Gestión de redes sociales",
      "Contenido para redes",
      "Email marketing y CRM",
      "Analítica y reportes",
    ],
    image: "/projects/1.webp",
  },
  {
    id: "desarrollo-web",
    title: "DESARROLLO WEB",
    description: "DISEÑO Y DESARROLLO DE SITIO WEB / OPTIMIZACIÓN DE RENDIMIENTO / DESARROLLO DE COMERCIO ELECTRÓNICO / MANTENIMIENTO Y ACTUALIZACIONES.",
    services: [
      "Diseño y desarrollo de sitio web",
      "Optimización de rendimiento",
      "Desarrollo de comercio electrónico",
      "Mantenimiento y actualizaciones",
      "Chatbots y asistentes virtuales",
    ],
    image: "/projects/4.webp",
  },
  {
    id: "soluciones-impresas",
    title: "SOLUCIONES IMPRESAS",
    description: "Identidad de marca arquitectónica brutalista, galería digital y diseño de interiores experiencial.",
    services: [
      "Diseño editorial",
      "Catálogos y folletos",
      "Papelería corporativa",
      "Packaging",
      "Señalética",
      "Impresión de gran formato",
      "Material para punto de venta",
      "Acabados especiales",
    ],
    image: "/projects/2.webp",
  },
  {
    id: "consultoria-legal-de-marca",
    title: "CONSULTORÍA LEGAL DE MARCA",
    description: "Branding de simulación de fluidos, efectos visuales en gravedad cero y flagship digital inmersivo.",
    services: [
      "Búsqueda de disponibilidad",
      "Registro de marca",
      "Clasificación de Niza",
      "Renovación y vigilancia",
      "Avisos comerciales",
      "Licencias y cesiones",
      "Contratos de uso de marca",
      "Protección de dominios y redes",
    ],
    image: "/projects/5.webp",
  },
];

const PROJECTS_EN: Record<string, { title: string; services: string[] }> = {
  "produccion-audiovisual": {
    title: "AUDIOVISUAL PRODUCTION",
    services: [
      "Product & service photography",
      "Architecture & interiors",
      "Documentary photography",
      "Social photography",
      "Portrait photography",
      "Commercial video",
      "Social video",
      "Documentary video",
      "Promo video",
    ],
  },
  "marketing-y-comunicacion": {
    title: "MARKETING & COMMUNICATION",
    services: [
      "Brand strategy",
      "Positioning & narrative",
      "Communication plan",
      "Digital campaigns",
      "Social media management",
      "Social content",
      "Email marketing & CRM",
      "Analytics & reporting",
    ],
  },
  "desarrollo-web": {
    title: "WEB DEVELOPMENT",
    services: [
      "Web design & development",
      "Performance optimization",
      "E-commerce development",
      "Maintenance & updates",
      "Chatbots & virtual assistants",
    ],
  },
  "soluciones-impresas": {
    title: "PRINT SOLUTIONS",
    services: [
      "Editorial design",
      "Catalogs & brochures",
      "Corporate stationery",
      "Packaging",
      "Signage",
      "Large-format printing",
      "Point-of-sale collateral",
      "Specialty finishes",
    ],
  },
  "consultoria-legal-de-marca": {
    title: "TRADEMARK & BRAND LAW",
    services: [
      "Availability search",
      "Trademark filing",
      "Nice classification",
      "Renewals & watch services",
      "Commercial slogans",
      "Licensing & assignments",
      "Brand-use agreements",
      "Domain & social protection",
    ],
  },
};

export default function ColumnsShowcaseSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastPointerTypeRef = useRef<string>("mouse");
  const [isRevealed, setIsRevealed] = useState(false);
  const [revealedCards, setRevealedCards] = useState<boolean[]>(() =>
    PROJECTS.map(() => false)
  );
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollRafRef = useRef(0);
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();
  const { lang } = useLanguage();

  // Stepped staircase reveal on desktop + graceful per-card scroll reveal on mobile
  useEffect(() => {
    const sectionObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
        }
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    if (sectionRef.current) {
      sectionObserver.observe(sectionRef.current);
    }

    const cardObservers = cardRefs.current.map((el, idx) => {
      if (!el) return null;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setRevealedCards((prev) => {
              if (prev[idx]) return prev;
              const next = [...prev];
              next[idx] = true;
              return next;
            });
            obs.disconnect();
          }
        },
        { threshold: 0.18, rootMargin: "0px 0px -30px 0px" }
      );
      obs.observe(el);
      return obs;
    });

    return () => {
      sectionObserver.disconnect();
      cardObservers.forEach((o) => o?.disconnect());
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative w-full bg-[#141314] text-[#eeeeee] overflow-hidden"
      style={{
        paddingTop: "90px",
        paddingBottom: "110px",
        paddingLeft: "clamp(20px, 2.5vw, 36px)",
        paddingRight: "clamp(20px, 2.5vw, 36px)",
      }}
    >
      {/* Top Header: "Trabajo selecto." */}
      <div
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 select-none"
        style={{ marginBottom: "56px" }}
      >
        <div className="max-w-xl">
          <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-[68px] font-normal tracking-[-0.035em] text-[#eeeeee] leading-[1.05]">
            {lang === "es" ? "Trabajo selecto." : "Selected work."}
          </h2>
          <p className="font-sans text-[15px] sm:text-[16px] text-[#8e8d8e] leading-[1.65] mt-5 max-w-md">
            {lang === "es"
              ? "Sitios seleccionados para marcas de consumo, deportes y entretenimiento. El trabajo trasciende."
              : "Selected work for consumer, sports, and entertainment brands. Craft that endures."}
          </p>
        </div>

        {/* View All CTA button matching reference */}
        {/* <div className="flex items-center" style={{ paddingBottom: "8px" }}>
          <InteractiveCtaButton
            text="VER TODOS"
            className="[&>span:first-child]:w-[180px] [&>span:first-child]:justify-center"
          />
        </div> */}
      </div>

      {/* 5 Vertical Columns on desktop / Silky continuous 60fps horizontal carousel on mobile */}
      <div
        ref={trackRef}
        onScroll={() => {
          cancelAnimationFrame(scrollRafRef.current);
          scrollRafRef.current = requestAnimationFrame(() => {
            const track = trackRef.current;
            if (!track) return;
            if (window.innerWidth >= 1024) {
              cardRefs.current.forEach((el) => {
                if (!el) return;
                el.style.transform = "";
                el.style.opacity = "";
              });
              return;
            }
            const center = track.scrollLeft + track.clientWidth / 2;
            cardRefs.current.forEach((el) => {
              if (!el) return;
              const cardCenter = el.offsetLeft + el.offsetWidth / 2;
              const norm = Math.min(1, Math.abs(center - cardCenter) / (el.offsetWidth * 0.95));
              const scale = 1 - norm * 0.085;
              const opacity = 1 - norm * 0.32;
              el.style.transform = `scale(${scale.toFixed(4)})`;
              el.style.opacity = opacity.toFixed(3);
            });
          });
        }}
        className="flex flex-row gap-3 overflow-x-auto snap-x snap-mandatory pb-2 -mx-5 px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:px-0 lg:pb-0 lg:overflow-visible lg:gap-4 lg:h-[max(560px,80svh)]"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {PROJECTS.map((project, idx) => {
          // Stagger delay for the staircase effect (left to right on desktop)
          const delayMs = idx * 140;
          const isCardShown = revealedCards[idx] || isRevealed;
          const isHovered = hoveredIndex === idx;
          const isAnyHovered = hoveredIndex !== null;
          const isDimmed = isAnyHovered && !isHovered;

          return (
            <div
              key={project.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              role="link"
              tabIndex={0}
              onPointerDown={(e) => {
                lastPointerTypeRef.current = e.pointerType;
              }}
              onClick={() => {
                // On mobile horizontal carousel (< lg), first tap opens immediately!
                // On iPadOS touch accordion (>= lg), first tap expands and second tap navigates.
                const isDesktopWidth =
                  typeof window !== "undefined" && window.innerWidth >= 1024;
                if (
                  isDesktopWidth &&
                  lastPointerTypeRef.current !== "mouse" &&
                  hoveredIndex !== idx
                ) {
                  setHoveredIndex(idx);
                  return;
                }
                triggerPageTransition(() => {
                  router.push(`/servicios/${project.id}`);
                });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  triggerPageTransition(() => {
                    router.push(`/servicios/${project.id}`);
                  });
                }
              }}
              className={`group relative flex shrink-0 w-[82vw] sm:w-[60vw] h-[440px] snap-center flex-col justify-between overflow-hidden bg-[#141314] cursor-pointer select-none will-change-transform lg:transition-[flex-grow] lg:duration-[1300ms] lg:ease-[cubic-bezier(0.22,1,0.36,1)] lg:w-auto lg:h-full lg:shrink lg:min-w-0 isolate ${
                isHovered
                  ? "lg:flex-[3.2]"
                  : isDimmed
                    ? "lg:flex-[0.45]"
                    : "lg:flex-[1]"
              }`}
              onMouseEnter={() => {
                if (lastPointerTypeRef.current === "mouse") {
                  setHoveredIndex(idx);
                }
              }}
            >
              {/* Background Image (full bleed, zero negative inset seams) */}
              <Image
                src={project.image}
                alt={project.title}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 40vw"
                className="object-cover object-center transition-transform duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                loading={idx < 3 ? "eager" : undefined}
              />

              {/* Dim overlay for non-hovered cards (keeps corners crisp, avoids parent opacity bleed) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-[#141314]/55 transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isDimmed ? "opacity-100" : "opacity-0"
                }`}
              />

              {/* Full-coverage dark gradient overlay for the active/hovered card */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] max-lg:opacity-100 ${
                  isHovered ? "opacity-100" : "opacity-0"
                }`}
                style={{
                  background:
                    "linear-gradient(to top, rgba(20,19,20,0.96) 0%, rgba(20,19,20,0.72) 45%, rgba(20,19,20,0.35) 100%)",
                }}
              />

              {/* Floating Orange Tag in the Center: VER PROYECTO */}
              <div className="relative z-10 w-full flex-1 flex items-center justify-center p-4">
                <div
                  className={`transition-all duration-300 ease-out transform ${isHovered
                    ? "opacity-100 scale-100 translate-y-0"
                    : "opacity-0 scale-90 translate-y-2 pointer-events-none"
                    }`}
                >
                  {/* <span className="inline-block bg-[#e6d4be] text-black font-mono text-[11px] font-bold tracking-widest uppercase px-3.5 py-1.5 shadow-lg select-none">
                    VER PROYECTO
                  </span> */}
                </div>
              </div>

              {/* Bottom Info Bar: Title & Services (fixed desktop width prevents text reflow while expanding) */}
              <div
                className={`relative z-10 flex flex-col justify-end p-5 lg:p-8 lg:w-[max(560px,42vw)] lg:max-w-[780px] transition-[opacity,transform] duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] max-lg:pointer-events-auto max-lg:translate-y-0 max-lg:opacity-100 ${isHovered
                  ? "opacity-100 translate-y-0 pointer-events-auto delay-[350ms]"
                  : "opacity-0 translate-y-3 pointer-events-none delay-0 duration-300"
                  }`}
              >
                <div className="flex flex-col gap-1 mb-3 lg:mb-4">
                  <h3 className="font-sans text-xl sm:text-2xl lg:text-3xl tracking-[-0.015em] text-white font-bold uppercase lg:whitespace-nowrap">
                    {lang === "en" ? (PROJECTS_EN[project.id]?.title ?? project.title) : project.title}
                  </h3>
                </div>

                {project.services ? (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-2 font-mono text-[11px] sm:text-xs lg:text-[13px] leading-[1.45] text-[#e5e4e5] uppercase">
                    {(lang === "en" ? (PROJECTS_EN[project.id]?.services ?? project.services) : project.services).map((service) => (
                      <li key={service} className="before:mr-1.5 before:text-[#e6d4be] before:content-['+']">
                        {service}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-sans text-sm lg:text-base text-[#d4d3d4] leading-[1.5] line-clamp-2">
                    {project.description}
                  </p>
                )}
              </div>

              {/* Stepped Staircase Curtain Mask (slides down from top to bottom, -1px bleed prevents subpixel seams) */}
              <div
                className="absolute inset-[-1px] bg-[#141314] z-30 pointer-events-none backface-hidden transition-transform duration-1000 ease-[cubic-bezier(0.76,0,0.24,1)]"
                style={{
                  transform: isCardShown ? "translate3d(0, 102%, 0)" : "translate3d(0, 0, 0)",
                  transitionDelay: `${isCardShown && revealedCards[idx] ? 0 : delayMs}ms`,
                  willChange: "transform",
                }}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
