"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import FooterSection from "@/components/FooterSection";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";

const PILLARS = [
  {
    number: "01",
    title: "Estrategia con propósito",
    description:
      "Cada marca necesita claridad antes que ruido. Analizamos mercado, audiencia y posicionamiento para que cada decisión creativa impulse ventas reales.",
  },
  {
    number: "02",
    title: "Diseño & Dirección de Arte",
    description:
      "Cuidamos el detalle tipográfico, la composición y la coherencia visual en impresos, empaques, redes sociales y plataformas digitales.",
  },
  {
    number: "03",
    title: "Producción Audiovisual",
    description:
      "Fotografía comercial, arquitectura y video con narrativa cinematográfica pensada para captar atención en los primeros segundos.",
  },
  {
    number: "04",
    title: "Tecnología & Marca Legal",
    description:
      "Desde desarrollo web de alto rendimiento hasta registro y protección legal de tu marca para que crezcas con respaldo sólido.",
  },
];

export default function NosotrosPage() {
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const { triggerPageTransition, replayPreloader } = usePreloader();

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div className="min-h-screen w-full bg-[#141314] text-[#eeeeee]">
      {/* Hero Intro */}
      <section
        className="pt-32 sm:pt-40 pb-16 sm:pb-24 border-b border-white/10"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div
          className={`grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-12 items-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-[#e6d4be] uppercase mb-5">
              SOBRE NOSOTROS · D-CREATIVO
            </p>
            <h1
              className="text-4xl sm:text-6xl lg:text-7xl font-normal tracking-tight leading-[1.03] text-[#ffffff]"
              style={{ fontFamily: "var(--font-dm-serif-display), serif" }}
            >
              Unimos estrategia,{" "}
              <span className="italic text-[#e6d4be]">branding y contenido</span>{" "}
              que conecta.
            </h1>
            <p className="mt-7 max-w-2xl font-sans text-base sm:text-lg text-[#b3b2b3] leading-relaxed">
              Somos una agencia de comunicación estratégica y marketing en México. Trabajamos de la
              mano con empresas y marcas en crecimiento para transformar ideas en identidades
              sólidas, campañas memorables y experiencias digitales de alto nivel.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-5">
              <InteractiveCtaButton
                text="TRABAJEMOS JUNTOS"
                onClick={() =>
                  triggerPageTransition(() => {
                    replayPreloader();
                    router.push("/contacto");
                  })
                }
              />
              <button
                type="button"
                onClick={() => triggerPageTransition(() => router.push("/servicios"))}
                className="font-mono text-xs tracking-[0.14em] text-[#eeeeee] hover:text-[#e6d4be] uppercase underline underline-offset-4 decoration-white/30 hover:decoration-[#e6d4be] transition-colors cursor-pointer"
              >
                VER SERVICIOS →
              </button>
            </div>
          </div>

          <div className="relative h-[380px] sm:h-[460px] w-full overflow-hidden border border-white/10 bg-[#191819]">
            <Image
              src="/projects/3.webp"
              alt="Equipo y producción en D-CREATIVO"
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141314]/80 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between border-t border-white/15 pt-4">
              <span className="font-mono text-[11px] tracking-[0.16em] text-[#e6d4be] uppercase">
                ESTUDIO CREATIVO DIGITAL
              </span>
              <span className="font-mono text-[11px] text-[#c0bfc0]">© 2026</span>
            </div>
          </div>
        </div>
      </section>

      {/* Philosophy & Pillars */}
      <section
        className="py-16 sm:py-24 border-b border-white/10"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <div className="mb-12">
          <p className="font-mono text-xs tracking-[0.2em] text-[#e6d4be] uppercase mb-3">
            NUESTRA METODOLOGÍA
          </p>
          <h2 className="font-sans text-2xl sm:text-4xl font-bold text-[#ffffff] tracking-tight">
            Cuatro pilares en cada proyecto.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map((pillar, idx) => (
            <div
              key={pillar.number}
              style={{ transitionDelay: `${80 + idx * 70}ms` }}
              className={`border border-white/10 bg-[#191819] p-7 sm:p-9 transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[#e6d4be]/50 ${
                mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-5"
              }`}
            >
              <span className="font-mono text-sm text-[#e6d4be] tracking-[0.14em] block mb-4">
                {pillar.number}
              </span>
              <h3 className="font-sans text-xl sm:text-2xl font-bold text-[#ffffff] mb-3">
                {pillar.title}
              </h3>
              <p className="font-sans text-sm sm:text-base text-[#b3b2b3] leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Clients Strip */}
      <section
        className="py-14 sm:py-20"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <p className="font-mono text-xs tracking-[0.2em] text-[#8b8a8b] uppercase mb-8 text-center">
          MARCAS QUE HAN CONFIADO EN NOSOTROS
        </p>
        <div className="flex flex-wrap items-center justify-center gap-10 sm:gap-16 opacity-80">
          <Image src="/barcelo.svg" alt="Barceló Hotel Group" width={120} height={36} className="h-8 w-auto object-contain" />
          <Image src="/cemex.svg" alt="CEMEX" width={120} height={32} className="h-7 w-auto object-contain" />
          <Image src="/honda.svg" alt="Honda" width={120} height={32} className="h-6 w-auto object-contain" />
          <Image src="/circa.svg" alt="Circa" width={110} height={32} className="h-7 w-auto object-contain" />
          <Image src="/gurrion-com.svg" alt="Gurrion" width={110} height={32} className="h-7 w-auto object-contain" />
        </div>
      </section>

      <FooterSection />
    </div>
  );
}
