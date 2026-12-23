"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import FooterSection from "@/components/FooterSection";
import FooterCurtainReveal from "@/components/FooterCurtainReveal";
import TumbleDeckShowcase, { type TumbleCard } from "@/components/ui/tumble-deck-showcase";
import PortfolioProjectModal from "@/components/PortfolioProjectModal";
import { useLanguage } from "@/context/LanguageContext";
import ElasticHeading from "@/components/ElasticHeading";
import { getPortfolioProjects, type PortfolioProject } from "@/data/portfolio";

export default function PortafolioPage() {
  const { lang } = useLanguage();
  const [activeIdx, setActiveIdx] = useState(0);
  const [controlledPos, setControlledPos] = useState(0);
  const scrollPosRef = useRef(0);
  const manualOffsetRef = useRef(0);
  const [openProject, setOpenProject] = useState<PortfolioProject | null>(null);
  const trackSectionRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const stepRef = useRef<{
    step: (dir: 1 | -1) => void;
    goToIndex: (index: number) => void;
  } | null>(null);

  const projects = useMemo(() => getPortfolioProjects(lang), [lang]);
  const totalCards = projects.length;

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

  // Scroll-driven tumble deck (works seamlessly with mouse wheel on desktop AND vertical swipe on iPad/iPhone)
  useEffect(() => {
    let rafId: number | null = null;

    const updateFromScroll = () => {
      rafId = null;
      const el = trackSectionRef.current;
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

  // Step endlessly forward/backward (cards fall & swoop sideways to the rear without stuttering)
  const stepDeck = useCallback((dir: 1 | -1) => {
    manualOffsetRef.current += dir;
    setControlledPos(scrollPosRef.current + manualOffsetRef.current);
  }, []);

  // Jump cleanly forward to a chosen service tab so fallen cards glide sideways to the rear
  const jumpToCardIndex = useCallback(
    (targetIdx: number) => {
      const currentTotal = Math.round(scrollPosRef.current + manualOffsetRef.current);
      const currentMod = ((currentTotal % totalCards) + totalCards) % totalCards;
      const forwardDelta = (targetIdx - currentMod + totalCards) % totalCards;
      if (forwardDelta === 0) return;
      manualOffsetRef.current += forwardDelta;
      setControlledPos(scrollPosRef.current + manualOffsetRef.current);
    },
    [totalCards]
  );

  const activeProject = projects[activeIdx] ?? projects[0];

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

  return (
    <div className="relative min-h-screen w-full bg-[#141314] text-[#141314]">
      <div
        data-light-section
        className="relative z-10 bg-[#f4f3ef] shadow-[0_28px_70px_rgba(0,0,0,0.48)]"
      >
        {/* Editorial Hero Header */}
        <section
          className="pt-28 sm:pt-36 pb-6 border-b border-black/10"
          style={{
            paddingLeft: "clamp(20px, 3vw, 48px)",
            paddingRight: "clamp(20px, 3vw, 48px)",
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div>
              <p className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-2">
                {lang === "es" ? "ARCHIVO CREATIVO — D-CREATIVO" : "CREATIVE ARCHIVE — D-CREATIVO"}
              </p>
              <ElasticHeading
                as="h1"
                text={lang === "es" ? "PORTAFOLIO" : "PORTFOLIO"}
                className="font-sans text-5xl sm:text-7xl lg:text-[84px] font-bold tracking-[-0.045em] leading-[0.94] text-[#141314] uppercase cursor-default"
              />
            </div>

            <p className="max-w-md font-sans text-sm sm:text-base text-[#525152] leading-relaxed">
              {lang === "es"
                ? "Haz scroll para recorrer los proyectos o elige un servicio arriba. Toca cualquier tarjeta para abrir su detalle."
                : "Scroll to tumble through projects or pick a service above. Tap any card to open its case study."}
            </p>
          </div>
        </section>

        {/* Scroll-Driven Sticky 3D Tumble Deck Stage */}
        <section
          ref={trackSectionRef}
          className="relative w-full"
          style={{ height: "320vh" }}
        >
          <div className="sticky top-0 h-[100svh] w-full flex flex-col overflow-hidden bg-[#f4f3ef]">
            {/* Sticky Filter & Active Project HUD */}
            <div
              className="flex flex-col gap-3 pt-24 sm:pt-28 pb-3 border-b border-black/10 bg-[#f4f3ef]"
              style={{
                paddingLeft: "clamp(20px, 3vw, 48px)",
                paddingRight: "clamp(20px, 3vw, 48px)",
              }}
            >
              {/* Smart Cascade Filter Bar */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {projects.map((proj, idx) => {
                  const isSelected = idx === activeIdx;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => jumpToCardIndex(idx)}
                      className={`px-3 py-1.5 border font-mono text-[10px] sm:text-[11px] tracking-[0.12em] uppercase rounded-none hover:rounded-[22px] transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] duration-300 cursor-pointer ${
                        isSelected
                          ? "bg-[#141314] text-white border-[#141314]"
                          : "bg-white text-[#141314] border-black/15 hover:border-[#141314]"
                      }`}
                    >
                      {proj.number} · {proj.serviceTitle}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="shrink-0 border border-black/20 bg-white text-[#141314] font-mono text-xs font-bold tracking-[0.16em] px-3 py-1 uppercase">
                    {activeProject.number} / {String(totalCards).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <p className="font-sans text-sm sm:text-base font-bold tracking-[0.02em] text-[#141314] uppercase truncate">
                      {activeProject.client}
                    </p>
                    <p className="font-mono text-[10px] tracking-[0.16em] text-[#666566] uppercase truncate">
                      {activeProject.serviceTitle} · {activeProject.year}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => stepDeck(-1)}
                    aria-label={lang === "es" ? "Anterior" : "Previous"}
                    className="flex h-9 w-9 items-center justify-center border border-black/15 bg-white text-[#141314] rounded-none hover:rounded-[18px] transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#141314] hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepDeck(1)}
                    aria-label={lang === "es" ? "Siguiente" : "Next"}
                    className="flex h-9 w-9 items-center justify-center border border-black/15 bg-white text-[#141314] rounded-none hover:rounded-[18px] transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#141314] hover:text-white cursor-pointer"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenProject(activeProject)}
                    className="group inline-flex h-9 items-center gap-2 border border-[#141314] bg-[#141314] px-4 font-mono text-[11px] font-semibold tracking-[0.14em] text-white uppercase rounded-none hover:rounded-[18px] transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#262526] cursor-pointer"
                  >
                    <span>{lang === "es" ? "ABRIR DETALLE" : "OPEN PROJECT"}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* 3D Deck Centerpiece */}
            <div className="relative flex-1 min-h-0 w-full">
              <TumbleDeckShowcase
                cards={cards}
                height="100%"
                aspect={1.75}
                depth={4}
                background="#f4f3ef"
                allowWheel={false}
                controlledPos={controlledPos}
                onActiveIndexChange={handleActiveChange}
                onCardClick={handleCardClick}
                stepRef={stepRef}
                ariaLabel={
                  lang === "es"
                    ? "Portafolio interactivo 3D de D-CREATIVO"
                    : "D-CREATIVO interactive 3D portfolio"
                }
              />
            </div>

            {/* Bottom Progress Hairline */}
            <div className="relative flex items-center justify-between border-t border-black/10 px-6 py-3 bg-[#f4f3ef]">
              <span className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase">
                {lang === "es"
                  ? "SCROLL PARA RECORRER · CLIC PARA ABRIR"
                  : "SCROLL TO BROWSE · CLICK TO OPEN"}
              </span>
              <span className="font-mono text-[10px] tracking-[0.16em] text-[#666566] uppercase">
                {activeProject.number} / {String(totalCards).padStart(2, "0")}
              </span>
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
      </div>

      {/* Curtain Reveal Dark Footer */}
      <FooterCurtainReveal>
        <FooterSection />
      </FooterCurtainReveal>

      {/* Project Detail Modal */}
      <PortfolioProjectModal
        project={openProject}
        onClose={() => setOpenProject(null)}
      />
    </div>
  );
}
