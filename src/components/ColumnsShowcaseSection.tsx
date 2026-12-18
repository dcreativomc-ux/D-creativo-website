"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import InteractiveCtaButton from "./InteractiveCtaButton";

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
  const [isRevealed, setIsRevealed] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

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

      {/* 5 Vertical Columns Container */}
      <div className="grid min-h-[660px] grid-cols-1 gap-4 sm:grid-cols-2 lg:min-h-[max(540px,80svh)] lg:grid-cols-5">
        {PROJECTS.map((project, idx) => {
          // Stagger delay for the staircase effect (left to right)
          const delayMs = idx * 140;
          const isHovered = hoveredIndex === idx;
          const isAnyHovered = hoveredIndex !== null;
          const isDimmed = isAnyHovered && !isHovered;

          return (
            <div
              key={project.id}
              className={`group relative flex min-h-[420px] flex-col justify-between overflow-hidden bg-[#141314] select-none transition-opacity duration-500 ease-out sm:min-h-[500px] lg:h-full lg:min-h-[540px] ${isDimmed ? "opacity-45" : "opacity-100"
                }`}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Background Image with Zoom */}
              <div className="absolute -inset-px overflow-hidden">
                <Image
                  src={project.image}
                  alt={project.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 20vw"
                  className="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.06]"
                  loading={idx < 3 ? "eager" : undefined}
                />
              </div>

              {/* Dark Gradient Overlay - ONLY visible on hover */}
              <div
                className={`absolute inset-0 bg-[#141314]/45 bg-gradient-to-t from-[#141314] via-[#141314]/65 to-transparent pointer-events-none transition-opacity duration-400 ease-out max-lg:opacity-100 ${isHovered ? "opacity-100" : "opacity-0"
                  }`}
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

              {/* Bottom Info Bar: Title, Bracketed Tags & Description (ONLY ON HOVER) */}
              <div
                className={`relative z-10 flex flex-col justify-end p-5 transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] max-lg:pointer-events-auto max-lg:translate-y-0 max-lg:opacity-100 ${isHovered
                  ? "opacity-100 translate-y-0 pointer-events-auto"
                  : "opacity-0 translate-y-6 pointer-events-none"
                  }`}
              >
                {/* Title and Bracketed Tag Row */}
                <div className="flex flex-col gap-1 mb-2.5">
                  <h3 className="font-mono text-sm sm:text-[15px] tracking-[0.08em] text-white font-bold uppercase">
                    {project.title}
                  </h3>

                </div>

                {project.services ? (
                  <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[10.5px] sm:text-[11px] leading-[1.4] text-[#d4d3d4] uppercase">
                    {project.services.map((service) => (
                      <li key={service} className="before:mr-1 before:text-[#e6d4be] before:content-['+']">
                        {service}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="font-sans text-[13px] text-[#d4d3d4] leading-[1.5] line-clamp-2">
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
