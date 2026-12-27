"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import GoodLogo from "./GoodLogo";
import InteractiveCtaButton from "./InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";
import { SERVICES } from "@/data/services";
import { getLocalizedService } from "@/data/services-i18n";

interface NavItem {
  label: { es: string; en: string };
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: { es: "Inicio", en: "Home" }, href: "/" },
  { label: { es: "Servicios", en: "Services" }, href: "/servicios" },
  { label: { es: "Portafolio", en: "Portfolio" }, href: "/portafolio" },
  { label: { es: "Nosotros", en: "About" }, href: "/nosotros" },
  { label: { es: "Contacto", en: "Contact" }, href: "/contacto" },
];

// Per-letter geometry of /logoo.png (measured) + irregular motion personality for the accordion
const LOGO_LETTERS = [
  { left: 2.82, width: 5.32, imgLeft: 42.82, ly: -10, lr: -40, suckDelay: 120, expelDelay: 60 },
  { left: 14.88, width: 13.61, imgLeft: 54.88, ly: 12, lr: 35, suckDelay: 0, expelDelay: 0 },
  { left: 33.94, width: 12.75, imgLeft: 73.94, ly: -14, lr: -25, suckDelay: 210, expelDelay: 140 },
  { left: 50.83, width: 12.75, imgLeft: 90.83, ly: 8, lr: 50, suckDelay: 60, expelDelay: 30 },
  { left: 68.22, width: 16.09, imgLeft: 108.22, ly: -9, lr: -45, suckDelay: 260, expelDelay: 200 },
  { left: 85.73, width: 14.85, imgLeft: 125.73, ly: 15, lr: 30, suckDelay: 30, expelDelay: 100 },
  { left: 104.79, width: 2.17, imgLeft: 144.79, ly: -12, lr: -60, suckDelay: 180, expelDelay: 20 },
  { left: 111.29, width: 16.09, imgLeft: 151.29, ly: 10, lr: 40, suckDelay: 90, expelDelay: 170 },
  { left: 130.10, width: 15.90, imgLeft: 170.10, ly: -16, lr: -35, suckDelay: 150, expelDelay: 80 },
];

export default function Header() {
  const { isLoading, replayPreloader, triggerPageTransition } = usePreloader();
  const { lang, setLang } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isOverLightBg, setIsOverLightBg] = useState(false);
  const [isLogoCollapsed, setIsLogoCollapsed] = useState(false);
  const [logoAnim, setLogoAnim] = useState<"gulp" | "spit" | null>(null);
  const prevCollapsedRef = useRef(false);
  const lastScrollYRef = useRef(0);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hoveredNavIdx, setHoveredNavIdx] = useState<number | null>(null);
  const hoverResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headerPushRef = useRef<HTMLDivElement | null>(null);
  const [squareSparkKey, setSquareSparkKey] = useState(0);
  const [indicatorY, setIndicatorY] = useState<number>(0);
  const [indicatorSpin, setIndicatorSpin] = useState<number>(0);
  const prevTargetIdxRef = useRef<number>(0);
  const headerRef = useRef<HTMLElement | null>(null);
  const navListRef = useRef<HTMLUListElement | null>(null);
  const navItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const subNavItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicatorScale, setIndicatorScale] = useState<number>(1);
  const [indicatorX, setIndicatorX] = useState<number>(0);
  const [hoveredSubSlug, setHoveredSubSlug] = useState<string | null>(null);

  const activeNavIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((item) =>
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    )
  );
  const targetNavIdx = hoveredNavIdx !== null ? hoveredNavIdx : activeNavIdx;

  // Prefetch main routes so page switches are instant
  useEffect(() => {
    NAV_ITEMS.forEach((item) => router.prefetch(item.href));
    SERVICES.forEach((s) => router.prefetch(`/servicios/${s.slug}`));
  }, [router]);

  useEffect(() => {
    const listEl = navListRef.current;
    if (!listEl) return;

    // Layout-only offsetTop walker: completely ignores CSS transform/translate-y-4 entrance animations
    // so the square ALWAYS lands at the exact pixel-perfect final resting center!
    const getLayoutCenterY = (target: HTMLElement): number => {
      let y = 0;
      let node: HTMLElement | null = target;
      while (node && node !== listEl) {
        y += node.offsetTop;
        const parent = node.offsetParent as HTMLElement | null;
        if (!parent || !listEl.contains(parent)) break;
        node = parent;
      }
      return y + target.offsetHeight * 0.5;
    };

    // Priority: 1) hovered sub-service, 2) hovered main link, 3) current sub-service route, 4) current main route
    const activeSubSlug =
      hoveredSubSlug ??
      (hoveredNavIdx === null && pathname.startsWith("/servicios/")
        ? pathname.replace("/servicios/", "")
        : null);

    const subIdx = activeSubSlug
      ? SERVICES.findIndex((s) => s.slug === activeSubSlug)
      : -1;
    const subBtn = subIdx >= 0 ? subNavItemRefs.current[subIdx] : null;

    if (subBtn) {
      setIndicatorY(getLayoutCenterY(subBtn));
      setIndicatorX(28);
      setIndicatorScale(0.46);
      setIndicatorSpin((prev) => prev + 180);
      setSquareSparkKey((k) => k + 1);
      return;
    }

    const btn = navItemRefs.current[targetNavIdx];
    if (btn) {
      setIndicatorY(getLayoutCenterY(btn));
      setIndicatorX(0);
      setIndicatorScale(hoveredNavIdx !== null ? 1.15 : 1);
    }
    const delta = targetNavIdx - prevTargetIdxRef.current;
    if (delta !== 0) {
      setIndicatorSpin((prev) => prev + delta * 180);
      prevTargetIdxRef.current = targetNavIdx;
    }
  }, [targetNavIdx, isMenuOpen, pathname, hoveredNavIdx, hoveredSubSlug]);

  const cancelHoverReset = () => {
    if (hoverResetTimerRef.current) {
      clearTimeout(hoverResetTimerRef.current);
      hoverResetTimerRef.current = null;
    }
  };

  const scheduleHoverReset = () => {
    cancelHoverReset();
    hoverResetTimerRef.current = setTimeout(() => {
      setHoveredNavIdx(null);
      setHoveredSubSlug(null);
    }, 180);
  };

  useEffect(() => {
    return () => cancelHoverReset();
  }, []);

  useEffect(() => {
    let rafId: number | null = null;

    const applyHeaderState = () => {
      rafId = null;
      const y = window.scrollY;
      setIsScrolled(y > 20);

      const isLightTop =
        pathname === "/servicios" ||
        pathname === "/portafolio";
      const isServiceDetail = pathname.startsWith("/servicios/") && pathname !== "/servicios";
      const footerBoundary =
        document.querySelector("[data-footer-boundary]") ??
        document.querySelector("footer");
      const footerTop = footerBoundary?.getBoundingClientRect().top ?? Infinity;

      // Exact physical push: footer edge literally collides with the bottom of the navbar and pushes it up 1:1
      if (headerPushRef.current) {
        if (isMenuOpen) {
          headerPushRef.current.style.transform = "translate3d(0, 0, 0)";
        } else {
          const vw = window.innerWidth;
          const topGap = vw >= 768 ? 20 : vw >= 640 ? 16 : 12;
          const barHeight = vw >= 768 ? 66 : 62;
          const restBottom = topGap + barHeight;
          const pushY = Math.max(0, Math.min(restBottom + 24, restBottom - footerTop));
          headerPushRef.current.style.transform =
            pushY > 0 ? `translate3d(0, -${pushY.toFixed(1)}px, 0)` : "translate3d(0, 0, 0)";
        }
      }

      const nearFooter =
        document.documentElement.scrollHeight - (y + window.innerHeight) < 520;

      // Support light sections embedded in dark pages (e.g. Services/Portfolio on Home)
      const lightSections = document.querySelectorAll("[data-light-section]");
      let overLightSection = false;
      let firstLightTop = Infinity;
      for (let i = 0; i < lightSections.length; i++) {
        const rect = lightSections[i].getBoundingClientRect();
        if (i === 0) firstLightTop = rect.top;
        if (rect.top <= 72 && rect.bottom >= 72) {
          overLightSection = true;
          break;
        }
      }

      const dirDown = y >= lastScrollYRef.current;
      lastScrollYRef.current = y;
      if (pathname === "/") {
        // On Home: collapse just before entering the first white section; expand back when returning to dark hero
        const threshold = dirDown ? 150 : 80;
        setIsLogoCollapsed(overLightSection || firstLightTop < threshold);
      } else {
        // On all other pages: smart scroll-based collapse with hysteresis (no flicker)
        setIsLogoCollapsed(dirDown ? y > 120 : y > 60);
      }

      if (isLightTop) {
        setIsOverLightBg(!nearFooter);
      } else if (isServiceDetail) {
        setIsOverLightBg(y > window.innerHeight * 0.92 && !nearFooter);
      } else {
        setIsOverLightBg(overLightSection);
      }
    };

    const handleScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(applyHeaderState);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    applyHeaderState();
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [pathname, isMenuOpen]);

  // Close menu on route change or Escape key
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMenuOpen(false);
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isMenuOpen]);

  const isLightTopPage = pathname === "/servicios";
  const isMenuLight = isOverLightBg || (isLightTopPage && !isScrolled);
  const useLightBar = isMenuLight;
  // Smart wordmark accordion active on ALL pages (expands when menu is open)
  const logoCollapsed = isLogoCollapsed && !isMenuOpen;

  // Only fire gulp/spit when logoCollapsed ACTUALLY transitions (works seamlessly across dark & light bars)
  useEffect(() => {
    if (prevCollapsedRef.current === logoCollapsed) return;
    prevCollapsedRef.current = logoCollapsed;
    setLogoAnim(logoCollapsed ? "gulp" : "spit");
    const t = window.setTimeout(() => setLogoAnim(null), 1250);
    return () => window.clearTimeout(t);
  }, [logoCollapsed]);

  const navigateTo = (href: string, withPreloader = false) => {
    setIsMenuOpen(false);
    if (pathname === href) {
      if (withPreloader) replayPreloader();
      return;
    }
    triggerPageTransition(() => {
      if (withPreloader) replayPreloader();
      router.push(href);
    });
  };

  return (
    <>
      {/* Subtle dim backdrop when menu is open */}
      <div
        aria-hidden="true"
        onClick={() => setIsMenuOpen(false)}
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-[3px] transition-opacity duration-700 ease-out ${
          isMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      <header
        ref={headerRef}
        className={`fixed top-3 sm:top-4 md:top-5 left-0 right-0 z-50 pointer-events-none transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isLoading
            ? "-translate-y-[150%] opacity-0"
            : "translate-y-0 opacity-100"
        }`}
        style={{
          paddingLeft: "clamp(12px, 1.8vw, 24px)",
          paddingRight: "clamp(12px, 1.8vw, 24px)",
        }}
      >
        {/* Physical push wrapper driven directly on scroll (zero re-renders, 60fps) */}
        <div ref={headerPushRef} className="will-change-transform">
        {/* Main Top Bar (dead-center MENU + on desktop via absolute centering) */}
        <div
          className={`relative w-full h-[62px] md:h-[66px] flex items-center justify-between pointer-events-auto transition-all duration-300 ease-out ${
            useLightBar
              ? isScrolled || isMenuOpen
                ? "bg-[#f4f3ef]/85 backdrop-blur-xl border border-black/10 shadow-[0_10px_30px_rgba(0,0,0,0.08)]"
                : "bg-transparent border border-transparent"
              : isScrolled || isMenuOpen
                ? "bg-[#141314]/82 backdrop-blur-xl border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
                : "bg-transparent border border-transparent"
          }`}
          style={{
            paddingLeft: "clamp(16px, 1.8vw, 22px)",
            paddingRight: "clamp(14px, 1.6vw, 18px)",
          }}
        >
          {/* Left: Brand Logo — SINGLE unified DOM element (zero remount, zero double-bounce, works even on fast scroll!) */}
          <div className="flex items-center">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/", true);
              }}
              className="cursor-pointer block"
              aria-label="D-CREATIVO Inicio"
            >
              <span
                className={`relative flex h-9 items-center transition-[filter] duration-300 ${
                  useLightBar ? "brightness-0" : "brightness-100"
                }`}
              >
                {/* The D: always visible; plays gulp/spit only when logoCollapsed actually transitions */}
                <span
                  className={`relative block h-9 w-[40px] shrink-0 overflow-hidden ${
                    logoAnim === "gulp"
                      ? "animate-logo-gulp"
                      : logoAnim === "spit"
                        ? "animate-logo-spit"
                        : ""
                  }`}
                >
                  <img
                    src="/logoo.png"
                    alt="D-CREATIVO"
                    className="absolute left-0 top-0 h-9 w-[186px] max-w-none block"
                  />
                </span>
                {/* -CREATIVO: each letter is expelled out of the D / sucked back in seamlessly across dark & light */}
                <span
                  aria-hidden="true"
                  className="relative block h-9"
                  style={{
                    width: logoCollapsed ? 0 : 146,
                    transition: logoCollapsed
                      ? "width 360ms ease-in 420ms"
                      : "width 420ms cubic-bezier(0.34,1.4,0.5,1)",
                  }}
                >
                  {LOGO_LETTERS.map((L, i) => (
                    <span
                      key={i}
                      className={`logo-letter ${
                        logoAnim === "gulp"
                          ? "is-suck"
                          : logoAnim === "spit"
                            ? "is-expel"
                            : logoCollapsed
                              ? "is-closed"
                              : ""
                      }`}
                      style={
                        {
                          left: `${L.left}px`,
                          width: `${L.width}px`,
                          "--lx": `${-L.left}px`,
                          "--ly": `${L.ly}px`,
                          "--lr": `${L.lr}deg`,
                          "--ld": `${logoAnim === "gulp" ? L.suckDelay : L.expelDelay}ms`,
                        } as React.CSSProperties
                      }
                    >
                      <img
                        src="/logoo.png"
                        alt=""
                        className="absolute top-0 h-9 w-[186px] max-w-none block"
                        style={{ left: `${-L.imgLeft}px` }}
                      />
                    </span>
                  ))}
                </span>
              </span>
            </a>
          </div>

          {/* Center: Desktop / iPad-landscape MENU + / CERRAR × Toggle */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "Cerrar menú" : "Abrir menú"}
            className={`hidden lg:flex absolute left-1/2 -translate-x-1/2 group items-center gap-2.5 font-mono text-sm sm:text-[15px] font-medium tracking-[0.18em] uppercase px-4 py-2 transition-colors duration-300 cursor-pointer ${
              useLightBar
                ? "text-[#141314] hover:text-black"
                : "text-[#eeeeee] hover:text-[#e6d4be]"
            }`}
          >
            <span>{isMenuOpen ? (lang === "es" ? "CERRAR" : "CLOSE") : lang === "es" ? "MENÚ" : "MENU"}</span>
            <span
              className={`inline-block text-lg leading-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isMenuOpen
                  ? useLightBar
                    ? "rotate-45 text-[#141314]"
                    : "rotate-45 text-[#e6d4be]"
                  : "group-hover:rotate-90"
              }`}
            >
              +
            </span>
          </button>

          {/* Right: Language Toggle + Mobile Hamburger Menu OR Desktop CTA Button */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Complementary ES / EN Toggle (Active = Pill, Inactive = 90° Square morphs to Pill on hover) */}
            <div
              role="group"
              aria-label={lang === "es" ? "Selector de idioma" : "Language switcher"}
              className="flex items-center gap-1"
            >
              {(["es", "en"] as const).map((code) => {
                const isActive = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      if (lang !== code) {
                        setLang(code);
                      }
                    }}
                    aria-pressed={isActive}
                    className={`h-[34px] w-[40px] font-mono text-[11px] font-bold tracking-[0.12em] uppercase cursor-pointer transition-[border-radius,background-color,color,border-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isActive
                        ? useLightBar
                          ? "rounded-[17px] bg-[#141314] text-white border border-[#141314]"
                          : "rounded-[17px] bg-white text-[#141314] border border-white"
                        : useLightBar
                          ? "rounded-none bg-white text-[#141314] border border-black/20 hover:rounded-[17px] hover:bg-[#141314] hover:text-white hover:border-[#141314]"
                          : "rounded-none bg-[#1e1d1e] text-white border border-white/25 hover:rounded-[17px] hover:bg-white hover:text-[#141314] hover:border-white"
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                );
              })}
            </div>

            {/* Mobile & iPad-portrait smart-color animated hamburger icon */}
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-expanded={isMenuOpen}
              aria-label={
                isMenuOpen
                  ? lang === "es"
                    ? "Cerrar menú"
                    : "Close menu"
                  : lang === "es"
                    ? "Abrir menú"
                    : "Open menu"
              }
              className="flex lg:hidden flex-col items-end justify-center gap-[5px] h-10 w-10 cursor-pointer"
            >
              <span
                className={`block h-[2px] w-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isMenuOpen
                    ? `translate-y-[7px] rotate-45 ${useLightBar ? "bg-[#141314]" : "bg-[#e6d4be]"}`
                    : useLightBar
                      ? "bg-[#141314]"
                      : "bg-[#eeeeee]"
                }`}
              />
              <span
                className={`block h-[2px] w-4 transition-all duration-200 ${
                  isMenuOpen
                    ? `opacity-0 ${useLightBar ? "bg-[#141314]" : "bg-[#e6d4be]"}`
                    : useLightBar
                      ? "opacity-100 bg-[#141314]"
                      : "opacity-100 bg-[#eeeeee]"
                }`}
              />
              <span
                className={`block h-[2px] w-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isMenuOpen
                    ? `-translate-y-[7px] -rotate-45 ${useLightBar ? "bg-[#141314]" : "bg-[#e6d4be]"}`
                    : useLightBar
                      ? "bg-[#141314]"
                      : "bg-[#eeeeee]"
                }`}
              />
            </button>

            {pathname !== "/contacto" ? (
              <div className="hidden items-center sm:flex">
                <InteractiveCtaButton
                  text={lang === "es" ? "TRABAJEMOS JUNTOS" : "WORK WITH US"}
                  className="[&>span:first-child]:w-[180px] [&>span:first-child]:justify-center"
                  onClick={() => navigateTo("/contacto", true)}
                />
              </div>
            ) : (
              <div className="hidden sm:flex items-center">
                <button
                  onClick={() => navigateTo("/")}
                  className="font-mono text-xs tracking-[0.12em] uppercase text-[#e6d4be] hover:text-white transition-colors px-3 py-1.5 border border-[#e6d4be]/30 bg-[#141314]/80"
                >
                  {lang === "es" ? "VOLVER AL INICIO" : "BACK TO HOME"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Expandable Adaptive Mega Menu Panel (GPU shutter unfold on open & smooth retract on close) */}
        <div
          className={`mt-2 w-full ${
            isMenuOpen
              ? "pointer-events-auto"
              : "pointer-events-none"
          }`}
          style={{
            clipPath: isMenuOpen ? "inset(0% 0% 0% 0%)" : "inset(0% 0% 100% 0%)",
            transform: isMenuOpen ? "translate3d(0, 0, 0)" : "translate3d(0, -18px, 0)",
            visibility: isMenuOpen ? "visible" : "hidden",
            transition: isMenuOpen
              ? "clip-path 560ms cubic-bezier(0.22, 1, 0.36, 1), transform 560ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0ms linear 0ms"
              : "clip-path 520ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1), visibility 0ms linear 520ms",
            willChange: "clip-path, transform",
          }}
          inert={!isMenuOpen}
        >
          <div
            className={`w-full max-h-[86vh] overflow-y-auto border backdrop-blur-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              isMenuLight
                ? "border-black/10 bg-[#f4f3ef]/95 text-[#141314] shadow-[0_28px_70px_rgba(0,0,0,0.12)]"
                : "border-white/10 bg-[#1c1b1c]/95 text-[#eeeeee] shadow-[0_28px_70px_rgba(0,0,0,0.7)]"
            }`}
          >
          <div className="grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-[1.25fr_0.9fr_1.35fr] lg:gap-12 lg:p-12">
            {/* Column 1: Primary Navigation */}
            <nav
              aria-label="Navegación principal"
              className="flex flex-col justify-between gap-3"
              onMouseEnter={cancelHoverReset}
              onMouseLeave={scheduleHoverReset}
            >
              <ul ref={navListRef} className="relative flex flex-col space-y-2 sm:space-y-3 pl-11 sm:pl-14">
                {/* Single sliding square indicator that travels, spins, shrinks, and emits ASCII sparks */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                  style={{
                    transform: `translate3d(${indicatorX}px, ${indicatorY}px, 0) translateY(-50%)`,
                  }}
                >
                  <span
                    className={`block h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                      isMenuLight ? "bg-[#141314]" : "bg-[#e6d4be]"
                    }`}
                    style={{
                      transform: `rotate(${indicatorSpin}deg) scale(${indicatorScale})`,
                    }}
                  />
                  {squareSparkKey > 0 && isMenuOpen && (
                    <span key={`sq-sparks-${squareSparkKey}`} className="pointer-events-none absolute inset-0">
                      {[
                        { char: "✦", x: -12, y: -12 },
                        { char: "·", x: 12, y: -14 },
                        { char: "+", x: -14, y: 8 },
                        { char: "▪", x: 13, y: 10 },
                      ].map((sp, spIdx) => (
                        <span
                          key={spIdx}
                          className={`absolute left-1/2 top-1/2 font-mono text-[9px] leading-none animate-landing-spark ${
                            isMenuLight ? "text-[#141314]" : "text-[#e6d4be]"
                          }`}
                          style={
                            {
                              "--sx": `${sp.x}px`,
                              "--sy": `${sp.y}px`,
                            } as React.CSSProperties
                          }
                        >
                          {sp.char}
                        </span>
                      ))}
                    </span>
                  )}
                </span>

                {NAV_ITEMS.map((item, idx) => {
                  const isActive = pathname === item.href;
                  return (
                    <li
                      key={item.href}
                      style={{
                        transitionDelay: isMenuOpen ? `${70 + idx * 55}ms` : "0ms",
                      }}
                      className={`transition-[opacity,transform] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isMenuOpen
                          ? "duration-450 opacity-100 translate-y-0"
                          : "duration-0 delay-500 opacity-100 translate-y-0"
                      }`}
                    >
                      <button
                        ref={(el) => {
                          navItemRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => navigateTo(item.href, item.href === "/contacto")}
                        onMouseEnter={() => {
                          cancelHoverReset();
                          setHoveredSubSlug(null);
                          setHoveredNavIdx(idx);
                        }}
                        className={`group flex w-full items-center text-left font-sans text-4xl sm:text-5xl lg:text-[68px] xl:text-[74px] font-medium tracking-tight leading-[1.02] uppercase transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                          isActive
                            ? isMenuLight
                              ? "text-[#141314] font-semibold translate-x-2"
                              : "text-[#e6d4be] translate-x-2"
                            : isMenuLight
                              ? "text-[#525152] hover:text-[#141314] hover:translate-x-5 sm:hover:translate-x-6"
                              : "text-[#eeeeee] hover:text-[#e6d4be] hover:translate-x-5 sm:hover:translate-x-6"
                        }`}
                      >
                        <span>{item.label[lang]}</span>
                      </button>

                      {/* Sub-list of all 5 services so users always know where they are */}
                      {item.href === "/servicios" && (
                        <ul className={`mt-2 ml-2 space-y-1 border-l pl-4 ${isMenuLight ? "border-black/15" : "border-white/15"}`}>
                          {SERVICES.map((srv, srvIdx) => {
                            const localized = getLocalizedService(srv, lang);
                            const srvHref = `/servicios/${srv.slug}`;
                            const isCurrentSrv = pathname === srvHref;
                            return (
                              <li key={srv.slug}>
                                <button
                                  ref={(el) => {
                                    subNavItemRefs.current[srvIdx] = el;
                                  }}
                                  type="button"
                                  onClick={() => navigateTo(srvHref)}
                                  onMouseEnter={() => {
                                    cancelHoverReset();
                                    setHoveredSubSlug(srv.slug);
                                    setHoveredNavIdx(null);
                                  }}
                                  className={`flex w-full items-center font-mono text-[11px] sm:text-xs tracking-[0.12em] uppercase transition-colors cursor-pointer text-left py-0.5 ${
                                    isCurrentSrv
                                      ? isMenuLight
                                        ? "text-[#141314] font-bold"
                                        : "text-[#e6d4be] font-bold"
                                      : isMenuLight
                                        ? "text-[#666566] hover:text-[#141314]"
                                        : "text-[#9a999a] hover:text-white"
                                  }`}
                                >
                                  {srv.number} · {localized.title}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Column 2: Contact, Socials & Availability */}
            <div
              style={{ transitionDelay: isMenuOpen ? "260ms" : "0ms" }}
              className={`flex flex-col justify-between gap-7 border-t pt-6 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isMenuLight ? "border-black/10" : "border-white/10"
              } ${
                isMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
              }`}
            >
              <div className="space-y-6">
                <div>
                  <p className={`font-mono text-xs tracking-[0.18em] uppercase mb-2 ${isMenuLight ? "text-[#666566]" : "text-[#8b8a8b]"}`}>
                    {lang === "es" ? "CONTACTO DIRECTO" : "DIRECT CONTACT"}
                  </p>
                  <div className={`flex flex-col space-y-1.5 font-sans text-base sm:text-lg ${isMenuLight ? "text-[#141314]" : "text-[#eeeeee]"}`}>
                    <a
                      href="mailto:contact@dcreativo.mx"
                      className={`transition-colors w-fit ${isMenuLight ? "hover:text-[#665a48]" : "hover:text-[#e6d4be]"}`}
                    >
                      contact@dcreativo.mx
                    </a>
                    <a
                      href="tel:+529581305305"
                      className={`transition-colors w-fit ${isMenuLight ? "hover:text-[#665a48]" : "hover:text-[#e6d4be]"}`}
                    >
                      +52 958 130 5305
                    </a>
                  </div>
                </div>

                <div>
                  <p className={`font-mono text-xs tracking-[0.18em] uppercase mb-3 ${isMenuLight ? "text-[#666566]" : "text-[#8b8a8b]"}`}>
                    {lang === "es" ? "REDES SOCIALES" : "SOCIALS"}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { name: "Instagram", href: "https://www.instagram.com/dcreativo.mx/" },
                      { name: "Facebook", href: "https://www.facebook.com/dcreativo.gerencia" },
                      { name: "TikTok", href: "https://www.tiktok.com/@dcreativo.mx" },
                    ].map((soc) => (
                      <a
                        key={soc.name}
                        href={soc.href}
                        target="_blank"
                        rel="noreferrer"
                        className={`group/msoc relative inline-flex items-center gap-2 overflow-hidden rounded-none border px-3.5 py-2 font-mono text-[11px] font-medium tracking-[0.14em] uppercase transition-colors duration-200 ${
                          isMenuLight
                            ? "border-black/15 text-[#141314] hover:border-[#141314] hover:text-white"
                            : "border-white/18 text-white/85 hover:border-[#e6d4be] hover:text-[#141314]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 origin-bottom scale-y-0 transition-transform duration-300 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/msoc:scale-y-100 ${
                            isMenuLight ? "bg-[#141314]" : "bg-[#e6d4be]"
                          }`}
                        />
                        <span className="relative z-10">{soc.name}</span>
                        <span className="relative z-10 text-[10px] transition-transform duration-200 group-hover/msoc:translate-x-0.5 group-hover/msoc:-translate-y-0.5">
                          ↗
                        </span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`space-y-2.5 pt-4 border-t ${isMenuLight ? "border-black/10" : "border-white/10"}`}>
                <p className={`font-mono text-xs tracking-[0.18em] uppercase ${isMenuLight ? "text-[#666566]" : "text-[#8b8a8b]"}`}>
                  {lang === "es" ? "DISPONIBILIDAD" : "AVAILABILITY"}
                </p>
                <p className={`flex items-center gap-2.5 font-mono text-xs tracking-wider uppercase ${isMenuLight ? "text-[#141314]" : "text-[#eeeeee]"}`}>
                  <span className={`h-2.5 w-2.5 inline-block shrink-0 ${isMenuLight ? "bg-[#141314]" : "bg-[#e6d4be]"}`} />
                  {lang === "es" ? "ACEPTANDO NUEVOS PROYECTOS" : "ACCEPTING NEW PROJECTS"}
                </p>
                <p className={`flex items-center gap-2.5 font-mono text-xs tracking-wider uppercase ${isMenuLight ? "text-[#525152]" : "text-[#c0bfc0]"}`}>
                  <span className={`h-2.5 w-2.5 inline-block shrink-0 ${isMenuLight ? "bg-[#141314]/45" : "bg-[#e6d4be]/60"}`} />
                  {lang === "es" ? "ESTRATEGIA · BRANDING · WEB" : "STRATEGY · BRANDING · WEB"}
                </p>
              </div>
            </div>

            {/* Column 3: Visual Preview Cards */}
            <div
              style={{ transitionDelay: isMenuOpen ? "340ms" : "0ms" }}
              className={`hidden md:grid grid-cols-2 gap-5 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
              }`}
            >
              <button
                type="button"
                onClick={() => navigateTo("/nosotros")}
                className="group text-left cursor-pointer"
              >
                <div className="relative h-64 lg:h-76 w-full overflow-hidden border border-white/10 bg-[#141314]">
                  <Image
                    src="/projects/3.webp"
                    alt="Sobre D-CREATIVO"
                    fill
                    sizes="320px"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                </div>
                <p className={`mt-2.5 font-mono text-xs tracking-[0.16em] uppercase transition-colors ${isMenuLight ? "text-[#525152] group-hover:text-[#141314]" : "text-[#c0bfc0] group-hover:text-[#e6d4be]"}`}>
                  {lang === "es" ? "SOBRE LA AGENCIA" : "ABOUT THE STUDIO"}
                </p>
              </button>

              <button
                type="button"
                onClick={() => navigateTo("/portafolio")}
                className="group text-left cursor-pointer"
              >
                <div className="relative h-64 lg:h-76 w-full overflow-hidden border border-white/10 bg-[#141314]">
                  <Image
                    src="/projects/4.webp"
                    alt="Portafolio D-CREATIVO"
                    fill
                    sizes="320px"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                </div>
                <p className={`mt-2.5 font-mono text-xs tracking-[0.16em] uppercase transition-colors ${isMenuLight ? "text-[#525152] group-hover:text-[#141314]" : "text-[#c0bfc0] group-hover:text-[#e6d4be]"}`}>
                  {lang === "es" ? "PORTAFOLIO DESTACADO" : "FEATURED WORK"}
                </p>
              </button>
            </div>
          </div>
          </div>
        </div>
        </div>
      </header>
    </>
  );
}
