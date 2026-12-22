"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import MobileServiceBook, { type BookServicePage } from "./MobileServiceBook";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";

interface ServiceCardItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  image: string;
}

const SERVICES: ServiceCardItem[] = [
  {
    id: "produccion-audiovisual",
    index: "01",
    title: "PRODUCCIÓN AUDIOVISUAL",
    subtitle: "FOTOGRAFÍA & VÍDEO COMERCIAL",
    image: "/projects/3.webp",
  },
  {
    id: "marketing-y-comunicacion",
    index: "02",
    title: "MARKETING Y COMUNICACIÓN",
    subtitle: "ESTRATEGIA, CAMPAÑAS & REDES",
    image: "/projects/1.webp",
  },
  {
    id: "desarrollo-web",
    index: "03",
    title: "DESARROLLO WEB",
    subtitle: "EXPERIENCIAS DIGITALES & E-COMMERCE",
    image: "/projects/4.webp",
  },
  {
    id: "soluciones-impresas",
    index: "04",
    title: "SOLUCIONES IMPRESAS",
    subtitle: "EDITORIAL, PACKAGING & GRAN FORMATO",
    image: "/projects/2.webp",
  },
  {
    id: "consultoria-legal-de-marca",
    index: "05",
    title: "CONSULTORÍA LEGAL DE MARCA",
    subtitle: "REGISTRO, VIGILANCIA & PROTECCIÓN",
    image: "/projects/5.webp",
  },
];

const SERVICES_EN: Record<string, { title: string; subtitle: string }> = {
  "produccion-audiovisual": {
    title: "AUDIOVISUAL PRODUCTION",
    subtitle: "PHOTOGRAPHY & COMMERCIAL VIDEO",
  },
  "marketing-y-comunicacion": {
    title: "MARKETING & COMMUNICATION",
    subtitle: "STRATEGY, CAMPAIGNS & SOCIAL",
  },
  "desarrollo-web": {
    title: "WEB DEVELOPMENT",
    subtitle: "DIGITAL EXPERIENCES & E-COMMERCE",
  },
  "soluciones-impresas": {
    title: "PRINT SOLUTIONS",
    subtitle: "EDITORIAL, PACKAGING & LARGE FORMAT",
  },
  "consultoria-legal-de-marca": {
    title: "TRADEMARK & BRAND LAW",
    subtitle: "FILING, WATCH & BRAND PROTECTION",
  },
};

export default function ColumnsShowcaseSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const desktopCardRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Per-card live 3D hover tilt state (smoothly damped inside RAF loop)
  const hoverTiltTargetRef = useRef<{ rx: number; ry: number; lift: number }[]>(
    SERVICES.map(() => ({ rx: 0, ry: 0, lift: 0 }))
  );
  const hoverTiltCurrentRef = useRef<{ rx: number; ry: number; lift: number }[]>(
    SERVICES.map(() => ({ rx: 0, ry: 0, lift: 0 }))
  );

  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();
  const { lang } = useLanguage();

  const localizedPages: BookServicePage[] = useMemo(
    () =>
      SERVICES.map((s) => {
        const en = lang === "en" ? SERVICES_EN[s.id] : null;
        return {
          id: s.id,
          index: s.index,
          title: en?.title ?? s.title,
          subtitle: en?.subtitle ?? s.subtitle,
          image: s.image,
        };
      }),
    [lang]
  );

  // 60fps scroll-driven Thinker ASCII ribbon + subtle 3D parallax & live cursor tilt on desktop cards
  useEffect(() => {
    let rafId = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);

      const section = sectionRef.current;
      if (!section) return;

      if (window.innerWidth < 1024) return;

      const vh = window.innerHeight || 800;
      const rect = section.getBoundingClientRect();

      // Normalized scroll offset around center [-1..1] for subtle 3D depth parallax
      const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / Math.max(1, vh);
      const clampedCenter = Math.max(-1.2, Math.min(1.2, centerOffset));
      const timeSec = now * 0.0012;

      for (let i = 0; i < SERVICES.length; i++) {
        const card = desktopCardRefs.current[i];
        if (!card) continue;

        const htTarget = hoverTiltTargetRef.current[i];
        const htCur = hoverTiltCurrentRef.current[i];
        htCur.rx += (htTarget.rx - htCur.rx) * 0.14;
        htCur.ry += (htTarget.ry - htCur.ry) * 0.14;
        htCur.lift += (htTarget.lift - htCur.lift) * 0.14;

        // Subtle 3D perspective angle per column (matching PerspectiveGallery!)
        const colBias = i < 3 ? (i - 1) * -4.2 : i === 3 ? 3.5 : -3.5;
        const parallaxY = clampedCenter * (i < 3 ? -12 : 12);
        const floatY = Math.sin(timeSec * 1.4 + i * 1.25) * 3.2;
        const scale = 1 + htCur.lift * 0.045;

        card.style.transform = `perspective(1350px) translate3d(0, ${(parallaxY + floatY - htCur.lift * 10).toFixed(2)}px, ${(htCur.lift * 32).toFixed(1)}px) rotateX(${(htCur.rx + clampedCenter * -2.2).toFixed(2)}deg) rotateY(${(colBias + htCur.ry).toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        card.style.zIndex = htCur.lift > 0.15 ? "35" : String(10 + i);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCardPointerMove = (
    e: React.PointerEvent<HTMLDivElement>,
    idx: number
  ) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    hoverTiltTargetRef.current[idx] = {
      rx: -ny * 15,
      ry: nx * 16,
      lift: 1,
    };
    e.currentTarget.style.setProperty("--glare-x", `${((nx + 0.5) * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty("--glare-y", `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const handleCardPointerLeave = (idx: number) => {
    hoverTiltTargetRef.current[idx] = { rx: 0, ry: 0, lift: 0 };
    setHoveredIdx((prev) => (prev === idx ? null : prev));
  };

  const navigateToService = (id: string) => {
    triggerPageTransition(() => {
      router.push(`/servicios/${id}`);
    });
  };

  const topRow = localizedPages.slice(0, 3);
  const bottomRow = localizedPages.slice(3, 5);

  const renderDesktopCard = (service: BookServicePage, idx: number) => {
    const isHovered = hoveredIdx === idx;
    return (
      <div
        key={service.id}
        ref={(el) => {
          desktopCardRefs.current[idx] = el;
        }}
        role="link"
        tabIndex={0}
        aria-label={service.title}
        onPointerEnter={() => setHoveredIdx(idx)}
        onPointerMove={(e) => handleCardPointerMove(e, idx)}
        onPointerLeave={() => handleCardPointerLeave(idx)}
        onClick={() => navigateToService(service.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            navigateToService(service.id);
          }
        }}
        className={`relative w-[clamp(250px,25.5vw,350px)] h-[clamp(245px,34vh,330px)] overflow-hidden bg-[#141314] cursor-pointer outline-none select-none will-change-transform transition-shadow duration-300 ${
          isHovered
            ? "shadow-[0_34px_70px_rgba(0,0,0,0.42)]"
            : "shadow-[0_22px_48px_rgba(0,0,0,0.24)]"
        }`}
      >
        <Image
          src={service.image}
          alt={service.title}
          fill
          sizes="(max-width: 1280px) 30vw, 360px"
          className={`object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isHovered ? "scale-[1.07]" : "scale-100"
          }`}
          loading="eager"
        />

        {/* Deep bottom scrim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141314]/95 via-[#141314]/38 to-[#141314]/15"
        />

        {/* Dynamic cursor-tracked specular glass sheen */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
            isHovered ? "opacity-100" : "opacity-0"
          }`}
          style={{
            background:
              "radial-gradient(280px circle at var(--glare-x, 50%) var(--glare-y, 35%), rgba(230,212,190,0.24) 0%, rgba(255,255,255,0.08) 38%, transparent 72%)",
          }}
        />

        {/* Top row: 90° obsidian index badge + arrow */}
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
          <span className="inline-flex items-center bg-[#141314]/80 backdrop-blur-sm px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-[#e6d4be]">
            {service.index}
          </span>
          <span
            className={`grid h-8 w-8 place-items-center bg-[#141314]/75 text-white transition-all duration-300 ${
              isHovered
                ? "bg-[#e6d4be] text-[#141314] translate-x-0.5 -translate-y-0.5"
                : "opacity-80"
            }`}
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>

        {/* Bottom info block */}
        <div className="absolute inset-x-0 bottom-0 z-10 p-5 pt-14 text-white">
          <h3
            className={`font-sans text-[17px] xl:text-[19px] font-bold tracking-tight uppercase leading-[1.08] text-white ${
              isHovered ? "card-title-shimmer-dark-sweep" : ""
            }`}
          >
            {service.title}
          </h3>
          <p className="mt-1.5 font-mono text-[10px] xl:text-[11px] font-medium tracking-[0.1em] text-white/85 uppercase">
            {service.subtitle}
          </p>
          <span
            className={`mt-3 inline-block border-b border-[#e6d4be] pb-0.5 font-mono text-[10px] tracking-[0.18em] text-[#e6d4be] uppercase transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isHovered ? "opacity-100 translate-y-0" : "opacity-75 translate-y-0.5"
            }`}
          >
            {lang === "es" ? "Ver servicio +" : "View service +"}
          </span>
        </div>
      </div>
    );
  };

  return (
    <section
      ref={sectionRef}
      data-light-section
      aria-label={lang === "es" ? "Servicios D-CREATIVO" : "D-CREATIVO Services"}
      className="relative w-full bg-transparent text-[#141314]"
      style={{
        paddingTop: "clamp(84px, 10vh, 128px)",
        paddingBottom: "clamp(72px, 9vh, 118px)",
        paddingLeft: "clamp(20px, 3vw, 48px)",
        paddingRight: "clamp(20px, 3vw, 48px)",
      }}
    >
      {/* Clean Editorial Heading */}
      <div className="relative z-20 mb-10 lg:mb-14 select-none">
        <h2 className="font-[family-name:var(--font-dm-serif-display)] text-4xl sm:text-5xl xl:text-[56px] font-normal tracking-[-0.025em] text-[#141314] leading-[0.98] uppercase">
          {lang === "es" ? "Nuestros servicios." : "Our services."}
        </h2>
      </div>

      {/* Desktop: All 5 Full-Bleed 3D Photo Cards visible immediately (3 top + 2 bottom centered) */}
      <div className="hidden lg:flex relative z-10 flex-col items-center justify-center gap-[clamp(18px,2.4vh,28px)]">
        <div className="flex items-center justify-center gap-[clamp(18px,2.2vw,30px)]">
          {topRow.map((service, i) => renderDesktopCard(service, i))}
        </div>
        <div className="flex items-center justify-center gap-[clamp(18px,2.2vw,30px)]">
          {bottomRow.map((service, i) => renderDesktopCard(service, i + 3))}
        </div>
      </div>

      {/* Mobile & Tablet (< 1024px): Interactive Physical Page-Curl Service Book */}
      <div className="relative z-10 lg:hidden">
        <MobileServiceBook
          pages={localizedPages}
          lang={lang}
          onOpenService={navigateToService}
        />
      </div>
    </section>
  );
}
