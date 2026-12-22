"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import TumbleDeckShowcase, { type TumbleCard } from "@/components/ui/tumble-deck-showcase";
import PortfolioProjectModal from "@/components/PortfolioProjectModal";
import { useLanguage } from "@/context/LanguageContext";
import { usePreloader } from "@/context/PreloaderContext";
import { getPortfolioProjects, type PortfolioProject } from "@/data/portfolio";

export default function PortfolioDeckSection() {
  const { lang } = useLanguage();
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const stepRef = useRef<{
    step: (dir: 1 | -1) => void;
    goToIndex: (index: number) => void;
  } | null>(null);
  const [controlledPos, setControlledPos] = useState(0);
  const scrollPosRef = useRef(0);
  const manualOffsetRef = useRef(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [openProject, setOpenProject] = useState<PortfolioProject | null>(null);

  const projects = useMemo(() => getPortfolioProjects(lang), [lang]);
  const cards: TumbleCard[] = useMemo(
    () =>
      projects.map((p) => ({
        src: p.image,
        alt: `${p.client} — ${p.serviceTitle}`,
        client: p.client,
        logo: p.logo,
        title: p.serviceTitle,
        category: p.serviceTitle,
        number: p.number,
      })),
    [projects]
  );

  const totalCards = projects.length;

  // Drive the 3D card deck directly from page scroll progress (zero scroll-hijacking)
  useEffect(() => {
    let rafId: number | null = null;

    const updateFromScroll = () => {
      rafId = null;
      const el = sectionRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(el.offsetHeight - window.innerHeight, 1);
      const traveled = Math.min(Math.max(-rect.top, 0), scrollable);
      const progress = traveled / scrollable;

      const nextScrollPos = progress * totalCards;
      scrollPosRef.current = nextScrollPos;
      setControlledPos(nextScrollPos + manualOffsetRef.current);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateFromScroll);
      }
    };

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [totalCards]);

  const handleActiveChange = useCallback((idx: number) => {
    setActiveIdx(idx);
  }, []);

  const handleCardClick = useCallback(
    (idx: number) => {
      const selected = projects[idx];
      if (selected) setOpenProject(selected);
    },
    [projects]
  );

  const currentProject = projects[activeIdx] ?? projects[0];

  return (
    <>
      <section
        ref={sectionRef}
        data-light-section
        aria-label={lang === "es" ? "Portafolio seleccionado" : "Selected portfolio"}
        className="relative z-10 w-full bg-transparent text-[#141314]"
        style={{ height: "340vh" }}
      >
        <div className="sticky top-0 h-[100svh] w-full flex flex-col overflow-hidden bg-transparent">
          {/* Top Editorial Header Row */}
          <div
            className="relative z-20 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between border-b border-black/10 pt-20 sm:pt-26 pb-3 sm:pb-4"
            style={{
              paddingLeft: "clamp(20px, 3vw, 48px)",
              paddingRight: "clamp(20px, 3vw, 48px)",
            }}
          >
            <div>
              <p className="font-mono text-[10px] sm:text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-1">
                {lang === "es" ? "TRABAJO SELECCIONADO" : "SELECTED WORK"}
              </p>
              <h2 className="font-sans text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] leading-[0.95] text-[#141314] uppercase">
                {lang === "es" ? "PORTAFOLIO" : "PORTFOLIO"}
              </h2>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-5">
              <div className="text-left sm:text-right">
                <p className="font-mono text-[11px] font-bold tracking-[0.14em] text-[#141314] uppercase">
                  {currentProject.number} / 0{totalCards} — {currentProject.client}
                </p>
                <p className="font-mono text-[10px] tracking-[0.14em] text-[#666566] uppercase">
                  {currentProject.serviceTitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    manualOffsetRef.current -= 1;
                    setControlledPos(scrollPosRef.current + manualOffsetRef.current);
                  }}
                  aria-label={lang === "es" ? "Proyecto anterior" : "Previous project"}
                  className="flex h-9 w-9 items-center justify-center border border-black/15 bg-white text-[#141314] transition-colors hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    manualOffsetRef.current += 1;
                    setControlledPos(scrollPosRef.current + manualOffsetRef.current);
                  }}
                  aria-label={lang === "es" ? "Siguiente proyecto" : "Next project"}
                  className="flex h-9 w-9 items-center justify-center border border-black/15 bg-white text-[#141314] transition-colors hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 3D Tumble Deck Centerpiece (click opens project detail with Polaroid carousel) */}
          <div className="relative flex-1 min-h-0 w-full">
            <TumbleDeckShowcase
              cards={cards}
              height="100%"
              aspect={1.85}
              depth={4}
              background="transparent"
              allowWheel={false}
              controlledPos={controlledPos}
              onActiveIndexChange={handleActiveChange}
              onCardClick={handleCardClick}
              stepRef={stepRef}
              ariaLabel={
                lang === "es"
                  ? "Galería 3D de proyectos D-CREATIVO"
                  : "D-CREATIVO 3D project showcase"
              }
            />
          </div>

          {/* Bottom Editorial Status Bar */}
          <div
            className="relative z-20 flex items-center justify-between border-t border-black/10 py-4 bg-[#f4f3ef]"
            style={{
              paddingLeft: "clamp(20px, 3vw, 48px)",
              paddingRight: "clamp(20px, 3vw, 48px)",
            }}
          >
            <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.18em] text-[#666566] uppercase">
              {lang === "es"
                ? "SCROLL PARA CAER · CLIC PARA ABRIR PROYECTO"
                : "SCROLL TO FLIP · CLICK TO OPEN PROJECT"}
            </span>

            <button
              type="button"
              onClick={() =>
                triggerPageTransition(() => {
                  router.push("/portafolio");
                })
              }
              className="group inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#141314] uppercase border border-[#141314] px-4 py-2 transition-colors hover:bg-[#141314] hover:text-[#e6d4be] cursor-pointer"
            >
              <span>{lang === "es" ? "VER PORTAFOLIO" : "VIEW PORTFOLIO"}</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>

            {/* GPU Scroll Progress Hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-black/5"
            >
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-[#141314] will-change-transform"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
          </div>
        </div>
      </section>

      <PortfolioProjectModal
        project={openProject}
        onClose={() => setOpenProject(null)}
      />
    </>
  );
}
