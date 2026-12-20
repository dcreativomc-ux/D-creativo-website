"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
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
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [mobileActive, setMobileActive] = useState(0);
  const mobileStageRef = useRef<HTMLDivElement | null>(null);
  const mobileCardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const mobilePosRef = useRef(0);
  const mobileTargetRef = useRef(0);
  const mobileTouchXRef = useRef<number | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollRafRef = useRef(0);
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();
  const { lang } = useLanguage();

  // Sync mobile 3D perspective carousel target
  useEffect(() => {
    mobileTargetRef.current = mobileActive;
  }, [mobileActive]);

  // Mobile-only 3D perspective carousel (exact same feel & locked Y axis as PerspectiveGallery)
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      if (window.innerWidth < 1024) {
        mobilePosRef.current += (mobileTargetRef.current - mobilePosRef.current) * 0.085;
        const w = Math.min(290, (mobileStageRef.current?.clientWidth ?? 390) * 0.62);
        mobileCardRefs.current.forEach((el, i) => {
          if (!el) return;
          const d = i - mobilePosRef.current;
          const a = Math.min(Math.abs(d), 3);
          el.style.transform = `translate3d(${d * w * 0.72}px, 0, 0) rotateY(${Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 32}deg) scale(${1 - a * 0.14})`;
          el.style.opacity = String(1 - Math.min(a / 3.0, 0.78));
          el.style.zIndex = String(100 - Math.round(a * 10));
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Stepped staircase reveal on desktop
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

    const applyMobileMotion = () => {
      const track = trackRef.current;
      const section = sectionRef.current;
      if (!track || !section) return;

      if (window.innerWidth >= 1024) {
        cardRefs.current.forEach((el) => {
          if (!el) return;
          el.style.transform = "";
          el.style.opacity = "";
        });
        return;
      }

      // Vertical scroll progress (works going DOWN and back UP!)
      const vh = window.innerHeight || 800;
      const rect = section.getBoundingClientRect();
      const rawV = (vh * 0.98 - rect.top) / (vh * 0.72);
      const clampedV = Math.max(0, Math.min(1, rawV));
      const easedV = 1 - Math.pow(1 - clampedV, 2.5);
      const invV = 1 - easedV;

      // Horizontal carousel center detection
      const center = track.scrollLeft + track.clientWidth / 2;
      const activeFloat = center / Math.max(1, track.clientWidth * 0.84);

      cardRefs.current.forEach((el, idx) => {
        if (!el) return;
        const cardCenter = el.offsetLeft + el.offsetWidth / 2;
        const norm = Math.min(1, Math.abs(center - cardCenter) / (el.offsetWidth * 0.92));

        // Center card emphasis (dramatic & smooth: 1.0 in center vs 0.84 on sides)
        const hScale = 1 - norm * 0.16;
        const hOpacity = 1 - norm * 0.36;
        const hDrop = norm * 16;

        // Vertical entrance convergence (spreads, drops, tilts when scrolling in/out)
        const diff = idx - activeFloat;
        const vSpreadX = diff * invV * 24;
        const vDropY = invV * (46 + Math.abs(diff) * 18);
        const vRotZ = diff * invV * -3.5;
        const vRotY = Math.max(-1, Math.min(1, -diff)) * invV * 18;
        const vScale = 0.88 + easedV * 0.12;
        const vOpacity = 0.4 + easedV * 0.6;

        const finalScale = hScale * vScale;
        const finalOpacity = hOpacity * vOpacity;

        el.style.transform = `perspective(1200px) translate3d(${vSpreadX.toFixed(1)}px, ${(hDrop + vDropY).toFixed(1)}px, 0) rotateY(${vRotY.toFixed(1)}deg) rotateZ(${vRotZ.toFixed(1)}deg) scale(${finalScale.toFixed(4)})`;
        el.style.opacity = finalOpacity.toFixed(3);
      });
    };

    const scheduleMotion = () => {
      cancelAnimationFrame(scrollRafRef.current);
      scrollRafRef.current = requestAnimationFrame(applyMobileMotion);
    };

    applyMobileMotion();

    const track = trackRef.current;
    window.addEventListener("scroll", scheduleMotion, { passive: true });
    window.addEventListener("resize", scheduleMotion, { passive: true });
    track?.addEventListener("scroll", scheduleMotion, { passive: true });

    return () => {
      cancelAnimationFrame(scrollRafRef.current);
      sectionObserver.disconnect();
      window.removeEventListener("scroll", scheduleMotion);
      window.removeEventListener("resize", scheduleMotion);
      track?.removeEventListener("scroll", scheduleMotion);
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

      {/* Desktop 5-Column Expanding Accordion (unchanged) */}
      <div
        ref={trackRef}
        className="hidden lg:flex lg:flex-row lg:gap-4 lg:h-[max(560px,80svh)]"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {PROJECTS.map((project, idx) => {
          // Stagger delay for the staircase effect (left to right on desktop)
          const delayMs = idx * 140;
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
              className={`group relative flex shrink-0 w-[84vw] sm:w-[62vw] h-[490px] sm:h-[520px] snap-center flex-col justify-between overflow-hidden bg-[#141314] cursor-pointer select-none will-change-transform lg:transition-[flex-grow] lg:duration-[1300ms] lg:ease-[cubic-bezier(0.22,1,0.36,1)] lg:w-auto lg:h-full lg:shrink lg:min-w-0 isolate ${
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

              {/* Stepped Staircase Curtain Mask (desktop only) */}
              <div
                className="hidden lg:block absolute inset-[-1px] bg-[#141314] z-30 pointer-events-none backface-hidden transition-transform duration-1000 ease-[cubic-bezier(0.76,0,0.24,1)]"
                style={{
                  transform: isRevealed ? "translate3d(0, 102%, 0)" : "translate3d(0, 0, 0)",
                  transitionDelay: `${delayMs}ms`,
                  willChange: "transform",
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Mobile-only 3D Perspective Carousel (matches /servicios/[slug] gallery, locked Y axis, swipeable) */}
      <div className="lg:hidden flex flex-col items-center">
        <div
          ref={mobileStageRef}
          onTouchStart={(e) => {
            mobileTouchXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = mobileTouchXRef.current;
            mobileTouchXRef.current = null;
            if (startX === null) return;
            const endX = e.changedTouches[0]?.clientX ?? startX;
            const deltaX = endX - startX;
            if (Math.abs(deltaX) > 38) {
              setMobileActive((prev) =>
                deltaX < 0
                  ? (prev + 1) % PROJECTS.length
                  : (prev - 1 + PROJECTS.length) % PROJECTS.length
              );
            }
          }}
          className="relative z-20 h-[400px] sm:h-[440px] w-full max-w-xl [perspective:1400px]"
        >
          {PROJECTS.map((project, idx) => {
            const isCurrent = idx === mobileActive;
            const displayTitle =
              lang === "en" ? (PROJECTS_EN[project.id]?.title ?? project.title) : project.title;
            return (
              <div
                key={`mobile-3d-${project.id}`}
                ref={(el) => {
                  mobileCardRefs.current[idx] = el;
                }}
                className="absolute left-1/2 top-0 h-full w-[min(17.5rem,66vw)] -ml-[min(8.75rem,33vw)] will-change-transform"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isCurrent) {
                      triggerPageTransition(() => {
                        router.push(`/servicios/${project.id}`);
                      });
                    } else {
                      setMobileActive(idx);
                    }
                  }}
                  className="relative block size-full overflow-hidden rounded-none bg-[#141314] text-left shadow-[0_24px_50px_rgba(0,0,0,0.45)] outline-none cursor-pointer"
                >
                  <Image
                    src={project.image}
                    alt={displayTitle}
                    fill
                    sizes="66vw"
                    className="object-cover"
                    loading={idx < 3 ? "eager" : undefined}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#141314]/92 via-[#141314]/25 to-transparent"
                  />
                  <span className="absolute inset-x-0 bottom-0 p-5 pt-14 text-white">
                    <span className="block font-sans text-lg font-bold tracking-tight uppercase leading-tight">
                      {displayTitle}
                    </span>
                    <span
                      className={`mt-2.5 inline-block border-b border-white/75 pb-0.5 font-mono text-[10px] tracking-[0.16em] text-white uppercase transition-[opacity,transform] duration-300 ${
                        isCurrent ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                      }`}
                    >
                      {lang === "es" ? "Ver servicio +" : "View service +"}
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Mobile infinite arrows */}
        <div className="mt-8 flex items-center gap-3">
          <button
            type="button"
            aria-label={lang === "es" ? "Anterior" : "Previous"}
            onClick={() =>
              setMobileActive((prev) => (prev - 1 + PROJECTS.length) % PROJECTS.length)
            }
            className="grid size-10 place-items-center border border-white/20 bg-white/5 text-white active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="size-4" />
          </button>
          <p className="w-16 text-center font-mono text-xs tracking-[0.16em] tabular-nums text-[#e6d4be]">
            0{mobileActive + 1} / 0{PROJECTS.length}
          </p>
          <button
            type="button"
            aria-label={lang === "es" ? "Siguiente" : "Next"}
            onClick={() => setMobileActive((prev) => (prev + 1) % PROJECTS.length)}
            className="grid size-10 place-items-center border border-white/20 bg-white/5 text-white active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <p className="mt-4 font-mono text-[10px] tracking-[0.2em] text-[#8e8d8e] uppercase select-none">
          {lang === "es" ? "← Desliza para ver más →" : "← Swipe to explore →"}
        </p>
      </div>
    </section>
  );
}
