"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import TumbleDeckShowcase, { type TumbleCard } from "@/components/ui/tumble-deck-showcase";
import PortfolioProjectModal from "@/components/PortfolioProjectModal";
import ElasticHeading from "@/components/ElasticHeading";
import { useLanguage } from "@/context/LanguageContext";
import { usePreloader } from "@/context/PreloaderContext";
import { getPortfolioProjects, type PortfolioProject } from "@/data/portfolio";

export default function PortfolioDeckSection() {
  const { lang } = useLanguage();
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();
  const sectionRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const headerLeftRef = useRef<HTMLDivElement | null>(null);
  const headerRightRef = useRef<HTMLDivElement | null>(null);
  const deckWrapRef = useRef<HTMLDivElement | null>(null);
  const bottomBarRef = useRef<HTMLDivElement | null>(null);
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
      const vh = window.innerHeight || 1;
      const scrollable = Math.max(el.offsetHeight - vh, 1);
      const traveled = Math.min(Math.max(-rect.top, 0), scrollable);
      const progress = traveled / scrollable;

      const nextScrollPos = progress * totalCards;
      scrollPosRef.current = nextScrollPos;
      setControlledPos(nextScrollPos + manualOffsetRef.current);

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      // Smooth GPU-composited bidirectional entrance & exit choreography
      const clamp = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
      const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
      const easeIn = (t: number) => t * t;

      // enterT: 0 when section top is at viewport bottom -> 1 when top hits 0
      const enterRaw = clamp((vh - rect.top) / (vh * 0.85));
      const enterT = easeOut(enterRaw);
      // exitT: 0 while sticky -> 1 as section bottom rises above viewport height
      const exitRaw = clamp((vh - rect.bottom) / (vh * 0.85));
      const exitT = easeIn(exitRaw);

      const visOp = Math.min(enterT * 1.15, 1) * (1 - exitT * 0.85);

      if (headerLeftRef.current) {
        const yOff = (1 - enterT) * 52 - exitT * 36;
        headerLeftRef.current.style.opacity = visOp.toFixed(3);
        headerLeftRef.current.style.transform = `translate3d(0, ${yOff.toFixed(1)}px, 0)`;
      }
      if (headerRightRef.current) {
        const xOff = (1 - enterT) * 48 + exitT * 28;
        const yOff = -exitT * 24;
        headerRightRef.current.style.opacity = visOp.toFixed(3);
        headerRightRef.current.style.transform = `translate3d(${xOff.toFixed(1)}px, ${yOff.toFixed(1)}px, 0)`;
      }
      if (deckWrapRef.current) {
        const sc = 0.86 + enterT * 0.14 - exitT * 0.08;
        const yOff = (1 - enterT) * 76 - exitT * 48;
        deckWrapRef.current.style.opacity = Math.min(1, enterT * 1.25 * (1 - exitT * 0.7)).toFixed(3);
        deckWrapRef.current.style.transform = `translate3d(0, ${yOff.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
      }
      if (bottomBarRef.current) {
        const yOff = (1 - enterT) * 32 + exitT * 24;
        bottomBarRef.current.style.opacity = Math.min(1, enterT * 1.2 * (1 - exitT * 0.85)).toFixed(3);
        bottomBarRef.current.style.transform = `translate3d(0, ${yOff.toFixed(1)}px, 0)`;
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
        className="relative z-10 w-full bg-white text-[#141314]"
        style={{ height: "340vh" }}
      >
        <div className="sticky top-0 h-[100svh] w-full flex flex-col overflow-hidden bg-white">
          {/* Top Editorial Header Row */}
          <div
            className="relative z-20 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between border-b border-black/10 pt-20 sm:pt-26 pb-3 sm:pb-4"
            style={{
              paddingLeft: "clamp(20px, 3vw, 48px)",
              paddingRight: "clamp(20px, 3vw, 48px)",
            }}
          >
            <div
              ref={headerLeftRef}
              className="will-change-transform"
            >
              <p className="font-mono text-[10px] sm:text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-1">
                {lang === "es" ? "TRABAJO SELECCIONADO" : "SELECTED WORK"}
              </p>
              <ElasticHeading
                text={lang === "es" ? "PORTAFOLIO" : "PORTFOLIO"}
                className="font-sans text-4xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.04em] leading-[0.95] text-[#141314] uppercase cursor-default"
              />
            </div>

            <div
              ref={headerRightRef}
              className="flex items-center justify-between sm:justify-end gap-3 sm:gap-5 will-change-transform"
            >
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
                  className="flex h-9 w-9 items-center justify-center border border-black/15 bg-white text-[#141314] rounded-none hover:rounded-[18px] transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] cursor-pointer"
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
                  className="flex h-9 w-9 items-center justify-center border border-black/15 bg-white text-[#141314] rounded-none hover:rounded-[18px] transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] cursor-pointer"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 3D Tumble Deck Centerpiece (click opens project detail with Polaroid carousel) */}
          <div ref={deckWrapRef} className="relative flex-1 min-h-0 w-full will-change-transform">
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
            ref={bottomBarRef}
            className="relative z-20 flex items-center justify-between border-t border-black/10 py-4 bg-[#f4f3ef] will-change-transform"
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
              className="group inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.16em] text-[#141314] uppercase border border-[#141314] px-4 py-2 rounded-none hover:rounded-[22px] transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#141314] hover:text-[#e6d4be] cursor-pointer"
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
