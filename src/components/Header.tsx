"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import GoodLogo from "./GoodLogo";
import InteractiveCtaButton from "./InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";

interface NavItem {
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Inicio", href: "/" },
  { label: "Servicios", href: "/servicios" },
  { label: "Portafolio", href: "/portafolio" },
  { label: "Nosotros", href: "/nosotros" },
  { label: "Contacto", href: "/contacto" },
];

export default function Header() {
  const { isLoading, replayPreloader, triggerPageTransition } = usePreloader();
  const router = useRouter();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hoveredNavIdx, setHoveredNavIdx] = useState<number | null>(null);
  const [indicatorY, setIndicatorY] = useState<number>(0);
  const [indicatorSpin, setIndicatorSpin] = useState<number>(0);
  const prevTargetIdxRef = useRef<number>(0);
  const headerRef = useRef<HTMLElement | null>(null);
  const navItemRefs = useRef<(HTMLLIElement | null)[]>([]);

  const activeNavIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.href === pathname)
  );
  const targetNavIdx = hoveredNavIdx !== null ? hoveredNavIdx : activeNavIdx;

  useEffect(() => {
    const el = navItemRefs.current[targetNavIdx];
    if (el) {
      setIndicatorY(el.offsetTop + el.offsetHeight * 0.5);
    }
    const delta = targetNavIdx - prevTargetIdxRef.current;
    if (delta !== 0) {
      setIndicatorSpin((prev) => prev + delta * 180);
      prevTargetIdxRef.current = targetNavIdx;
    }
  }, [targetNavIdx, isMenuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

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
        className={`fixed top-3 sm:top-4 md:top-5 left-0 right-0 z-50 pointer-events-none transition-all duration-500 ease-out ${
          isLoading ? "-translate-y-[150%] opacity-0" : "translate-y-0 opacity-100"
        }`}
        style={{
          paddingLeft: "clamp(12px, 1.8vw, 24px)",
          paddingRight: "clamp(12px, 1.8vw, 24px)",
        }}
      >
        {/* Main Top Bar */}
        <div
          className={`relative w-full h-[62px] md:h-[66px] flex items-center justify-between pointer-events-auto transition-all duration-300 ease-out ${
            isScrolled || isMenuOpen
              ? "bg-[#141314]/85 backdrop-blur-xl border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.55)]"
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
              {isLightTopPage && !isScrolled && !isMenuOpen ? (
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

          {/* Center: MENU + / CERRAR × Toggle */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-expanded={isMenuOpen}
            aria-label={isMenuOpen ? "Cerrar menú" : "Abrir menú"}
            className={`group flex items-center gap-2.5 font-mono text-sm sm:text-[15px] font-medium tracking-[0.18em] uppercase px-4 py-2 transition-colors duration-300 cursor-pointer ${
              isLightTopPage && !isScrolled && !isMenuOpen
                ? "text-[#141314] hover:text-black"
                : "text-[#eeeeee] hover:text-[#e6d4be]"
            }`}
          >
            <span>{isMenuOpen ? "CERRAR" : "MENÚ"}</span>
            <span
              className={`inline-block text-lg leading-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isMenuOpen ? "rotate-45 text-[#e6d4be]" : "group-hover:rotate-90"
              }`}
            >
              +
            </span>
          </button>

          {/* Right: CTA Button */}
          <div className="flex items-center">
            {pathname !== "/contacto" ? (
              <>
                <div className="flex items-center sm:hidden">
                  <button
                    onClick={() => navigateTo("/contacto", true)}
                    className="flex items-center gap-1.5 bg-[#e6d4be] text-black font-mono text-[11px] font-bold tracking-wider uppercase px-3 py-1.5 transition-all active:scale-95 shadow-sm"
                  >
                    <span>CONTACTO</span>
                    <span className="font-bold text-[#141314]">+</span>
                  </button>
                </div>

                <div className="hidden items-center sm:flex">
                  <InteractiveCtaButton
                    text="TRABAJEMOS JUNTOS"
                    className="[&>span:first-child]:w-[180px] [&>span:first-child]:justify-center"
                    onClick={() => navigateTo("/contacto", true)}
                  />
                </div>
              </>
            ) : (
              <div className="hidden sm:flex items-center">
                <button
                  onClick={() => navigateTo("/")}
                  className="font-mono text-xs tracking-[0.12em] uppercase text-[#e6d4be] hover:text-white transition-colors px-3 py-1.5 border border-[#e6d4be]/30 bg-[#141314]/80"
                >
                  VOLVER AL INICIO
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Expandable Good-Fella-Style Mega Menu Panel */}
        <div
          className={`mt-2 w-full overflow-y-auto pointer-events-auto border border-white/10 bg-[#1c1b1c]/95 backdrop-blur-2xl shadow-[0_28px_70px_rgba(0,0,0,0.7)] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] origin-top [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            isMenuOpen
              ? "max-h-[86vh] opacity-100 translate-y-0"
              : "max-h-0 opacity-0 -translate-y-4 pointer-events-none border-transparent overflow-hidden"
          }`}
          aria-hidden={!isMenuOpen}
        >
          <div className="grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-[1.25fr_0.9fr_1.35fr] lg:gap-12 lg:p-12">
            {/* Column 1: Primary Navigation */}
            <nav
              aria-label="Navegación principal"
              className="flex flex-col justify-between gap-3"
              onMouseLeave={() => setHoveredNavIdx(null)}
            >
              <ul className="relative flex flex-col space-y-2 sm:space-y-3 pl-11 sm:pl-14">
                {/* Single sliding square indicator that travels and spins between links */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: `translate3d(0, ${indicatorY}px, 0) translateY(-50%)`,
                  }}
                >
                  <span
                    className="block h-full w-full bg-[#e6d4be] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      transform: `rotate(${indicatorSpin}deg) scale(${hoveredNavIdx !== null ? 1.15 : 1})`,
                    }}
                  />
                </span>

                {NAV_ITEMS.map((item, idx) => {
                  const isActive = pathname === item.href;
                  return (
                    <li
                      key={item.href}
                      ref={(el) => {
                        navItemRefs.current[idx] = el;
                      }}
                      style={{
                        transitionDelay: isMenuOpen ? `${100 + idx * 70}ms` : "0ms",
                      }}
                      className={`transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => navigateTo(item.href, item.href === "/contacto")}
                        onMouseEnter={() => setHoveredNavIdx(idx)}
                        className={`group flex items-center text-left font-sans text-5xl sm:text-6xl lg:text-[68px] xl:text-[74px] font-medium tracking-tight leading-[1.02] uppercase transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                          isActive
                            ? "text-[#e6d4be] translate-x-2"
                            : "text-[#eeeeee] hover:text-[#e6d4be] hover:translate-x-5 sm:hover:translate-x-6"
                        }`}
                      >
                        <span>{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Column 2: Contact, Socials & Availability */}
            <div
              style={{ transitionDelay: isMenuOpen ? "260ms" : "0ms" }}
              className={`flex flex-col justify-between gap-7 border-t border-white/10 pt-6 lg:border-t-0 lg:border-l lg:pl-10 lg:pt-0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                isMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
              }`}
            >
              <div className="space-y-6">
                <div>
                  <p className="font-mono text-xs tracking-[0.18em] text-[#8b8a8b] uppercase mb-2">
                    CONTACTO DIRECTO
                  </p>
                  <div className="flex flex-col space-y-1.5 font-sans text-base sm:text-lg text-[#eeeeee]">
                    <a
                      href="mailto:contact@dcreativo.mx"
                      className="hover:text-[#e6d4be] transition-colors w-fit"
                    >
                      contact@dcreativo.mx
                    </a>
                    <a
                      href="tel:+529581305305"
                      className="hover:text-[#e6d4be] transition-colors w-fit"
                    >
                      +52 958 130 5305
                    </a>
                  </div>
                </div>

                <div>
                  <p className="font-mono text-xs tracking-[0.18em] text-[#8b8a8b] uppercase mb-2">
                    REDES SOCIALES
                  </p>
                  <div className="flex flex-col space-y-1.5 font-sans text-base text-[#c0bfc0]">
                    <a
                      href="https://www.instagram.com/dcreativo.mx/"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[#e6d4be] transition-colors w-fit"
                    >
                      Instagram: @dcreativo.mx
                    </a>
                    <a
                      href="https://www.facebook.com/dcreativo.gerencia"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[#e6d4be] transition-colors w-fit"
                    >
                      Facebook: /dcreativo.gerencia
                    </a>
                    <a
                      href="https://www.tiktok.com/@dcreativo.mx"
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-[#e6d4be] transition-colors w-fit"
                    >
                      TikTok: @dcreativo.mx
                    </a>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-white/10">
                <p className="font-mono text-xs tracking-[0.18em] text-[#8b8a8b] uppercase">
                  DISPONIBILIDAD
                </p>
                <p className="flex items-center gap-2.5 font-mono text-xs tracking-wider text-[#eeeeee] uppercase">
                  <span className="h-2.5 w-2.5 bg-[#e6d4be] inline-block shrink-0" />
                  ACEPTANDO NUEVOS PROYECTOS
                </p>
                <p className="flex items-center gap-2.5 font-mono text-xs tracking-wider text-[#c0bfc0] uppercase">
                  <span className="h-2.5 w-2.5 bg-[#e6d4be]/60 inline-block shrink-0" />
                  ESTRATEGIA · BRANDING · WEB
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
                <p className="mt-2.5 font-mono text-xs tracking-[0.16em] text-[#c0bfc0] group-hover:text-[#e6d4be] uppercase transition-colors">
                  SOBRE LA AGENCIA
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
                <p className="mt-2.5 font-mono text-xs tracking-[0.16em] text-[#c0bfc0] group-hover:text-[#e6d4be] uppercase transition-colors">
                  PORTAFOLIO DESTACADO
                </p>
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
