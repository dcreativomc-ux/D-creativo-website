"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";

interface TeamMember {
  id: string;
  name: string;
  role: { es: string; en: string };
  image: string;
}

// 7 core multidisciplinary members of D-CREATIVO
const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "m1",
    name: "Dirección Creativa",
    role: { es: "CONCEPTO & MARCA", en: "CREATIVE DIRECTION" },
    image: "/portrait.jpg",
  },
  {
    id: "m2",
    name: "Estrategia Digital",
    role: { es: "MARKETING & GROWTH", en: "DIGITAL STRATEGY" },
    image: "/projects/1.webp",
  },
  {
    id: "m3",
    name: "Producción Visual",
    role: { es: "FOTOGRAFÍA & CINE", en: "FILM & PHOTO" },
    image: "/projects/3.webp",
  },
  {
    id: "m4",
    name: "Ingeniería Web",
    role: { es: "WEBGL & INTERACCIÓN", en: "CREATIVE DEV" },
    image: "/projects/4.webp",
  },
  {
    id: "m5",
    name: "Diseño Editorial",
    role: { es: "SOLUCIONES IMPRESAS", en: "PRINT & PACKAGING" },
    image: "/projects/2.webp",
  },
  {
    id: "m6",
    name: "Propiedad Intelectual",
    role: { es: "CONSULTORÍA LEGAL", en: "BRAND LEGAL" },
    image: "/projects/5.webp",
  },
  {
    id: "m7",
    name: "Dirección de Arte",
    role: { es: "IDENTIDAD VISUAL", en: "ART DIRECTION" },
    image: "/projects/project-1.jpg",
  },
];

// Balanced assignments of the 7 members across the 3 desktop columns.
// Each column repeats 3× inside a modulo-wrapped track so scrolling loops infinitely without ever emptying!
const DESKTOP_COL_0: TeamMember[] = [TEAM_MEMBERS[0], TEAM_MEMBERS[3], TEAM_MEMBERS[6]];
const DESKTOP_COL_1: TeamMember[] = [TEAM_MEMBERS[1], TEAM_MEMBERS[4]];
const DESKTOP_COL_2: TeamMember[] = [TEAM_MEMBERS[2], TEAM_MEMBERS[5], TEAM_MEMBERS[0]];

// Mobile 2 staggered columns (all 7 members cleanly split 4 + 3, matching the spacious editorial reference)
const MOBILE_COL_LEFT: TeamMember[] = [
  TEAM_MEMBERS[0],
  TEAM_MEMBERS[2],
  TEAM_MEMBERS[4],
  TEAM_MEMBERS[6],
];
const MOBILE_COL_RIGHT: TeamMember[] = [
  TEAM_MEMBERS[1],
  TEAM_MEMBERS[3],
  TEAM_MEMBERS[5],
];

function HoloTeamCard({
  member,
  lang,
  isSelected,
  onToggleSelect,
}: {
  member: TeamMember;
  lang: "es" | "en";
  isSelected: boolean;
  onToggleSelect: () => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const bezelRef = useRef<HTMLDivElement | null>(null);
  const prismSweepRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  const applyTilt = (nx: number, ny: number, active: boolean) => {
    const el = cardRef.current;
    const bezel = bezelRef.current;
    const prism = prismSweepRef.current;
    const sheen = sheenRef.current;
    if (!el) return;

    if (!active) {
      el.style.transform = "perspective(820px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
      if (prism) prism.style.opacity = "0";
      if (sheen) sheen.style.opacity = "0";
      return;
    }

    const rotY = nx * 24;
    const rotX = -ny * 20;
    const shiftX = nx * 6;
    const shiftY = ny * 6;
    el.style.transform = `perspective(820px) translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 22px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.06, 1.06, 1.06)`;

    if (bezel) {
      const deg = 120 + nx * 70 + ny * 45;
      bezel.style.background = `linear-gradient(${deg.toFixed(0)}deg, #ffffff 0%, #8be8ff 18%, #d4b8ff 36%, #ffb8e2 54%, #ffe5b4 72%, #e6d4be 88%, #ffffff 100%)`;
    }

    if (prism) {
      const sweepPct = 50 + nx * 65 + ny * 35;
      prism.style.opacity = "0.78";
      prism.style.backgroundPosition = `${sweepPct.toFixed(1)}% 50%`;
    }

    if (sheen) {
      const gx = (nx + 1) * 50;
      const gy = (ny + 1) * 50;
      sheen.style.opacity = "1";
      sheen.style.background = `radial-gradient(circle at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(255,255,255,0.52) 0%, rgba(230,212,190,0.22) 26%, rgba(139,232,255,0.16) 48%, transparent 72%)`;
    }
  };

  useEffect(() => {
    if (isSelected && !isHovered) {
      applyTilt(0.52, -0.38, true);
    } else if (!isSelected && !isHovered) {
      applyTilt(0, 0, false);
    }
  }, [isSelected, isHovered]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setIsHovered(true);
    applyTilt(nx, ny, true);
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    if (!isSelected) applyTilt(0, 0, false);
  };

  const isLit = isHovered || isSelected;

  return (
    <div
      ref={cardRef}
      role="button"
      tabIndex={0}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onToggleSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggleSelect();
        }
      }}
      className="group relative aspect-[3/4.05] w-full shrink-0 cursor-pointer select-none will-change-transform transition-[transform] duration-200 ease-out"
      style={{ transformStyle: "preserve-3d" }}
    >
      {/* Sleek iridescent holographic metallic bezel (90° sharp corners) */}
      <div
        ref={bezelRef}
        className={`relative h-full w-full p-[3px] transition-shadow duration-300 ${
          isLit
            ? "shadow-[0_30px_70px_rgba(0,0,0,0.82)]"
            : "shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
        }`}
        style={{
          background:
            "linear-gradient(135deg, rgba(230,212,190,0.62) 0%, rgba(168,208,255,0.38) 34%, rgba(255,200,234,0.42) 66%, rgba(230,212,190,0.42) 100%)",
          transformStyle: "preserve-3d",
        }}
      >
        <div className="relative h-full w-full overflow-hidden bg-[#181718]">
          <Image
            src={member.image}
            alt={member.name}
            fill
            sizes="(max-width: 1024px) 46vw, 18vw"
            className={`object-cover grayscale transition-all duration-500 ease-out ${
              isLit
                ? "scale-[1.08] contrast-[1.18] brightness-105"
                : "scale-100 contrast-[1.12] brightness-95"
            }`}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(to bottom, rgba(20,19,20,0.52) 0%, transparent 28%, transparent 55%, rgba(20,19,20,0.88) 100%)",
            }}
          />

          {/* Diagonal Prismatic Rainbow Foil Sweep */}
          <div
            ref={prismSweepRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-250 mix-blend-color-dodge"
            style={{
              backgroundImage:
                "linear-gradient(115deg, transparent 18%, rgba(120,230,255,0.42) 32%, rgba(200,140,255,0.46) 44%, rgba(255,155,210,0.46) 52%, rgba(255,228,158,0.52) 60%, rgba(255,255,255,0.65) 66%, transparent 80%)",
              backgroundSize: "240% 240%",
              backgroundPosition: "50% 50%",
            }}
          />

          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 mix-blend-screen"
          />

          <div
            className="absolute inset-x-3 top-3 sm:inset-x-3.5 sm:top-3.5 flex items-center justify-between"
            style={{ transform: "translateZ(24px)" }}
          >
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="h-1 w-1 bg-white/90" />
              <span className="h-1 w-1 bg-white/55" />
              <span className="h-1 w-1 bg-white/30" />
            </span>
            <span className="font-mono text-[8px] sm:text-[9px] tracking-[0.14em] uppercase text-white/85">
              {member.role[lang]}
            </span>
          </div>

          <div
            className="absolute inset-x-3 bottom-3.5 sm:bottom-4 text-center"
            style={{ transform: "translateZ(30px)" }}
          >
            <p className="font-sans text-sm sm:text-base lg:text-[17px] font-light tracking-[-0.01em] leading-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]">
              {member.name}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Euclidean modulo helper so column tracks loop infinitely in both scroll directions */
function wrapMod(val: number, period: number): number {
  if (period <= 0) return 0;
  return ((val % period) + period) % period;
}

export default function AboutTeamSection() {
  const { lang } = useLanguage();
  const desktopRunwayRef = useRef<HTMLElement | null>(null);
  const col0Ref = useRef<HTMLDivElement | null>(null);
  const col1Ref = useRef<HTMLDivElement | null>(null);
  const col2Ref = useRef<HTMLDivElement | null>(null);
  const dotsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Desktop infinite counter-scrolling column engine (100% GPU translate3d, wraps seamlessly)
  useEffect(() => {
    let rafId = 0;
    let smoothScroll = 0;
    let isActive = true;
    let autoDrift = 0;
    let lastTime = performance.now();

    const el = desktopRunwayRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        isActive = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "240px" }
    );
    if (el) observer.observe(el);

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!isActive || !el || window.innerWidth < 1024) return;

      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const rawP = Math.max(0, Math.min(1, -rect.top / scrollable));

      smoothScroll += (rawP - smoothScroll) * 0.1;
      if (Math.abs(rawP - smoothScroll) < 0.0004) smoothScroll = rawP;

      // Subtle slow ambient drift keeps the 3 columns feeling gently alive even when paused
      autoDrift += dt * 10;

      // Total pixel travel across the runway (multi-loop infinite travel!)
      const travel = smoothScroll * 1350 + autoDrift;

      const applyLoop = (
        colEl: HTMLDivElement | null,
        offsetPx: number,
        direction: 1 | -1
      ) => {
        if (!colEl) return;
        // Each column holds 3 identical copies; 1 copy = scrollHeight / 3
        const loopHeight = colEl.scrollHeight / 3;
        if (loopHeight <= 1) return;
        const m = wrapMod(offsetPx, loopHeight);
        // direction = -1 -> strictly UP (-L .. -2L); direction = +1 -> strictly DOWN (-2L .. -L)
        const safeY = direction === -1 ? -loopHeight - m : -2 * loopHeight + m;
        colEl.style.transform = `translate3d(0, ${safeY.toFixed(1)}px, 0)`;
      };

      // Column 1 -> UP (-1), Column 2 -> DOWN (+1), Column 3 -> UP (-1, offset phase)
      applyLoop(col0Ref.current, travel, -1);
      applyLoop(col1Ref.current, travel * 0.94 + 210, 1);
      applyLoop(col2Ref.current, travel * 1.08 + 380, -1);

      const activeDot = smoothScroll < 0.34 ? 0 : smoothScroll < 0.68 ? 1 : 2;
      for (let i = 0; i < 3; i++) {
        const dot = dotsRef.current[i];
        if (!dot) continue;
        dot.style.opacity = i === activeDot ? "1" : "0.28";
        dot.style.transform = i === activeDot ? "scale(1.2)" : "scale(1)";
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  const toggleSelect = (id: string) =>
    setSelectedId((prev) => (prev === id ? null : id));

  return (
    <>
      {/* ═══ MOBILE & TABLET (< lg): Natural Vertical Scroll Layout ═══
          Spacious centered editorial title + generous 2 staggered columns of all 7 cards
          so cards never get clipped and text stays crisp & uncrowded */}
      <section
        id="equipo-mobile"
        aria-label={lang === "es" ? "Nuestro equipo" : "Our team"}
        className="relative z-20 block lg:hidden w-full bg-[#141314] text-[#eeeeee] px-5 sm:px-8 pt-24 pb-28"
      >
        <div className="mx-auto max-w-xl text-center">
          <h2 className="font-sans text-[40px] sm:text-6xl font-extralight tracking-[-0.04em] leading-[1.03] text-[#ffffff]">
            <span
              className="mr-3 inline-flex items-center gap-1.5 align-middle"
              aria-hidden="true"
            >
              <span className="h-1.5 w-1.5 bg-[#e6d4be]" />
              <span className="h-1.5 w-1.5 bg-[#e6d4be]/45" />
            </span>
            {lang === "es" ? (
              <>
                Un equipo
                <br />
                <span className="text-[#e6d4be]">extraordinario</span>
              </>
            ) : (
              <>
                A Wonderful
                <br />
                <span className="text-[#e6d4be]">team</span>
              </>
            )}
          </h2>

          <p className="mx-auto mt-6 max-w-[360px] sm:max-w-[440px] font-sans text-[14px] sm:text-[15px] font-light leading-[1.75] text-[#c5c4c5]">
            {lang === "es"
              ? "Nos enorgullece cada mente detrás de D-CREATIVO. Estrategia, dirección de arte, producción audiovisual y código trabajando en sintonía para crear marcas inolvidables."
              : "We take pride in our multidisciplinary studio. Strategy, art direction, film production, and creative engineering uniting to build unforgettable brands."}
          </p>
        </div>

        {/* 2 Staggered Columns — all 7 cards big, crisp, and tap-interactive */}
        <div className="mx-auto mt-14 grid max-w-2xl grid-cols-2 gap-4 sm:gap-6 items-start">
          {/* Left column starts slightly lower for classic editorial stagger */}
          <div className="flex flex-col gap-5 sm:gap-7 pt-14 sm:pt-20">
            {MOBILE_COL_LEFT.map((member) => (
              <HoloTeamCard
                key={member.id}
                member={member}
                lang={lang}
                isSelected={selectedId === member.id}
                onToggleSelect={() => toggleSelect(member.id)}
              />
            ))}
          </div>

          {/* Right column starts higher */}
          <div className="flex flex-col gap-5 sm:gap-7">
            {MOBILE_COL_RIGHT.map((member) => (
              <HoloTeamCard
                key={member.id}
                member={member}
                lang={lang}
                isSelected={selectedId === member.id}
                onToggleSelect={() => toggleSelect(member.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ═══ DESKTOP (lg+): Pinned Editorial Intro + 3 Infinitely Looping Counter-Scrolling Columns ═══ */}
      <section
        ref={desktopRunwayRef}
        id="equipo"
        aria-label={lang === "es" ? "Nuestro equipo" : "Our team"}
        className="relative z-20 hidden lg:block w-full h-[320svh] bg-[#141314] text-[#eeeeee]"
      >
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#141314]">
          <div
            className="grid h-full w-full grid-cols-[0.86fr_1.14fr] items-center gap-12"
            style={{
              paddingLeft: "clamp(32px, 4vw, 72px)",
              paddingRight: "clamp(28px, 4vw, 64px)",
            }}
          >
            {/* Left Fixed Editorial Intro */}
            <div className="relative z-10 flex flex-col justify-center items-center text-center">
              <div className="mb-12 flex items-center gap-2.5 self-start" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    ref={(el) => {
                      dotsRef.current[i] = el;
                    }}
                    className="inline-block h-1.5 w-1.5 bg-[#e6d4be] transition-all duration-300"
                    style={{ opacity: i === 0 ? 1 : 0.28 }}
                  />
                ))}
              </div>

              <h2 className="font-sans text-6xl xl:text-[74px] font-extralight tracking-[-0.04em] leading-[1.02] text-[#ffffff]">
                {lang === "es" ? (
                  <>
                    Un equipo
                    <br />
                    <span className="text-[#e6d4be]">extraordinario</span>
                  </>
                ) : (
                  <>
                    A Wonderful
                    <br />
                    <span className="text-[#e6d4be]">team</span>
                  </>
                )}
              </h2>

              <p className="mt-6 max-w-[390px] font-sans text-[15px] font-light leading-[1.7] text-[#a6a5a6]">
                {lang === "es"
                  ? "Nos enorgullece cada mente detrás de D-CREATIVO. Estrategia, dirección de arte, producción audiovisual y código trabajando en sintonía para crear marcas inolvidables."
                  : "We take pride in our multidisciplinary studio. Strategy, art direction, film production, and creative engineering uniting to build unforgettable brands."}
              </p>

              <p className="mt-8 font-mono text-[10px] tracking-[0.22em] uppercase text-[#e6d4be]/60">
                {lang === "es" ? "07 INTEGRANTES · D-CREATIVO" : "07 MEMBERS · D-CREATIVO"}
              </p>
            </div>

            {/* Right 3 Infinite Counter-Scrolling 3D Holographic Columns */}
            <div className="relative h-[100svh] w-full overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24"
                style={{
                  background: "linear-gradient(to bottom, #141314 0%, transparent 100%)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24"
                style={{
                  background: "linear-gradient(to top, #141314 0%, transparent 100%)",
                }}
              />

              <div className="grid h-full grid-cols-3 gap-6 px-2 items-start">
                {/* Column 1 -> scrolls UP infinitely */}
                <div ref={col0Ref} className="flex flex-col will-change-transform">
                  {[0, 1, 2].map((copy) => (
                    <div key={`c0-${copy}`} className="flex flex-col gap-7 pb-7">
                      {DESKTOP_COL_0.map((member) => {
                        const key = `c0-${copy}-${member.id}`;
                        return (
                          <HoloTeamCard
                            key={key}
                            member={member}
                            lang={lang}
                            isSelected={selectedId === key}
                            onToggleSelect={() => toggleSelect(key)}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Column 2 -> scrolls DOWN infinitely */}
                <div ref={col1Ref} className="flex flex-col will-change-transform">
                  {[0, 1, 2].map((copy) => (
                    <div key={`c1-${copy}`} className="flex flex-col gap-7 pb-7">
                      {DESKTOP_COL_1.map((member) => {
                        const key = `c1-${copy}-${member.id}`;
                        return (
                          <HoloTeamCard
                            key={key}
                            member={member}
                            lang={lang}
                            isSelected={selectedId === key}
                            onToggleSelect={() => toggleSelect(key)}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Column 3 -> scrolls UP infinitely */}
                <div ref={col2Ref} className="flex flex-col will-change-transform">
                  {[0, 1, 2].map((copy) => (
                    <div key={`c2-${copy}`} className="flex flex-col gap-7 pb-7">
                      {DESKTOP_COL_2.map((member) => {
                        const key = `c2-${copy}-${member.id}`;
                        return (
                          <HoloTeamCard
                            key={key}
                            member={member}
                            lang={lang}
                            isSelected={selectedId === key}
                            onToggleSelect={() => toggleSelect(key)}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
