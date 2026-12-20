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

const FLAG_GLYPHS = ["❖", "✦", "✱", "✧", "⚹", "◇", "•", "+"];

/** Tasteful, ultra-dense Thinker/Hands ASCII flag texture behind ES (Mexico) or EN (USA) */
function AsciiFlagBackdrop({ lang }: { lang: "es" | "en" }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = 36;
    const h = 28;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const cell = 3.8;
    const cols = Math.ceil(w / cell);
    const rows = Math.ceil(h / cell);
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) * 0.002;
      ctx.clearRect(0, 0, w, h);
      ctx.font = "900 5.5px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cell + cell * 0.5;
          const y = r * cell + cell * 0.5;
          const nx = x / w;
          const ny = y / h;

          let color = "#ffffff";
          if (lang === "es") {
            // Crisp Mexico vertical tricolor
            color = nx < 0.34 ? "#008c45" : nx > 0.66 ? "#d62828" : "#ffffff";
          } else {
            // Crisp USA canton + stripes
            if (nx < 0.45 && ny < 0.54) {
              color = "#1d4ed8";
            } else {
              color = r % 2 === 0 ? "#dc2626" : "#ffffff";
            }
          }

          const gIdx =
            (r * 5 + c * 9 + (Math.sin(t + r * 0.8 + c * 0.5) > 0.92 ? 1 : 0)) %
            FLAG_GLYPHS.length;
          ctx.fillStyle = color;
          ctx.globalAlpha = 1;
          ctx.fillText(FLAG_GLYPHS[gIdx], x, y);
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [lang]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full block"
    />
  );
}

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

export default function Header() {
  const { isLoading, replayPreloader, triggerPageTransition } = usePreloader();
  const { lang, setLang } = useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isOverLightBg, setIsOverLightBg] = useState(false);
  const [isAtFooter, setIsAtFooter] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hoveredNavIdx, setHoveredNavIdx] = useState<number | null>(null);
  const [langSparkKey, setLangSparkKey] = useState(0);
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

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 20);

      const isLightTop = pathname === "/contacto" || pathname === "/servicios";
      const isServiceDetail = pathname.startsWith("/servicios/") && pathname !== "/servicios";
      const footerEl = document.querySelector("footer");
      const footerTop = footerEl?.getBoundingClientRect().top ?? Infinity;
      const touchingFooter = footerTop <= 110;
      setIsAtFooter(touchingFooter);
      const nearFooter =
        document.documentElement.scrollHeight - (y + window.innerHeight) < 520;

      if (isLightTop) {
        setIsOverLightBg(!nearFooter);
      } else if (isServiceDetail) {
        setIsOverLightBg(y > window.innerHeight * 0.92 && !nearFooter);
      } else {
        setIsOverLightBg(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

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

  const isLightTopPage = pathname === "/contacto" || pathname === "/servicios";
  const isMenuLight = isOverLightBg || (isLightTopPage && !isScrolled);
  const useLightBar = isMenuLight;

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
          isLoading || (isAtFooter && !isMenuOpen)
            ? "-translate-y-[150%] opacity-0"
            : "translate-y-0 opacity-100"
        }`}
        style={{
          paddingLeft: "clamp(12px, 1.8vw, 24px)",
          paddingRight: "clamp(12px, 1.8vw, 24px)",
        }}
      >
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
          {/* Left: Brand Logo */}
          <div className="flex items-center">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo("/", true);
              }}
              className="cursor-pointer block"
            >
              {useLightBar ? (
                <span className="relative block h-9 w-[190px] overflow-hidden">
                  <Image
                    src="/logo2.png"
                    alt="D-CREATIVO"
                    width={2048}
                    height={576}
                    className="absolute -left-[44px] -top-[21px] h-[77px] w-[273px] max-w-none mix-blend-multiply"
                  />
                </span>
              ) : (
                <GoodLogo className="h-8 md:h-9 w-auto text-[#eeeeee]" />
              )}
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
            {/* Sleek sliding sharp 90° ES / EN toggle with Thinker ASCII sparks on switch */}
            <div
              role="group"
              aria-label={lang === "es" ? "Selector de idioma" : "Language switcher"}
              className={`relative grid grid-cols-2 w-[76px] h-[34px] items-center font-mono text-[11px] font-bold tracking-[0.12em] uppercase transition-colors duration-300 ${
                useLightBar ? "bg-black/6 text-[#141314]" : "bg-white/8 text-[#eeeeee]"
              }`}
            >
              {/* Sliding active block with vibrant Thinker ASCII flag backdrop */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] overflow-hidden bg-[#141314] transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: lang === "es" ? "translate3d(0, 0, 0)" : "translate3d(100%, 0, 0)",
                }}
              >
                <AsciiFlagBackdrop lang={lang} />
                <span className="absolute inset-0 bg-black/15" />
              </span>
              {/* Coqueto ASCII spark burst on language switch */}
              {langSparkKey > 0 && (
                <span
                  key={langSparkKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20"
                >
                  {[
                    { char: "✦", x: -16, y: -14 },
                    { char: "·", x: 18, y: -16 },
                    { char: "+", x: -20, y: 8 },
                    { char: "❖", x: 20, y: 10 },
                    { char: "✧", x: 0, y: -20 },
                  ].map((sp, spIdx) => (
                    <span
                      key={spIdx}
                      className={`absolute left-1/2 top-1/2 font-mono text-[9px] leading-none animate-landing-spark ${
                        useLightBar ? "text-[#141314]" : "text-[#e6d4be]"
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
              {(["es", "en"] as const).map((code) => {
                const isActive = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      if (lang !== code) {
                        setLang(code);
                        setLangSparkKey((k) => k + 1);
                      }
                    }}
                    aria-pressed={isActive}
                    className={`relative z-10 h-full leading-none transition-colors duration-300 cursor-pointer ${
                      isActive
                        ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                        : "opacity-65 hover:opacity-100"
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
                    ? "translate-y-[7px] rotate-45 bg-[#e6d4be]"
                    : useLightBar
                      ? "bg-[#141314]"
                      : "bg-[#eeeeee]"
                }`}
              />
              <span
                className={`block h-[2px] w-4 transition-all duration-200 ${
                  isMenuOpen
                    ? "opacity-0 bg-[#e6d4be]"
                    : useLightBar
                      ? "opacity-100 bg-[#141314]"
                      : "opacity-100 bg-[#eeeeee]"
                }`}
              />
              <span
                className={`block h-[2px] w-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isMenuOpen
                    ? "-translate-y-[7px] -rotate-45 bg-[#e6d4be]"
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

        {/* Expandable Adaptive Mega Menu Panel (smooth open & close animation) */}
        <div
          className={`mt-2 w-full overflow-y-auto pointer-events-auto border backdrop-blur-2xl transition-[max-height,opacity,transform] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] origin-top [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            isMenuLight
              ? "border-black/10 bg-[#f4f3ef]/95 text-[#141314] shadow-[0_28px_70px_rgba(0,0,0,0.12)]"
              : "border-white/10 bg-[#1c1b1c]/95 text-[#eeeeee] shadow-[0_28px_70px_rgba(0,0,0,0.7)]"
          } ${
            isMenuOpen
              ? "max-h-[86vh] opacity-100 translate-y-0"
              : "max-h-0 opacity-0 -translate-y-3 pointer-events-none border-transparent overflow-hidden"
          }`}
          inert={!isMenuOpen}
        >
          <div className="grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-[1.25fr_0.9fr_1.35fr] lg:gap-12 lg:p-12">
            {/* Column 1: Primary Navigation */}
            <nav
              aria-label="Navegación principal"
              className="flex flex-col justify-between gap-3"
              onMouseLeave={() => {
                setHoveredNavIdx(null);
                setHoveredSubSlug(null);
              }}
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
                      className={`transition-all duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
                      }`}
                    >
                      <button
                        ref={(el) => {
                          navItemRefs.current[idx] = el;
                        }}
                        type="button"
                        onClick={() => navigateTo(item.href, item.href === "/contacto")}
                        onMouseEnter={() => setHoveredNavIdx(idx)}
                        className={`group flex items-center text-left font-sans text-4xl sm:text-5xl lg:text-[68px] xl:text-[74px] font-medium tracking-tight leading-[1.02] uppercase transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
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
                                    setHoveredSubSlug(srv.slug);
                                    setHoveredNavIdx(null);
                                  }}
                                  onMouseLeave={() => setHoveredSubSlug(null)}
                                  className={`font-mono text-[11px] sm:text-xs tracking-[0.12em] uppercase transition-colors cursor-pointer text-left ${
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
                  <p className={`font-mono text-xs tracking-[0.18em] uppercase mb-2 ${isMenuLight ? "text-[#666566]" : "text-[#8b8a8b]"}`}>
                    {lang === "es" ? "REDES SOCIALES" : "SOCIALS"}
                  </p>
                  <div className={`flex flex-col space-y-1.5 font-sans text-base ${isMenuLight ? "text-[#3a393a]" : "text-[#c0bfc0]"}`}>
                    <a
                      href="https://www.instagram.com/dcreativo.mx/"
                      target="_blank"
                      rel="noreferrer"
                      className={`transition-colors w-fit ${isMenuLight ? "hover:text-[#141314]" : "hover:text-[#e6d4be]"}`}
                    >
                      Instagram: @dcreativo.mx
                    </a>
                    <a
                      href="https://www.facebook.com/dcreativo.gerencia"
                      target="_blank"
                      rel="noreferrer"
                      className={`transition-colors w-fit ${isMenuLight ? "hover:text-[#141314]" : "hover:text-[#e6d4be]"}`}
                    >
                      Facebook: /dcreativo.gerencia
                    </a>
                    <a
                      href="https://www.tiktok.com/@dcreativo.mx"
                      target="_blank"
                      rel="noreferrer"
                      className={`transition-colors w-fit ${isMenuLight ? "hover:text-[#141314]" : "hover:text-[#e6d4be]"}`}
                    >
                      TikTok: @dcreativo.mx
                    </a>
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
      </header>
    </>
  );
}
