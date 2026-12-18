"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import FooterSection from "@/components/FooterSection";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";

type Category = "Todos" | "Audiovisual" | "Branding" | "Web" | "Impresos";

interface PortfolioWork {
  id: string;
  title: string;
  client: string;
  category: Exclude<Category, "Todos">;
  year: string;
  image: string;
  summary: string;
  deliverables: string[];
}

const WORKS: PortfolioWork[] = [
  {
    id: "barcelo-audiovisual",
    title: "Campaña Visual & Hospitalidad",
    client: "Barceló Hotel Group",
    category: "Audiovisual",
    year: "2026",
    image: "/projects/3.webp",
    summary:
      "Producción fotográfica de arquitectura, interiores y experiencias de destino para campañas internacionales.",
    deliverables: ["Fotografía de arquitectura", "Video promocional", "Dirección de arte"],
  },
  {
    id: "huatulgo-branding",
    title: "Identidad & Merchandising",
    client: "HuatulGO",
    category: "Branding",
    year: "2025",
    image: "/projects/1.webp",
    summary:
      "Creación de identidad visual fresca, sistema gráfico aplicado a textiles y estrategia de lanzamiento digital.",
    deliverables: ["Branding", "Aplicaciones impresas", "Social Media"],
  },
  {
    id: "arquitectura-web",
    title: "Plataforma & Automatización Digital",
    client: "D-Creativo Labs",
    category: "Web",
    year: "2026",
    image: "/projects/4.webp",
    summary:
      "Desarrollo web a medida con flujos automatizados, arquitectura de conversión y rendimiento optimizado.",
    deliverables: ["Desarrollo Web", "UX/UI", "Integraciones CRM"],
  },
  {
    id: "ucsa-editorial",
    title: "Dossier Corporativo & Editorial",
    client: "UCSA",
    category: "Impresos",
    year: "2025",
    image: "/projects/2.webp",
    summary:
      "Diseño editorial de alto formato, fotografía documental de equipo y acabados especiales para presentación ejecutiva.",
    deliverables: ["Diseño editorial", "Fotografía documental", "Impresión fine art"],
  },
  {
    id: "identidad-papeleria",
    title: "Sistema Corporativo D-Creativo",
    client: "D-Creativo Studio",
    category: "Branding",
    year: "2026",
    image: "/projects/5.webp",
    summary:
      "Papelería ejecutiva, carpetas corporativas y lineamientos tipográficos bajo una estética minimalista de alto contraste.",
    deliverables: ["Papelería corporativa", "Identidad visual", "Registro de marca"],
  },
];

const CATEGORIES: Category[] = ["Todos", "Audiovisual", "Branding", "Web", "Impresos"];

export default function PortafolioPage() {
  const [activeCategory, setActiveCategory] = useState<Category>("Todos");
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const { triggerPageTransition, replayPreloader } = usePreloader();

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const filtered =
    activeCategory === "Todos"
      ? WORKS
      : WORKS.filter((w) => w.category === activeCategory);

  return (
    <div className="min-h-screen w-full bg-[#141314] text-[#eeeeee]">
      {/* Hero */}
      <section
        className="pt-32 sm:pt-40 pb-12 border-b border-white/10"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div
          className={`flex flex-col lg:flex-row lg:items-end justify-between gap-8 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="max-w-3xl">
            <p className="font-mono text-xs tracking-[0.2em] text-[#e6d4be] uppercase mb-4">
              PORTAFOLIO SELECTO · 2024 — 2026
            </p>
            <h1
              className="text-4xl sm:text-6xl lg:text-7xl font-normal tracking-tight leading-[1.02] text-[#ffffff]"
              style={{ fontFamily: "var(--font-dm-serif-display), serif" }}
            >
              Proyectos que{" "}
              <span className="italic text-[#e6d4be]">trascienden la pantalla.</span>
            </h1>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 font-mono text-[11px] tracking-[0.12em] uppercase border transition-all duration-200 cursor-pointer ${
                    active
                      ? "bg-[#e6d4be] text-[#141314] border-[#e6d4be] font-bold"
                      : "bg-transparent text-[#c0bfc0] border-white/15 hover:border-[#e6d4be]/60 hover:text-[#ffffff]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Portfolio Grid */}
      <section
        className="py-14 sm:py-20"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((work, idx) => (
            <article
              key={work.id}
              style={{ transitionDelay: `${80 + idx * 60}ms` }}
              className={`group flex flex-col border border-white/10 bg-[#191819] overflow-hidden transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[#e6d4be]/50 ${
                mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
              }`}
            >
              <div className="relative h-72 sm:h-80 w-full overflow-hidden bg-[#141314]">
                <Image
                  src={work.image}
                  alt={work.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#191819] via-transparent to-transparent opacity-80" />
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="bg-[#141314]/85 backdrop-blur-md border border-white/15 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] text-[#e6d4be] uppercase">
                    {work.category}
                  </span>
                </div>
                <span className="absolute top-4 right-4 font-mono text-[11px] text-[#c0bfc0] bg-[#141314]/80 px-2 py-0.5 border border-white/10">
                  {work.year}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.14em] text-[#e6d4be] uppercase mb-1.5">
                    {work.client}
                  </p>
                  <h2 className="font-sans text-xl font-bold text-[#ffffff] tracking-tight mb-2.5">
                    {work.title}
                  </h2>
                  <p className="font-sans text-sm text-[#b3b2b3] leading-relaxed">
                    {work.summary}
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 flex flex-wrap gap-2">
                  {work.deliverables.map((d) => (
                    <span
                      key={d}
                      className="font-mono text-[10px] tracking-wider text-[#c0bfc0] uppercase border border-white/15 px-2.5 py-1"
                    >
                      + {d}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 sm:mt-20 border border-white/10 bg-[#191819] p-8 sm:p-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-mono text-xs tracking-[0.18em] text-[#e6d4be] uppercase mb-2">
              ¿TIENES UN PROYECTO EN MENTE?
            </p>
            <h3 className="font-sans text-2xl sm:text-3xl font-bold text-[#ffffff]">
              Hagamos que tu marca sea la próxima historia.
            </h3>
          </div>
          <InteractiveCtaButton
            text="AGENDA UNA CITA"
            onClick={() =>
              triggerPageTransition(() => {
                replayPreloader();
                router.push("/contacto");
              })
            }
          />
        </div>
      </section>

      <FooterSection />
    </div>
  );
}
