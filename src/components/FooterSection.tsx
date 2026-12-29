"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import HandsAsciiCanvas from "./HandsAsciiCanvas";
import FingerSparksCanvas from "./FingerSparksCanvas";
import { useLanguage } from "@/context/LanguageContext";

export default function FooterSection() {
  const { lang } = useLanguage();
  const [hoveredLetter, setHoveredLetter] = useState<number | null>(null);
  const [autoLetter, setAutoLetter] = useState<number>(0);

  // Infinite letter-by-letter glitch wave across the footer D-CREATIVO wordmark
  useEffect(() => {
    const wordLen = "D-CREATIVO".length;
    let step = 0;
    const interval = setInterval(() => {
      if (step < wordLen) {
        setAutoLetter(step);
      } else {
        setAutoLetter(-1); // brief calm pause before restarting
      }
      step = (step + 1) % (wordLen + 5);
    }, 240);
    return () => clearInterval(interval);
  }, []);

  const handsContainerRef = useRef<HTMLDivElement | null>(null);
  const leftHandRef = useRef<HTMLDivElement | null>(null);
  const rightHandRef = useRef<HTMLDivElement | null>(null);
  const copyrightInnerRef = useRef<HTMLDivElement | null>(null);
  const surgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollProgressRef = useRef(0);
  const dClickCountRef = useRef(0);
  const dClickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const dLastTouchTsRef = useRef(0);

  const WORKSPACE_URL = "https://dcreativo-workspace.netlify.app/";

  const registerDTap = (isTouch: boolean) => {
    dClickCountRef.current += 1;
    if (dClickTimerRef.current) clearTimeout(dClickTimerRef.current);

    if (dClickCountRef.current >= 3) {
      dClickCountRef.current = 0;
      if (isTouch) {
        // Same-tab navigation avoids mobile popup blockers (especially iOS Safari).
        window.location.assign(WORKSPACE_URL);
      } else {
        const link = document.createElement("a");
        link.href = WORKSPACE_URL;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      return true;
    }

    dClickTimerRef.current = setTimeout(() => {
      dClickCountRef.current = 0;
    }, 1200);
    return false;
  };

  const handleDTouchStart = (e: React.TouchEvent<HTMLSpanElement>) => {
    const t = e.touches[0];
    if (!t) return;
    dTouchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleDTouchEnd = (e: React.TouchEvent<HTMLSpanElement>) => {
    const start = dTouchStartRef.current;
    dTouchStartRef.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    // Ignore drags so scrolling the footer never counts as a tap.
    if (Math.hypot(t.clientX - start.x, t.clientY - start.y) > 14) return;

    dLastTouchTsRef.current = Date.now();
    e.stopPropagation();
    if (registerDTap(true)) {
      e.preventDefault();
    }
  };

  const handleDClick = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (Date.now() - dLastTouchTsRef.current < 800) return;
    e.stopPropagation();
    if (e.detail >= 3) {
      dClickCountRef.current = 2;
    }
    registerDTap(false);
  };

  const triggerCopyrightSurge = () => {
    const el = copyrightInnerRef.current;
    if (!el || el.classList.contains("opacity-0")) return;
    el.classList.remove("is-copyright-electrified");
    // Restart the shatter-and-reform animation cleanly without React re-renders
    void el.offsetWidth;
    el.classList.add("is-copyright-electrified");
    if (surgeTimeoutRef.current) clearTimeout(surgeTimeoutRef.current);
    surgeTimeoutRef.current = setTimeout(() => {
      el.classList.remove("is-copyright-electrified");
    }, 1200);
  };

  useEffect(() => {
    return () => {
      if (surgeTimeoutRef.current) clearTimeout(surgeTimeoutRef.current);
      if (dClickTimerRef.current) clearTimeout(dClickTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const computeAndApply = () => {
      const el = handsContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const startTop = vh * 1.1;
      const endTop = vh * 0.18;
      const raw = (startTop - rect.top) / Math.max(1, startTop - endTop);
      const progress = Math.max(0, Math.min(1, raw));
      scrollProgressRef.current = progress;

      const eased = 1 - Math.pow(1 - progress, 3);
      const inv = 1 - eased;

      const scale = 1 + inv * 0.18;
      const shiftX = inv * 10;
      const shiftY = inv * 2.5;

      if (leftHandRef.current) {
        leftHandRef.current.style.transform = `translate3d(${shiftX}%, ${-shiftY}%, 0) scale(${scale})`;
      }
      if (rightHandRef.current) {
        rightHandRef.current.style.transform = `translate3d(${-shiftX}%, ${shiftY}%, 0) scale(${scale})`;
      }
    };

    computeAndApply();

    window.addEventListener("scroll", computeAndApply, { passive: true });
    window.addEventListener("resize", computeAndApply, { passive: true });

    return () => {
      window.removeEventListener("scroll", computeAndApply);
      window.removeEventListener("resize", computeAndApply);
    };
  }, []);

  return (
    <footer
      className="relative w-full bg-[#141314] text-[#eeeeee] overflow-hidden flex flex-col justify-between pb-0 select-none"
      style={{
        minHeight: "100svh",
        paddingTop: "clamp(60px, 8vh, 96px)",
      }}
    >
      {/* Top 2-Columns Row: Socials on left, Contacts on right */}
      <div
        className="relative z-30 w-full"
        style={{
          paddingLeft: "clamp(20px, 2.5vw, 40px)",
          paddingRight: "clamp(20px, 2.5vw, 40px)",
          paddingTop: "clamp(16px, 2vh, 32px)",
        }}
      >
        <div className="grid w-full grid-cols-1 items-start gap-10 sm:grid-cols-2 sm:gap-8">

          {/* Left Column: Clean Social Links (Logo + Name in a row) */}
          <div className="flex flex-col items-start gap-4">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#aaaaaa]">
              {lang === "es" ? "Nuestras redes sociales" : "Our social media"}
            </span>
            <nav
              aria-label={lang === "es" ? "Nuestras redes sociales" : "Our social media"}
              className="flex flex-row flex-wrap items-center gap-x-6 gap-y-3"
            >
              {[
                {
                  name: "Instagram",
                  href: "https://www.instagram.com/dcreativo.mx/",
                  icon: (
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-[18px] w-[18px] shrink-0"
                      aria-hidden="true"
                    >
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                  ),
                },
                {
                  name: "Facebook",
                  href: "https://www.facebook.com/dcreativo.gerencia",
                  icon: (
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-[18px] w-[18px] shrink-0"
                      aria-hidden="true"
                    >
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  ),
                },
                {
                  name: "TikTok",
                  href: "https://www.tiktok.com/@dcreativo.mx?is_from_webapp=1&sender_device=pc",
                  icon: (
                    <svg
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-[18px] w-[18px] shrink-0"
                      aria-hidden="true"
                    >
                      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                    </svg>
                  ),
                },
              ].map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group/soc inline-flex items-center gap-2.5 text-base sm:text-lg font-sans font-normal tracking-[-0.01em] text-[#ffffff] transition-colors duration-200 hover:text-[#e6d4be]"
                >
                  <span className="text-[#eeeeee] transition-colors duration-200 group-hover/soc:text-[#e6d4be]">
                    {social.icon}
                  </span>
                  <span>{social.name}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-[#e6d4be] opacity-0 transition-all duration-200 group-hover/soc:translate-x-0.5 group-hover/soc:-translate-y-0.5 group-hover/soc:opacity-100"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </nav>
          </div>

          {/* Right Column: Bold Editorial Contact */}
          <div className="flex w-full flex-col items-start space-y-4 sm:items-end sm:text-right">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#aaaaaa]">
              {lang === "es" ? "Contacto" : "Contact"}
            </span>
            {/* Prominent Contact Details */}
            <div className="flex flex-col items-start sm:items-end space-y-2 font-sans">
              <a
                href="mailto:contact@dcreativo.mx"
                className="group/mail inline-flex items-center gap-2 text-lg sm:text-2xl lg:text-[26px] font-normal tracking-[-0.025em] text-[#ffffff] hover:text-[#e6d4be] transition-colors duration-200 break-all sm:break-normal"
              >
                <span>contact@dcreativo.mx</span>
                <ArrowUpRight
                  className="h-4 w-4 sm:h-5 sm:w-5 shrink-0 text-[#e6d4be] transition-transform duration-200 group-hover/mail:translate-x-0.5 group-hover/mail:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
              <a
                href="tel:+529581305305"
                className="group/tel inline-flex items-center gap-2 sm:justify-end text-lg sm:text-xl lg:text-[22px] font-mono font-normal tracking-[0.04em] text-[#ffffff] hover:text-[#e6d4be] transition-colors duration-200"
              >
                <span>+52 958 130 5305</span>
              </a>
            </div>
          </div>

        </div>
      </div>

      {/* Middle Section: Michelangelo Hands ASCII Art & Dead-Center Copyright */}
      <div className="relative my-auto w-full overflow-hidden sm:h-[420px] md:h-[480px] lg:h-[clamp(520px,36.1vw,820px)]">
        {/* Shared hands + sparks box so fingertips & lightning dots stay pixel-locked on mobile AND desktop */}
        <div
          ref={handsContainerRef}
          className="relative h-[240px] w-full sm:h-full"
        >
        {/* Left Hand: Pure white ASCII Art reaching towards center */}
        <div
          ref={leftHandRef}
          className="absolute left-0 top-0 bottom-0 w-[38vw] sm:w-[42vw] md:w-[44vw] pointer-events-auto z-10 origin-left will-change-transform [backface-visibility:hidden]"
        >
          <HandsAsciiCanvas
            imageSrc="/hands-left-tight.png"
            align="left"
            color="white"
            cellSize={7.5}
            className="w-full h-full"
          />
        </div>

        {/* Electric arcs & micro-sparks bridging the two index fingers */}
        <FingerSparksCanvas
          containerRef={handsContainerRef}
          scrollProgressRef={scrollProgressRef}
          onFirstBurst={() => {
            const el = copyrightInnerRef.current;
            if (!el) return;
            el.classList.remove("opacity-0");
            el.classList.add("animate-thor-strike");
          }}
          onBurst={triggerCopyrightSurge}
          onVisibilityChange={(visible) => {
            const el = copyrightInnerRef.current;
            if (!el || visible) return;
            el.classList.remove("animate-thor-strike");
            el.classList.remove("is-copyright-electrified");
            el.classList.add("opacity-0");
          }}
        />

        {/* Right Hand: Warm ivory ASCII Art reaching towards center */}
        <div
          ref={rightHandRef}
          className="absolute right-0 top-0 bottom-0 w-[38vw] sm:w-[42vw] md:w-[44vw] pointer-events-auto z-10 origin-right will-change-transform [backface-visibility:hidden]"
        >
          <HandsAsciiCanvas
            imageSrc="/hands-right-tight.png"
            align="right"
            color="ivory"
            cellSize={7.5}
            className="w-full h-full"
          />
        </div>
        </div>

        {/* Center Copyright Notice: sits below hands on mobile so hands never overlap text; centered on sm+ */}
        <div className="relative mx-auto mt-2 sm:mt-0 sm:absolute sm:left-1/2 sm:top-[64%] z-30 sm:-translate-x-1/2 sm:-translate-y-1/2 pointer-events-none px-4 py-2 w-[min(92vw,360px)] sm:w-auto">
          <div
            ref={copyrightInnerRef}
            className="footer-copyright-charge space-y-1 text-center font-sans text-xs sm:text-sm sm:whitespace-nowrap opacity-0"
          >
            {[
              { text: "© 2026", className: "text-xs text-[#999999]", seed: 11 },
              { text: "D-CREATIVO.", className: "font-medium text-[#eeeeee] tracking-wide", seed: 29 },
              {
                text: lang === "es" ? "Nos encantaría colaborar contigo." : "We'd love to work with you.",
                className: "text-xs sm:text-sm text-[#aaaaaa]",
                seed: 53,
              },
            ].map((line, lineIdx) => {
              const chars = Array.from(line.text);
              const mid = (chars.length - 1) * 0.5;
              return (
                <p key={lineIdx} className={line.className}>
                  {chars.map((ch, idx) => {
                    if (ch === " ") {
                      return <span key={idx} className="inline-block w-[0.28em]">&nbsp;</span>;
                    }
                    // Irregular, subtle fracture: only some characters drift noticeably, others barely twitch
                    const h1 = Math.sin((idx + 1) * 12.9898 + line.seed * 78.233) * 43758.5453;
                    const h2 = Math.sin((idx + 1) * 41.1234 + line.seed * 19.713) * 24634.6345;
                    const h3 = Math.sin((idx + 1) * 93.7192 + line.seed * 37.511) * 18493.2917;
                    const r1 = h1 - Math.floor(h1);
                    const r2 = h2 - Math.floor(h2);
                    const r3 = h3 - Math.floor(h3);
                    const dir = idx < mid ? -1 : idx > mid ? 1 : r1 > 0.5 ? 1 : -1;
                    // Irregular strength multiplier: calm (0.18), mild (0.55), cracked (1.0)
                    const intensity = r3 > 0.8 ? 1.0 : r3 > 0.45 ? 0.52 : 0.16;
                    const sx = Math.round(dir * (2 + r1 * 11) * intensity + (r2 - 0.5) * 4 * intensity);
                    const sy = Math.round(((r2 - 0.5) * 15 - 1) * intensity);
                    const sr = Math.round((r1 - 0.5) * 26 * intensity);
                    const sd = Math.round(r3 * 150 + r2 * 45);
                    return (
                      <span
                        key={idx}
                        className="footer-shatter-char"
                        style={
                          {
                            "--sx": `${sx}px`,
                            "--sy": `${sy}px`,
                            "--sr": `${sr}deg`,
                            "--sd": `${sd}ms`,
                          } as React.CSSProperties
                        }
                      >
                        {ch}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom interactive watermark — spans edge-to-edge */}
      <div className="relative z-20 w-full overflow-hidden pointer-events-none select-none pt-6 sm:pt-8 pb-12 sm:pb-4">
        <h1
          className="footer-wordmark pointer-events-auto cursor-crosshair touch-manipulation flex w-full items-baseline justify-between px-0 text-[16.4vw] font-bold tracking-[-0.055em] leading-[0.76] text-[#242426] uppercase"
          style={{
            fontFamily: "var(--font-dm-sans), sans-serif",
            textTransform: "none",
          }}
          aria-label="D-CREATIVO"
          onPointerLeave={() => setHoveredLetter(null)}
        >
          {Array.from("D-CREATIVO").map((letter, index) => {
            const activeIdx = hoveredLetter !== null ? hoveredLetter : autoLetter;
            const distance = activeIdx < 0 ? Infinity : Math.abs(activeIdx - index);
            const effectClass = distance === 0 ? "footer-wordmark-glyph-active" : distance === 1 ? "footer-wordmark-glyph-near" : "";

            return (
              <span
                key={`${letter}-${index}`}
                aria-hidden="true"
                data-glyph={letter}
                className={`footer-wordmark-glyph ${effectClass} ${
                  index === 0
                    ? "pointer-events-auto touch-manipulation [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]"
                    : ""
                }`}
                onPointerEnter={() => setHoveredLetter(index)}
                onTouchStart={index === 0 ? handleDTouchStart : undefined}
                onTouchEnd={index === 0 ? handleDTouchEnd : undefined}
                onClick={index === 0 ? handleDClick : undefined}
              >
                {letter}
              </span>
            );
          })}
        </h1>
      </div>
    </footer>
  );
}
