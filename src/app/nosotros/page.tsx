"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import AboutPortalCanvas from "@/components/AboutPortalCanvas";
import AboutTeamSection from "@/components/AboutTeamSection";
import FooterSection from "@/components/FooterSection";
import FooterCurtainReveal from "@/components/FooterCurtainReveal";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import { useLanguage } from "@/context/LanguageContext";
import ElasticHeading from "@/components/ElasticHeading";
import { usePreloader } from "@/context/PreloaderContext";

interface DisciplineItem {
  num: string;
  title: { es: string; en: string };
  summary: { es: string; en: string };
  image: string;
  slug: string;
}

const DISCIPLINES: DisciplineItem[] = [
  {
    num: "01",
    title: { es: "Marketing & Comunicación", en: "Marketing & Communication" },
    summary: {
      es: "Estrategia de marca, posicionamiento, narrativa, campañas digitales y gestión de ecosistemas que convierten atención en crecimiento real.",
      en: "Brand strategy, positioning, storytelling, digital campaigns, and ecosystem management turning attention into measurable growth.",
    },
    image: "/projects/1.webp",
    slug: "/servicios/marketing-y-comunicacion",
  },
  {
    num: "02",
    title: { es: "Producción Audiovisual", en: "Audiovisual Production" },
    summary: {
      es: "Fotografía de producto, arquitectura, interiores y cine comercial pensados para detener el scroll en los primeros segundos.",
      en: "Commercial film, architecture, product, and editorial photography crafted to capture attention in the very first frame.",
    },
    image: "/projects/3.webp",
    slug: "/servicios/produccion-audiovisual",
  },
  {
    num: "03",
    title: { es: "Desarrollo Web & Experiencias", en: "Web & Interactive Craft" },
    summary: {
      es: "Sitios web a medida, comercio electrónico y experiencias interactivas rápidas con código limpio y obsesión por el rendimiento.",
      en: "Bespoke websites, e-commerce, and fluid interactive experiences engineered with clean code and 60fps performance.",
    },
    image: "/projects/4.webp",
    slug: "/servicios/desarrollo-web",
  },
  {
    num: "04",
    title: { es: "Soluciones Impresas & Packaging", en: "Print & Packaging" },
    summary: {
      es: "Diseño editorial, papelería corporativa, señalética, empaques y acabados especiales que hacen tangible la identidad de tu marca.",
      en: "Editorial print, corporate stationery, signage, packaging, and tactile finishes that bring brand identity into the physical world.",
    },
    image: "/projects/2.webp",
    slug: "/servicios/soluciones-impresas",
  },
  {
    num: "05",
    title: { es: "Consultoría Legal de Marca", en: "Brand Legal Advisory" },
    summary: {
      es: "Búsqueda de disponibilidad, registro ante el IMPI, avisos comerciales, licencias y protección integral de dominios y activos.",
      en: "Trademark clearance, registration, commercial notices, licensing, and full intellectual property protection as you scale.",
    },
    image: "/projects/5.webp",
    slug: "/servicios/consultoria-legal-de-marca",
  },
];

const CLIENTS = [
  { src: "/barcelo.svg", alt: "Barceló Hotel Group" },
  { src: "/cemex.svg", alt: "CEMEX" },
  { src: "/honda.svg", alt: "Honda" },
  { src: "/circa.svg", alt: "Circa" },
  { src: "/gurrion-com.svg", alt: "Gurrion" },
  { src: "/ucsa.svg", alt: "UCSA" },
];

export default function NosotrosPage() {
  const { lang } = useLanguage();
  const router = useRouter();
  const { triggerPageTransition, replayPreloader } = usePreloader();

  const [mounted, setMounted] = useState(false);
  const [portalInFront, setPortalInFront] = useState(false);
  const [activeDiscipline, setActiveDiscipline] = useState<number | null>(0);
  const [activeClientIdx, setActiveClientIdx] = useState<number | null>(null);

  // Refs for 60fps scroll choreography (zero React re-renders per frame)
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const topWordRef = useRef<HTMLDivElement | null>(null);
  const bottomWordRef = useRef<HTMLDivElement | null>(null);

  // Kinetic scroll-illuminated manifesto words
  const manifestoSectionRef = useRef<HTMLElement | null>(null);
  const manifestoWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  // Reversible scroll-linked clients strip reveal (appears scrolling down, retracts cleanly scrolling up!)
  const clientsSectionRef = useRef<HTMLElement | null>(null);
  const clientCardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const manifestoText =
    lang === "es"
      ? "Nacimos en México con una idea clara: unir pensamiento estratégico, estética atemporal y tecnología creativa para que las marcas dejen de competir por atención y empiecen a construir legado."
      : "Born in Mexico with one clear conviction: uniting strategic thinking, timeless art direction, and creative technology so ambitious brands stop chasing attention and start building legacy.";
  const manifestoWords = manifestoText.split(" ");

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);

      // 1. White Hero subtle scroll counter-parallax on typography
      const heroEl = heroSectionRef.current;
      if (heroEl) {
        const rect = heroEl.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const exitP = Math.max(0, Math.min(1, -rect.top / vh));

        if (topWordRef.current) {
          topWordRef.current.style.transform = `translate3d(${(-exitP * 48).toFixed(1)}px, 0, 0)`;
        }
        if (bottomWordRef.current) {
          bottomWordRef.current.style.transform = `translate3d(${(exitP * 48).toFixed(1)}px, 0, 0)`;
        }
      }

      // 2. Kinetic scroll-illuminated manifesto on pure white section
      const manEl = manifestoSectionRef.current;
      if (manEl) {
        const rect = manEl.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const raw = (vh * 0.82 - rect.top) / Math.max(1, rect.height + vh * 0.35);
        const progress = Math.max(0, Math.min(1, raw));
        const total = manifestoWordRefs.current.length;

        for (let i = 0; i < total; i++) {
          const span = manifestoWordRefs.current[i];
          if (!span) continue;
          const threshold = i / Math.max(1, total);
          const lit = Math.max(0, Math.min(1, (progress - threshold * 0.85) / 0.14));
          span.style.opacity = (0.18 + lit * 0.82).toFixed(3);
        }
      }

      // 3. Reversible staggered scroll reveal on Selected Clients logos (down & up!)
      const cliEl = clientsSectionRef.current;
      if (cliEl) {
        const rect = cliEl.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const raw = (vh * 0.92 - rect.top) / Math.max(1, vh * 0.45);
        const progress = Math.max(0, Math.min(1, raw));
        const total = clientCardRefs.current.length;
        for (let i = 0; i < total; i++) {
          const card = clientCardRefs.current[i];
          if (!card) continue;
          const start = (i / Math.max(1, total)) * 0.35;
          const t = Math.max(0, Math.min(1, (progress - start) / 0.65));
          const eased = 1 - Math.pow(1 - t, 3);
          card.style.opacity = (0.08 + eased * 0.92).toFixed(3);
          card.style.transform = `translate3d(0, ${((1 - eased) * 24).toFixed(1)}px, 0)`;
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [lang]);

  return (
    <div className="w-full relative bg-[#ffffff] text-[#141314]">
      {/* =====================================================================
          SECTION 1: Pure White Editorial Hero with Interactive WebGL2 3D Portal Ring & Solid Spheres
          ===================================================================== */}
      <section
        ref={heroSectionRef}
        data-light-section
        className="relative z-10 flex min-h-[100svh] w-full flex-col justify-center overflow-hidden bg-[#ffffff] text-[#141314] pt-28 pb-20 sm:pt-32 sm:pb-24"
        style={{
          paddingLeft: "clamp(20px, 5vw, 96px)",
          paddingRight: "clamp(20px, 5vw, 96px)",
        }}
      >
        {/* Interactive WebGL2 Solid Spheres & 3D Portal Ring (behind text at rest, steps in front while dragging!) */}
        <AboutPortalCanvas
          onActiveChange={setPortalInFront}
          className={portalInFront ? "z-[18]" : "z-[5]"}
        />

        {/* Asymmetric Monumental Editorial Composition (pointer-events-none so spheres are effortlessly draggable anywhere!) */}
        <div
          className={`pointer-events-none relative z-10 mx-auto w-full max-w-[1260px] transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
          }`}
        >
          {/* Row 1: Giant "descubre" / "discover" + top-right editorial paragraph */}
          <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] items-center gap-6 lg:gap-14">
            <div ref={topWordRef} className="will-change-transform">
              <ElasticHeading
                as="h1"
                text={lang === "es" ? "descubre" : "discover"}
                className="font-sans text-[56px] sm:text-[92px] md:text-[112px] lg:text-[136px] xl:text-[152px] font-normal tracking-[-0.045em] leading-[0.92] text-[#141314] cursor-default"
              />
            </div>

            <p className="max-w-[380px] font-sans text-xs sm:text-[14px] leading-[1.7] text-[#4a494a] lg:pt-4">
              {lang === "es"
                ? "Somos un estudio creativo y agencia de comunicación estratégica en México. Colaboramos con marcas ambiciosas para construir identidades sólidas, campañas memorables y experiencias digitales que perduran."
                : "We are a creative studio and strategic communication agency in Mexico. We partner with ambitious brands to build lasting identities, memorable campaigns, and cutting-edge digital experiences."}
            </p>
          </div>

          {/* Row 2: Bottom-left editorial paragraph + Giant "quiénes somos." / "who we are." */}
          <div className="mt-8 sm:mt-10 lg:mt-4 grid grid-cols-1 lg:grid-cols-[0.72fr_1.28fr] items-center gap-6 lg:gap-12">
            <p className="order-2 lg:order-1 max-w-[350px] font-sans text-xs sm:text-[14px] leading-[1.7] text-[#4a494a]">
              {lang === "es"
                ? "No hacemos diseño por moda ni tecnología por tendencia. Creemos que un equipo ágil, curioso y con criterio real es la forma de destacar por encima del ruido."
                : "This isn't art-for-art's sake or tech-cause-it's-trendy. We believe a talented, agile team with sharp taste is how you elevate your brand and stand above the noise."}
            </p>

            <div
              ref={bottomWordRef}
              className="order-1 lg:order-2 lg:text-right will-change-transform"
            >
              <span className="block font-sans text-[52px] sm:text-[86px] md:text-[106px] lg:text-[128px] xl:text-[144px] font-normal tracking-[-0.045em] leading-[0.92] text-[#141314]">
                {lang === "es" ? "quiénes somos." : "who we are."}
              </span>
            </div>
          </div>
        </div>

        {/* Subtle bottom scroll cue */}
        <div className="pointer-events-none absolute inset-x-0 bottom-7 z-20 flex justify-center">
          <span className="font-mono text-[10px] tracking-[0.24em] uppercase text-[#8b8a8b]">
            {lang === "es" ? "SCROLL PARA CONOCERNOS ↓" : "SCROLL TO EXPLORE ↓"}
          </span>
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: Dark Sticky 3-Column Counter-Scrolling 3D Holographic Team
          ===================================================================== */}
      <AboutTeamSection />

      {/* =====================================================================
          SECTION 3: Pure White Interactive Editorial Closing (data-light-section)
          ===================================================================== */}
      <div data-light-section className="relative z-20 w-full bg-[#ffffff] text-[#141314]">
        {/* 3A. Scroll-Illuminated Kinetic Manifesto */}
        <section
          ref={manifestoSectionRef}
          className="mx-auto max-w-[1260px] pt-24 pb-20 sm:pt-36 sm:pb-28"
          style={{
            paddingLeft: "clamp(20px, 5vw, 80px)",
            paddingRight: "clamp(20px, 5vw, 80px)",
          }}
        >
          <p className="font-sans text-[28px] sm:text-[42px] lg:text-[54px] font-normal tracking-[-0.03em] leading-[1.18] text-[#141314]">
            {manifestoWords.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                ref={(el) => {
                  manifestoWordRefs.current[idx] = el;
                }}
                className="inline-block mr-[0.26em] transition-opacity duration-150"
                style={{ opacity: 0.18 }}
              >
                {word}
              </span>
            ))}
          </p>
        </section>

        {/* 3B. Ultra-Clean Interactive Full-Bleed Disciplines (hover desktop / tap mobile, zero boxes!) */}
        <section
          className="mx-auto max-w-[1260px] py-12 sm:py-20"
          style={{
            paddingLeft: "clamp(20px, 5vw, 80px)",
            paddingRight: "clamp(20px, 5vw, 80px)",
          }}
        >
          <div className="mb-10 flex items-end justify-between border-b border-black/10 pb-5">
            <h2 className="font-sans text-2xl sm:text-4xl font-medium tracking-[-0.03em] text-[#141314]">
              {lang === "es" ? "Lo que dominamos" : "What we craft"}
            </h2>
            <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#8b8a8b]">
              01 — 05
            </span>
          </div>

          <div className="divide-y divide-black/10 border-b border-black/10">
            {DISCIPLINES.map((item, idx) => {
              const isOpen = activeDiscipline === idx;
              return (
                <div
                  key={item.num}
                  onMouseEnter={() => setActiveDiscipline(idx)}
                  onClick={() => setActiveDiscipline((prev) => (prev === idx ? null : idx))}
                  className="group cursor-pointer py-6 sm:py-8 transition-colors"
                >
                  <div className="grid grid-cols-1 md:grid-cols-[80px_1fr_auto] items-baseline gap-3 md:gap-8">
                    <span className="font-mono text-xs tracking-[0.18em] text-[#8b8a8b]">
                      {item.num}
                    </span>

                    <div>
                      <h3
                        className={`font-sans text-2xl sm:text-3xl lg:text-[38px] font-normal tracking-[-0.025em] transition-transform duration-300 ease-out ${
                          isOpen ? "translate-x-2 text-[#141314]" : "text-[#141314]/80 group-hover:translate-x-2"
                        }`}
                      >
                        {item.title[lang]}
                      </h3>

                      {/* Smooth GPU height/opacity reveal */}
                      <div
                        className={`grid transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isOpen ? "grid-rows-[1fr] opacity-100 mt-4" : "grid-rows-[0fr] opacity-0 mt-0"
                        }`}
                      >
                        <div className="overflow-hidden">
                          <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] items-center gap-6 pb-1">
                            <div>
                              <p className="max-w-xl font-sans text-sm sm:text-base font-normal leading-[1.7] text-[#525152]">
                                {item.summary[lang]}
                              </p>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  triggerPageTransition(() => router.push(item.slug));
                                }}
                                className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] uppercase text-[#141314] underline underline-offset-4 decoration-black/30 hover:decoration-black transition-colors cursor-pointer"
                              >
                                {lang === "es" ? "EXPLORAR SERVICIO →" : "EXPLORE SERVICE →"}
                              </button>
                            </div>

                            <div className="relative hidden sm:block h-[112px] w-[180px] overflow-hidden bg-[#f4f3ef]">
                              <Image
                                src={item.image}
                                alt={item.title[lang]}
                                fill
                                sizes="180px"
                                className="object-cover grayscale hover:grayscale-0 transition-all duration-500"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`hidden md:inline-block font-mono text-xl font-light text-[#141314] transition-transform duration-300 ${
                        isOpen ? "rotate-45" : "rotate-0"
                      }`}
                    >
                      +
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3C. Selected Clients Strip (clean monochrome architectural reveal — ZERO rainbow tint!) */}
        <section
          ref={clientsSectionRef}
          className="mx-auto max-w-[1260px] py-16 sm:py-24"
          style={{
            paddingLeft: "clamp(20px, 5vw, 80px)",
            paddingRight: "clamp(20px, 5vw, 80px)",
          }}
        >
          <p className="mb-10 font-mono text-[11px] tracking-[0.22em] uppercase text-[#8b8a8b]">
            {lang === "es" ? "MARCAS QUE CONFÍAN EN NOSOTROS" : "TRUSTED BY AMBITIOUS BRANDS"}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 items-stretch gap-3 sm:gap-4">
            {CLIENTS.map((client, idx) => {
              const isLit = activeClientIdx === idx;
              return (
                <button
                  key={client.src}
                  ref={(el) => {
                    clientCardRefs.current[idx] = el;
                  }}
                  type="button"
                  onMouseEnter={() => setActiveClientIdx(idx)}
                  onMouseLeave={() => setActiveClientIdx(null)}
                  onClick={() =>
                    setActiveClientIdx((prev) => (prev === idx ? null : idx))
                  }
                  className={`group relative flex h-20 items-center justify-center overflow-hidden rounded-none border px-5 will-change-transform transition-colors duration-300 cursor-pointer ${
                    isLit
                      ? "border-[#141314] bg-[#141314]"
                      : "border-black/12 bg-transparent hover:border-[#141314]"
                  }`}
                >
                  {/* Clean architectural monochrome curtain fill on hover (preserves official logo integrity!) */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 origin-bottom bg-[#141314] transition-transform duration-350 ease-[cubic-bezier(0.76,0,0.24,1)] ${
                      isLit ? "scale-y-100" : "scale-y-0"
                    }`}
                  />
                  <Image
                    src={client.src}
                    alt={client.alt}
                    width={120}
                    height={36}
                    className={`relative z-10 h-7 w-auto object-contain transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isLit
                        ? "brightness-0 invert opacity-100 scale-105"
                        : "brightness-0 opacity-60"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* 3D. Minimal Editorial Closing CTA */}
        <section
          className="mx-auto max-w-[1260px] border-t border-black/10 pt-20 pb-24 sm:pt-28 sm:pb-32"
          style={{
            paddingLeft: "clamp(20px, 5vw, 80px)",
            paddingRight: "clamp(20px, 5vw, 80px)",
          }}
        >
          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <p className="mb-4 font-mono text-[11px] tracking-[0.22em] uppercase text-[#8b8a8b]">
                {lang === "es" ? "SIGUIENTE PASO" : "NEXT STEP"}
              </p>
              <h2 className="font-sans text-4xl sm:text-6xl lg:text-[68px] font-normal tracking-[-0.04em] leading-[1.02] text-[#141314]">
                {lang === "es" ? (
                  <>
                    Construyamos algo
                    <br />
                    <span className="italic font-normal">imposible de ignorar.</span>
                  </>
                ) : (
                  <>
                    Let&apos;s build something
                    <br />
                    <span className="italic font-normal">impossible to ignore.</span>
                  </>
                )}
              </h2>
            </div>

            <div className="shrink-0">
              <InteractiveCtaButton
                text={lang === "es" ? "INICIAR PROYECTO" : "START A PROJECT"}
                onClick={() =>
                  triggerPageTransition(() => {
                    replayPreloader();
                    router.push("/contacto");
                  })
                }
              />
            </div>
          </div>
        </section>
      </div>

      {/* =====================================================================
          SECTION 4: Signature Dark Curtain Reveal Footer
          ===================================================================== */}
      <FooterCurtainReveal>
        <FooterSection />
      </FooterCurtainReveal>
    </div>
  );
}
