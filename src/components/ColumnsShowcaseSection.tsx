"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import InteractiveCtaButton from "./InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";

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

export default function ColumnsShowcaseSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const lastPointerTypeRef = useRef<string>("mouse");
  const [isRevealed, setIsRevealed] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();

  // Stepped staircase reveal on scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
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
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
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
            Trabajo selecto.
          </h2>
          <p className="font-sans text-[15px] sm:text-[16px] text-[#8e8d8e] leading-[1.65] mt-5 max-w-md">
            Sitios seleccionados para marcas de consumo, deportes y entretenimiento. El trabajo trasciende.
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

      {/* 5 Vertical Columns Container (Accordion on desktop hover) */}
      <div
        className="grid min-h-[660px] grid-cols-1 gap-4 sm:grid-cols-2 lg:flex lg:flex-row lg:h-[max(560px,80svh)] lg:min-h-0"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        {PROJECTS.map((project, idx) => {
          // Stagger delay for the staircase effect (left to right)
          const delayMs = idx * 140;
          const isHovered = hoveredIndex === idx;
          const isAnyHovered = hoveredIndex !== null;
          const isDimmed = isAnyHovered && !isHovered;

          return (
            <div
              key={project.id}
              role="link"
              tabIndex={0}
              onPointerDown={(e) => {
                lastPointerTypeRef.current = e.pointerType;
              }}
              onClick={() => {
                // On touch (including iPadOS Safari, which can fire mouseenter before click),
                // first tap expands the card and second tap navigates to detail.
                if (lastPointerTypeRef.current !== "mouse" && hoveredIndex !== idx) {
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
              className={`group relative flex min-h-[420px] flex-col justify-between overflow-hidden bg-[#141314] cursor-pointer select-none transition-[flex-grow] duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] sm:min-h-[500px] lg:h-full lg:min-h-0 lg:min-w-0 isolate ${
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
                className="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                loading={idx < 3 ? "eager" : undefined}
              />

              {/* Dim overlay for non-hovered cards (keeps corners crisp, avoids parent opacity bleed) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-[#141314]/55 transition-opacity duration-400 ease-out ${
                  isDimmed ? "opacity-100" : "opacity-0"
                }`}
              />

              {/* Full-coverage dark gradient overlay for the active/hovered card */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 transition-opacity duration-400 ease-out max-lg:opacity-100 ${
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

              {/* Bottom Info Bar: Title & Services (expands comfortably on hover) */}
              <div
                className={`relative z-10 flex flex-col justify-end p-5 lg:p-8 transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] max-lg:pointer-events-auto max-lg:translate-y-0 max-lg:opacity-100 ${isHovered
                  ? "opacity-100 translate-y-0 pointer-events-auto delay-100"
                  : "opacity-0 translate-y-6 pointer-events-none"
                  }`}
              >
                <div className="flex flex-col gap-1 mb-3 lg:mb-4">
                  <h3 className="font-sans text-xl sm:text-2xl lg:text-3xl tracking-[-0.015em] text-white font-bold uppercase lg:whitespace-nowrap">
                    {project.title}
                  </h3>
                </div>

                {project.services ? (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-2 font-mono text-[11px] sm:text-xs lg:text-[13px] leading-[1.45] text-[#e5e4e5] uppercase">
                    {project.services.map((service) => (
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

              {/* Stepped Staircase Curtain Mask (slides down from top to bottom) */}
              <div
                className="absolute inset-0 bg-[#141314] z-30 pointer-events-none transition-transform duration-1000 ease-[cubic-bezier(0.76,0,0.24,1)]"
                style={{
                  transform: isRevealed ? "translateY(101%)" : "translateY(0%)",
                  transitionDelay: `${delayMs}ms`,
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
