"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { ServiceItem } from "@/data/services";
import type { Lang } from "@/context/LanguageContext";

interface ServicesOrbitalShowcaseProps {
  services: ServiceItem[];
  lang: Lang;
  activeIndex: number;
  onActiveChange: (index: number) => void;
  onSelectService: (slug: string) => void;
  compact?: boolean;
  /** Syncs tab, arrow, counter, and drag badge contrast dynamically with --flow-* variables */
  adaptive?: boolean;
}

const SHORT_TAB_LABELS: Record<string, { es: string; en: string }> = {
  "produccion-audiovisual": { es: "Audiovisual", en: "Audiovisual" },
  "marketing-y-comunicacion": { es: "Marketing", en: "Marketing" },
  "desarrollo-web": { es: "Desarrollo Web", en: "Web Dev" },
  "soluciones-impresas": { es: "Impresos", en: "Print" },
  "consultoria-legal-de-marca": { es: "Legal de Marca", en: "Brand Law" },
};

const SHORT_CARD_COPY: Record<string, { es: string; en: string }> = {
  "produccion-audiovisual": {
    es: "Fotografía comercial y video cinematográfico pensados para elevar tu marca.",
    en: "Commercial photography and cinematic video crafted to elevate your brand.",
  },
  "marketing-y-comunicacion": {
    es: "Estrategia, dirección creativa y campañas enfocadas en crecimiento real.",
    en: "Strategy, creative direction, and campaigns built for measurable growth.",
  },
  "desarrollo-web": {
    es: "Sitios web rápidos, escalables y diseñados para convertir visitantes.",
    en: "Fast, scalable websites designed to turn visitors into customers.",
  },
  "soluciones-impresas": {
    es: "Editorial, packaging y acabados especiales con precisión tipográfica.",
    en: "Editorial design, packaging, and specialty finishes with crisp craft.",
  },
  "consultoria-legal-de-marca": {
    es: "Registro, protección y contratos para resguardar el valor de tu marca.",
    en: "Trademark filing, protection, and contracts to safeguard your brand.",
  },
};

function wrapDelta(index: number, position: number, count: number): number {
  let d = (((index - position) % count) + count) % count;
  if (d > count / 2) d -= count;
  return d;
}

function nearestTargetForIndex(
  currentTarget: number,
  desiredIndex: number,
  count: number
): number {
  const currentWrapped = ((Math.round(currentTarget) % count) + count) % count;
  let diff = desiredIndex - currentWrapped;
  if (diff > count / 2) diff -= count;
  if (diff < -count / 2) diff += count;
  return Math.round(currentTarget) + diff;
}

export default function ServicesOrbitalShowcase({
  services,
  lang,
  activeIndex,
  onActiveChange,
  onSelectService,
  compact = false,
  adaptive = false,
}: ServicesOrbitalShowcaseProps) {
  const count = services.length;

  const sectionRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const orbitRingRef = useRef<SVGSVGElement | null>(null);
  const dragBadgeRef = useRef<HTMLDivElement | null>(null);
  const tabScrollRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Continuous physics state (gentle glide on desktop, light magnet on mobile)
  const posRef = useRef<number>(activeIndex);
  const targetRef = useRef<number>(activeIndex);
  const velocityRef = useRef<number>(0);
  const isDraggingRef = useRef<boolean>(false);
  const dragPointerTypeRef = useRef<string>("mouse");
  const dragMovedRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartYRef = useRef<number>(0);
  const dragLockRef = useRef<"none" | "horizontal" | "vertical">("none");
  const dragStartPosRef = useRef<number>(0);
  const lastDragXRef = useRef<number>(0);
  const lastDragTimeRef = useRef<number>(0);
  const activeIndexRef = useRef<number>(activeIndex);

  // Floating [■] [ARRASTRA] [■] pointer tracker (keeps native hand cursor visible right above it)
  const cursorTargetRef = useRef({ x: 0, y: 0, visible: false, overButton: false });
  const cursorCurrentRef = useRef({ x: 0, y: 0 });

  // Scroll-linked state (bidirectional: down AND up)
  const scrollTargetRef = useRef<number>(0);
  const scrollCurrentRef = useRef<number>(0);
  const scrollVelTargetRef = useRef<number>(0);
  const scrollVelCurrentRef = useRef<number>(0);
  const lastScrollYRef = useRef<number>(0);

  const viewportWidthRef = useRef<number>(1280);
  const introProgressRef = useRef<number>(0);
  const inViewRef = useRef<boolean>(false);
  const [isDraggingUI, setIsDraggingUI] = useState(false);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        // Bidirectional: replay the entrance every time the section comes back into view (scroll up OR down)
        if (entry.isIntersecting && entry.intersectionRatio >= 0.16 && !inViewRef.current) {
          inViewRef.current = true;
          setInView(true);
        } else if (!entry.isIntersecting && inViewRef.current) {
          inViewRef.current = false;
          setInView(false);
        }
      },
      { threshold: [0, 0.16] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-center active tab in mobile horizontal scroll strip
  useEffect(() => {
    const btn = tabButtonRefs.current[activeIndex];
    const container = tabScrollRef.current;
    if (!btn || !container) return;
    if (container.scrollWidth > container.clientWidth) {
      const targetScroll =
        btn.offsetLeft - container.clientWidth / 2 + btn.offsetWidth / 2;
      container.scrollTo({ left: targetScroll, behavior: "smooth" });
    }
  }, [activeIndex, lang]);

  const goToIndex = useCallback(
    (idx: number) => {
      targetRef.current = nearestTargetForIndex(targetRef.current, idx, count);
    },
    [count]
  );

  const stepBy = useCallback((delta: number) => {
    targetRef.current = Math.round(targetRef.current) + delta;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") stepBy(-1);
      if (e.key === "ArrowRight") stepBy(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepBy]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let wheelTimer: ReturnType<typeof setTimeout> | null = null;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.15) return;
      e.preventDefault();
      const stepPx = viewportWidthRef.current < 768 ? 280 : 480;
      targetRef.current += e.deltaX / stepPx;

      if (wheelTimer) clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => {
        targetRef.current = Math.round(targetRef.current);
      }, 150);
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
      if (wheelTimer) clearTimeout(wheelTimer);
    };
  }, []);

  // 60fps RAF loop: orbital arc positioning + gentle centering + scroll motion + pointer tracker
  useEffect(() => {
    let rafId = 0;

    const updateViewport = () => {
      viewportWidthRef.current = window.innerWidth;
    };
    updateViewport();

    const updateScrollMetrics = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const centerY = rect.top + rect.height * 0.5;
      const norm = Math.max(-1.2, Math.min(1.2, (vh * 0.52 - centerY) / (vh * 0.85)));
      scrollTargetRef.current = norm;

      const curScrollY = window.scrollY;
      const deltaY = curScrollY - lastScrollYRef.current;
      lastScrollYRef.current = curScrollY;
      scrollVelTargetRef.current = Math.max(-20, Math.min(20, deltaY * 0.32));
    };

    lastScrollYRef.current = window.scrollY;
    updateScrollMetrics();

    window.addEventListener("resize", updateViewport, { passive: true });
    window.addEventListener("scroll", updateScrollMetrics, { passive: true });

    const tick = () => {
      const vw = viewportWidthRef.current;
      const isMobile = vw < 768;
      const isTablet = vw >= 768 && vw < 1024;

      if (!isDraggingRef.current) {
        const diff = targetRef.current - posRef.current;
        const stiffness = isMobile ? 0.092 : 0.064;
        const damping = isMobile ? 0.72 : 0.78;
        velocityRef.current = velocityRef.current * damping + diff * stiffness;
        posRef.current += velocityRef.current;

        if (Math.abs(diff) < 0.0008 && Math.abs(velocityRef.current) < 0.0008) {
          posRef.current = targetRef.current;
          velocityRef.current = 0;
        }
      }

      const nearestIdx = ((Math.round(posRef.current) % count) + count) % count;
      if (nearestIdx !== activeIndexRef.current) {
        activeIndexRef.current = nearestIdx;
        onActiveChange(nearestIdx);
      }

      scrollCurrentRef.current +=
        (scrollTargetRef.current - scrollCurrentRef.current) * 0.1;
      scrollVelCurrentRef.current +=
        (scrollVelTargetRef.current - scrollVelCurrentRef.current) * 0.12;
      scrollVelTargetRef.current *= 0.85;

      const scrollP = scrollCurrentRef.current;
      const scrollAbs = Math.min(1, Math.abs(scrollP));
      const scrollVel = scrollVelCurrentRef.current;

      const cardW = isMobile
        ? Math.min(vw * 0.74, 300)
        : isTablet
          ? 355
          : Math.min(Math.max(vw * 0.275, 360), 415);

      const stepX = isMobile
        ? cardW * 1.12
        : isTablet
          ? cardW * 1.24
          : cardW * 1.28;

      const baseArcDrop = isMobile ? 38 : isTablet ? 52 : 60;
      const baseRotStep = isMobile ? 7.5 : isTablet ? 9 : 10.5;

      const scrollFanDrop = scrollAbs * (isMobile ? 16 : 22);
      const scrollFanRot = scrollAbs * (isMobile ? 2.4 : 3.2);
      const scrollLiftY = scrollP * (isMobile ? -12 : -18);
      const scrollTiltImpulse = scrollVel * 0.075;

      // Smooth entrance convergence: cards glide in from both sides and lock into their arc
      const targetIntro = inViewRef.current ? 1 : 0;
      introProgressRef.current += (targetIntro - introProgressRef.current) * 0.085;
      if (Math.abs(targetIntro - introProgressRef.current) < 0.001) {
        introProgressRef.current = targetIntro;
      }
      const introRem = 1 - introProgressRef.current;
      const introEase = introRem * introRem;

      const pos = posRef.current;
      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;

        const delta = wrapDelta(i, pos, count);
        const absD = Math.abs(delta);

        // Converge from sides (left cards from further left, right cards from further right, center rises up)
        const sideSpread = delta === 0 ? 0 : Math.sign(delta) * introEase * (isMobile ? 160 : 280);
        const riseOffset = introEase * (delta === 0 ? 75 : 42 + absD * 18);
        const extraRot = delta === 0 ? 0 : Math.sign(delta) * introEase * 8.5;

        const x = delta * stepX + sideSpread;
        const arcDrop =
          Math.pow(absD, 1.55) * (baseArcDrop + scrollFanDrop) +
          (absD > 0.02 ? scrollLiftY * (1 + absD * 0.15) : scrollLiftY * 0.45) +
          riseOffset;
        const rot =
          delta * (baseRotStep + scrollFanRot) +
          (delta === 0
            ? scrollTiltImpulse * 0.18
            : Math.sign(delta) * scrollTiltImpulse * 0.32) +
          extraRot;
        const scale =
          1 -
          Math.min(absD, 2.2) * (isMobile ? 0.065 : 0.045) -
          scrollAbs * 0.015 -
          introEase * 0.04;

        let opacity = Math.min(1, introProgressRef.current * 1.4);
        if (absD > 1.75) {
          opacity *= Math.max(0, 1 - (absD - 1.75) / 0.55);
        }

        const zIndex = Math.round(20 - absD * 6);

        el.style.transform = `translate3d(${x.toFixed(2)}px, ${arcDrop.toFixed(
          2
        )}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
        el.style.pointerEvents = absD < 1.5 ? "auto" : "none";
      }

      if (orbitRingRef.current) {
        const ringRot = -pos * 14 + scrollP * 10;
        const ringY = scrollP * -16;
        orbitRingRef.current.style.transform = `translate3d(-50%, ${ringY.toFixed(
          1
        )}px, 0) rotate(${ringRot.toFixed(2)}deg)`;
      }

      // Smooth [■] [ARRASTRA] [■] tracker following the native hand cursor
      if (dragBadgeRef.current) {
        const ct = cursorTargetRef.current;
        const cc = cursorCurrentRef.current;
        cc.x += (ct.x - cc.x) * 0.24;
        cc.y += (ct.y - cc.y) * 0.24;
        const show = ct.visible && !ct.overButton && vw >= 1024;
        const s = isDraggingRef.current ? 0.94 : 1;
        // Offset cleanly below the pointer tip so the native grab hand is ALWAYS clearly visible
        dragBadgeRef.current.style.transform = `translate3d(${cc.x.toFixed(
          1
        )}px, ${(cc.y + 34).toFixed(1)}px, 0) translate(-50%, -50%) scale(${
          show ? s : 0.85
        })`;
        dragBadgeRef.current.style.opacity = show ? "1" : "0";
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("scroll", updateScrollMetrics);
    };
  }, [count, onActiveChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest("[data-card-cta='true']") || target?.closest("button, a")) {
      return;
    }

    isDraggingRef.current = true;
    dragPointerTypeRef.current = e.pointerType;
    dragMovedRef.current = false;
    dragLockRef.current = e.pointerType === "touch" ? "none" : "horizontal";
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragStartPosRef.current = posRef.current;
    lastDragXRef.current = e.clientX;
    lastDragTimeRef.current = performance.now();
    velocityRef.current = 0;

    if (e.pointerType !== "touch") {
      setIsDraggingUI(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (stage && e.pointerType !== "touch") {
      const rect = stage.getBoundingClientRect();
      cursorTargetRef.current.x = e.clientX - rect.left;
      cursorTargetRef.current.y = e.clientY - rect.top;
      const el = e.target as HTMLElement | null;
      cursorTargetRef.current.overButton = Boolean(el?.closest("[data-card-cta='true']"));
    }

    if (!isDraggingRef.current) return;

    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;

    if (dragLockRef.current === "none") {
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
        if (Math.abs(dx) > Math.abs(dy) * 1.05) {
          dragLockRef.current = "horizontal";
          setIsDraggingUI(true);
        } else {
          dragLockRef.current = "vertical";
          isDraggingRef.current = false;
          return;
        }
      } else {
        return;
      }
    }

    if (dragLockRef.current !== "horizontal") return;

    if (Math.abs(dx) > 6) {
      // Only capture the pointer once a genuine drag begins so simple clicks fire straight on cards!
      if (
        !dragMovedRef.current &&
        e.pointerType !== "touch" &&
        !e.currentTarget.hasPointerCapture(e.pointerId)
      ) {
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      dragMovedRef.current = true;
    }

    const vw = viewportWidthRef.current;
    const dragStepPx = vw < 768 ? Math.min(vw * 0.78, 320) : 540;
    const nextPos = dragStartPosRef.current - dx / dragStepPx;

    const now = performance.now();
    const dt = Math.max(8, now - lastDragTimeRef.current);
    const instVel = -((e.clientX - lastDragXRef.current) / dragStepPx) * (16 / dt);
    velocityRef.current = velocityRef.current * 0.68 + instVel * 0.32;
    lastDragXRef.current = e.clientX;
    lastDragTimeRef.current = now;

    posRef.current = nextPos;
    targetRef.current = nextPos;
  };

  const finishDrag = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDraggingUI(false);

    if (e && e.pointerType !== "touch" && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const isTouch = dragPointerTypeRef.current === "touch" || viewportWidthRef.current < 768;
    const clampedVel = Math.max(-0.16, Math.min(0.16, velocityRef.current));
    const projected = posRef.current + clampedVel * (isTouch ? 2.4 : 1.9);
    targetRef.current = Math.round(projected);
  };

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    cursorCurrentRef.current = { x, y };
    cursorTargetRef.current = { x, y, visible: true, overButton: false };
  };

  const handleMouseLeave = () => {
    cursorTargetRef.current.visible = false;
  };

  return (
    <div ref={sectionRef} className="relative w-full select-none bg-transparent">
      {/* Tab Selector: sharp 90° (0px) inactive -> exact pill radius (20px) on active/hover + Mario bump entrance */}
      <div
        className={`mx-auto max-w-5xl px-4 sm:px-6 ${
          compact ? "mb-6 sm:mb-8" : "mb-8 sm:mb-12"
        }`}
      >
        <div className="flex items-center justify-center">
          <div
            ref={tabScrollRef}
            role="tablist"
            aria-label={lang === "es" ? "Servicios" : "Services"}
            className="inline-flex items-center gap-1.5 max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-4 px-1"
          >
            {services.map((srv, idx) => {
              const isActive = idx === activeIndex;
              const shortLabel =
                SHORT_TAB_LABELS[srv.slug]?.[lang] ?? srv.title;
              return (
                <button
                  key={srv.slug}
                  ref={(el) => {
                    tabButtonRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => goToIndex(idx)}
                  style={{
                    animationDelay: inView ? `${idx * 95}ms` : undefined,
                    ...(adaptive
                      ? isActive
                        ? {
                            backgroundColor: "var(--flow-btn-bg, #ffffff)",
                            color: "var(--flow-btn-fg, #141314)",
                          }
                        : {
                            backgroundColor: "var(--flow-tile-bg, #242324)",
                            color: "var(--flow-tile-fg, #f0f0f0)",
                          }
                      : {}),
                  }}
                  className={`shrink-0 h-10 px-5 font-sans text-xs sm:text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap cursor-pointer transition-[border-radius,background-color,color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    inView ? "animate-mario-block-pop" : "opacity-0"
                  } ${
                    adaptive
                      ? isActive
                        ? "rounded-[20px]"
                        : "rounded-none hover:rounded-[20px]"
                      : isActive
                        ? "bg-[#141314] text-white rounded-[20px]"
                        : "bg-[#e7e5e0] text-[#141314] rounded-none hover:rounded-[20px] hover:bg-[#141314] hover:text-white"
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Orbital Arc Stage — transparent background, zero container shadows, native grab hand ALWAYS visible */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`relative w-full overflow-hidden h-[530px] sm:h-[585px] lg:h-[635px] pt-4 sm:pt-6 pb-14 sm:pb-16 touch-pan-y bg-transparent ${
          isDraggingUI ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {/* Subtle Architectural Dashed Orbital Track */}
        <svg
          ref={orbitRingRef}
          aria-hidden="true"
          viewBox="0 0 1600 1600"
          className="pointer-events-none absolute left-1/2 top-[155px] sm:top-[185px] lg:top-[205px] w-[1120px] h-[1120px] sm:w-[1520px] sm:h-[1520px] lg:w-[1780px] lg:h-[1780px] max-w-none will-change-transform"
          style={{ transform: "translate3d(-50%, 0, 0)" }}
        >
          <circle
            cx="800"
            cy="800"
            r="760"
            fill="none"
            stroke={adaptive ? "var(--flow-border, rgba(255,255,255,0.16))" : "rgba(20, 19, 20, 0.11)"}
            strokeWidth="1.2"
            strokeDasharray="5 10"
          />
        </svg>

        {/* Centered Sharp 90° Orbital Cards — ZERO rounded corners, ZERO shadows, ZERO image hover */}
        <div className="relative mx-auto h-full w-full flex items-start justify-center">
          {services.map((srv, idx) => {
            const isActive = idx === activeIndex;
            const shortCopy = SHORT_CARD_COPY[srv.slug]?.[lang] ?? srv.summary;

            return (
              <div
                key={srv.slug}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onClick={() => {
                  if (dragMovedRef.current) return;
                  if (!isActive) {
                    goToIndex(idx);
                  } else {
                    onSelectService(srv.slug);
                  }
                }}
                className="group absolute top-2 sm:top-3 lg:top-4 w-[74vw] max-w-[300px] sm:w-[355px] sm:max-w-none lg:w-[clamp(360px,27.5vw,415px)] h-[440px] sm:h-[475px] lg:h-[510px] rounded-none bg-[#141314] text-white overflow-hidden will-change-transform"
              >
                {/* Full-bleed cinematic photo */}
                <Image
                  src={srv.image}
                  alt={srv.title}
                  fill
                  draggable={false}
                  sizes="(max-width: 768px) 78vw, 420px"
                  className={`object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive ? "scale-105" : "scale-100"
                  }`}
                  loading={idx <= 2 ? "eager" : undefined}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141314] via-[#141314]/55 to-[#141314]/10" />

                {/* Top: monumental index with gradient shimmer sweep */}
                <div className="absolute inset-x-0 top-0 flex items-start justify-start px-6 sm:px-7 pt-5 sm:pt-6">
                  <span
                    className={`service-number-shimmer font-sans text-[64px] sm:text-[76px] font-bold leading-[0.8] tracking-[-0.06em] ${
                      inView ? "is-revealed" : ""
                    }`}
                  >
                    {srv.number}
                  </span>
                </div>

                {/* Bottom: title, copy, tags + action */}
                <div className="absolute inset-x-0 bottom-0 px-6 sm:px-7 pb-6 sm:pb-7">
                  <h2 className="font-sans text-[26px] sm:text-[30px] lg:text-[32px] font-bold tracking-[-0.04em] leading-[0.98] uppercase">
                    {srv.title}
                  </h2>
                  <p className="mt-3 font-sans text-xs sm:text-[13.5px] leading-[1.5] max-w-[34ch] text-white/75">
                    {shortCopy}
                  </p>
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {srv.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="bg-white/12 px-2.5 py-1 font-mono text-[9px] tracking-[0.14em] uppercase text-white/80 rounded-none"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      data-card-cta="true"
                      aria-label={lang === "es" ? "Descubrir" : "Discover"}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!isActive) {
                          goToIndex(idx);
                        } else {
                          onSelectService(srv.slug);
                        }
                      }}
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-none hover:rounded-[22px] bg-[#e6d4be] text-[#141314] hover:bg-white transition-[border-radius,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                    >
                      <ArrowUpRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom [■] [ARRASTRA] [■] Pointer Tracker — follows hand cursor smoothly (desktop only) */}
        <div
          ref={dragBadgeRef}
          aria-hidden="true"
          className="hidden lg:flex pointer-events-none absolute top-0 left-0 z-40 items-center gap-1.5 opacity-0 transition-opacity duration-150 will-change-transform"
        >
          <span
            style={adaptive ? { backgroundColor: "var(--flow-btn-bg, #ffffff)" } : undefined}
            className={`block h-2.5 w-2.5 rounded-none transition-transform duration-200 ${
              adaptive ? "" : "bg-[#141314]"
            } ${isDraggingUI ? "-translate-x-1" : "translate-x-0"}`}
          />
          <span
            style={
              adaptive
                ? {
                    backgroundColor: "var(--flow-btn-bg, #ffffff)",
                    color: "var(--flow-btn-fg, #141314)",
                  }
                : undefined
            }
            className={`inline-flex items-center justify-center px-3 py-1.5 font-mono text-[10px] font-medium tracking-[0.2em] uppercase rounded-none ${
              adaptive ? "" : "bg-[#141314] text-white"
            }`}
          >
            {lang === "es" ? "ARRASTRA" : "DRAG"}
          </span>
          <span
            style={adaptive ? { backgroundColor: "var(--flow-btn-bg, #ffffff)" } : undefined}
            className={`block h-2.5 w-2.5 rounded-none transition-transform duration-200 ${
              adaptive ? "" : "bg-[#141314]"
            } ${isDraggingUI ? "translate-x-1" : "translate-x-0"}`}
          />
        </div>
      </div>

      {/* Navigation Arrows & Counter — sharp 90° resting, arrows morph smoothly to 22px pill on hover, ZERO shadows */}
      <div className="relative z-20 mt-4 sm:mt-6 flex items-center justify-center gap-4 sm:gap-5 px-6 pb-4">
        <button
          type="button"
          onClick={() => stepBy(-1)}
          aria-label={lang === "es" ? "Servicio anterior" : "Previous service"}
          style={
            adaptive
              ? {
                  backgroundColor: "var(--flow-tile-bg, #242324)",
                  color: "var(--flow-tile-fg, #f0f0f0)",
                }
              : undefined
          }
          className={`grid h-11 w-11 place-items-center rounded-none hover:rounded-[22px] transition-[border-radius,background-color,color,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
            adaptive
              ? "hover:opacity-80"
              : "bg-[#e7e5e0] text-[#141314] hover:bg-[#141314] hover:text-white"
          }`}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          style={
            adaptive
              ? {
                  backgroundColor: "var(--flow-btn-bg, #ffffff)",
                  color: "var(--flow-btn-fg, #141314)",
                  borderColor: "var(--flow-border, rgba(255,255,255,0.16))",
                }
              : undefined
          }
          className={`flex items-center gap-2.5 h-11 px-5 rounded-none border font-mono text-[11px] tracking-[0.16em] uppercase ${
            adaptive ? "" : "bg-white border-black/15 text-[#141314]"
          }`}
        >
          <span className="font-bold">{services[activeIndex]?.number}</span>
          <span className="opacity-35">/</span>
          <span className="opacity-60">0{count}</span>
          <span className="hidden sm:inline opacity-30 mx-0.5">·</span>
          <span className="hidden sm:inline opacity-75">
            {lang === "es" ? "ARRASTRA" : "DRAG"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => stepBy(1)}
          aria-label={lang === "es" ? "Siguiente servicio" : "Next service"}
          style={
            adaptive
              ? {
                  backgroundColor: "var(--flow-tile-bg, #242324)",
                  color: "var(--flow-tile-fg, #f0f0f0)",
                }
              : undefined
          }
          className={`grid h-11 w-11 place-items-center rounded-none hover:rounded-[22px] transition-[border-radius,background-color,color,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
            adaptive
              ? "hover:opacity-80"
              : "bg-[#e7e5e0] text-[#141314] hover:bg-[#141314] hover:text-white"
          }`}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
