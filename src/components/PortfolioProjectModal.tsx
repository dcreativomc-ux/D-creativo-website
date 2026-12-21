"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Maximize2, X } from "lucide-react";
import { PerspectiveGallery } from "@/components/ui/perspective-gallery";
import PageCurlLightbox from "@/components/PageCurlLightbox";
import type { PortfolioProject } from "@/data/portfolio";
import { useLanguage } from "@/context/LanguageContext";
import { usePreloader } from "@/context/PreloaderContext";

interface PortfolioProjectModalProps {
  project: PortfolioProject | null;
  onClose: () => void;
}

export default function PortfolioProjectModal({
  project,
  onClose,
}: PortfolioProjectModalProps) {
  const { lang } = useLanguage();
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();
  const [cachedProject, setCachedProject] = useState<PortfolioProject | null>(
    project
  );
  const [isVisible, setIsVisible] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const renderedProject = project ?? cachedProject;

  useEffect(() => {
    if (project) {
      let innerRaf = 0;
      const outerRaf = requestAnimationFrame(() => {
        setCachedProject(project);
        setLightboxIdx(null);
        innerRaf = requestAnimationFrame(() => setIsVisible(true));
      });
      return () => {
        cancelAnimationFrame(outerRaf);
        if (innerRaf) cancelAnimationFrame(innerRaf);
      };
    }

    const fadeRaf = requestAnimationFrame(() => setIsVisible(false));
    const timer = setTimeout(() => {
      setCachedProject(null);
      setLightboxIdx(null);
    }, 450);
    return () => {
      cancelAnimationFrame(fadeRaf);
      clearTimeout(timer);
    };
  }, [project]);

  useEffect(() => {
    if (!renderedProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && lightboxIdx === null) onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [renderedProject, lightboxIdx, onClose]);

  if (!renderedProject) return null;

  const galleryItems = renderedProject.slides.map((s) => ({
    title: s.title,
    subtitle: s.caption,
    image: s.image,
    tag: renderedProject.serviceShort,
  }));

  const lightboxImages = renderedProject.slides.map((s) => s.image);

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={renderedProject.client}
        className={`fixed inset-0 z-[80] flex items-start sm:items-center justify-center pt-24 pb-6 px-3 sm:pt-28 sm:pb-8 sm:px-6 md:px-10 overflow-y-auto transition-opacity duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Dim backdrop */}
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 bg-[#141314]/80 backdrop-blur-md"
        />

        {/* Editorial Sheet (generous clearance below navbar, crisp monochrome palette) */}
        <div
          className={`relative z-10 flex max-h-[82svh] w-full max-w-6xl flex-col overflow-y-auto border border-black/15 bg-[#f4f3ef] text-[#141314] shadow-[0_32px_90px_rgba(0,0,0,0.5)] transition-[transform,opacity] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            isVisible ? "translate-y-0 scale-100 opacity-100" : "translate-y-6 scale-[0.98] opacity-0"
          }`}
        >
          {/* Top Bar */}
          <div className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-black/10 bg-[#f4f3ef]/95 px-5 py-3.5 backdrop-blur-md sm:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <span className="shrink-0 border border-black/20 bg-white px-2.5 py-1 font-mono text-[11px] font-bold tracking-[0.16em] text-[#141314]">
                {renderedProject.number}
              </span>
              <span className="truncate font-mono text-[11px] tracking-[0.14em] text-[#525152] uppercase">
                {renderedProject.serviceTitle}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLightboxIdx(0)}
                className="hidden sm:inline-flex h-9 items-center gap-1.5 border border-black/15 bg-white px-3 font-mono text-[10px] tracking-[0.14em] text-[#141314] uppercase transition-colors hover:bg-[#141314] hover:text-white cursor-pointer"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span>{lang === "es" ? "VER EN GRANDE" : "EXPAND PHOTO"}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={lang === "es" ? "Cerrar detalle" : "Close details"}
                className="flex h-9 w-9 shrink-0 items-center justify-center border border-black/15 bg-white text-[#141314] transition-colors hover:bg-[#141314] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Unified Perspective Gallery (same gallery used across service detail pages) */}
          <div className="relative border-b border-black/10 bg-[#efece6] py-6">
            <PerspectiveGallery
              items={galleryItems}
              onSelectItem={(item) => {
                const idx = galleryItems.findIndex((g) => g.image === item.image);
                setLightboxIdx(idx >= 0 ? idx : 0);
              }}
            />
          </div>

          {/* Case Study Details with Real Client SVG Logo */}
          <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-[1.35fr_1fr] lg:gap-12">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="border border-black/20 bg-white px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#141314] uppercase">
                  {renderedProject.serviceTitle}
                </span>
                <span className="border border-black/15 bg-transparent px-2.5 py-1 font-mono text-[10px] tracking-[0.16em] text-[#666566] uppercase">
                  {renderedProject.year}
                </span>
              </div>

              {/* Real Client SVG Logo */}
              <div className="relative mb-3 h-10 w-44 sm:h-12 sm:w-52">
                <Image
                  src={renderedProject.logo}
                  alt={renderedProject.client}
                  fill
                  sizes="220px"
                  className="object-contain object-left brightness-0"
                />
              </div>

              <p className="font-mono text-xs tracking-[0.12em] text-[#666566] uppercase">
                {renderedProject.headline}
              </p>
              <p className="mt-4 font-sans text-sm sm:text-base leading-relaxed text-[#454445]">
                {renderedProject.description}
              </p>
            </div>

            <div className="flex flex-col justify-between gap-6 border-t border-black/10 pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-[#666566] uppercase mb-3">
                  {lang === "es" ? "LO QUE HICIMOS" : "WHAT WE DELIVERED"}
                </p>
                <ul className="space-y-2">
                  {renderedProject.deliverables.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 font-sans text-sm text-[#141314]"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#141314]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    triggerPageTransition(() => {
                      router.push(`/servicios/${renderedProject.serviceSlug}`);
                    });
                  }}
                  className="group inline-flex items-center gap-2 border border-[#141314] bg-[#141314] px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.14em] text-white uppercase transition-colors hover:bg-[#2a292a] cursor-pointer"
                >
                  <span>{lang === "es" ? "VER SERVICIO" : "EXPLORE SERVICE"}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    triggerPageTransition(() => {
                      router.push("/contacto");
                    });
                  }}
                  className="inline-flex items-center gap-2 border border-black/20 bg-white px-4 py-2.5 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#141314] uppercase transition-colors hover:border-[#141314] cursor-pointer"
                >
                  {lang === "es" ? "COTIZAR SIMILAR" : "START SIMILAR"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Screen Book Page Curl Lightbox */}
      {lightboxIdx !== null && (
        <PageCurlLightbox
          images={lightboxImages}
          currentIndex={lightboxIdx}
          title={renderedProject.client}
          lang={lang}
          onChangeIndex={setLightboxIdx}
          onClose={() => setLightboxIdx(null)}
        />
      )}
    </>
  );
}
