"use client";

import React from "react";
import { useRouter } from "next/navigation";
import FooterSection from "@/components/FooterSection";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";

export default function PortafolioPage() {
  const router = useRouter();
  const { triggerPageTransition } = usePreloader();

  return (
    <div className="min-h-screen w-full bg-[#141314] text-[#eeeeee] flex flex-col justify-between">
      <main
        className="flex-1 flex flex-col items-center justify-center text-center pt-32 pb-24"
        style={{
          paddingLeft: "clamp(20px, 3vw, 48px)",
          paddingRight: "clamp(20px, 3vw, 48px)",
        }}
      >
        <span className="border border-[#e6d4be]/30 bg-[#191819] px-3.5 py-1.5 font-mono text-[11px] tracking-[0.2em] text-[#e6d4be] uppercase mb-6">
          En mantenimiento
        </span>

        <h1 className="font-[family-name:var(--font-dm-serif-display)] text-5xl sm:text-7xl lg:text-[84px] font-normal tracking-[-0.03em] leading-[1.02] text-white uppercase">
          Portafolio
        </h1>

        <p className="mt-5 max-w-lg font-sans text-sm sm:text-base text-[#a3a2a3] leading-relaxed">
          Estamos curando y ordenando todos nuestros proyectos con filtros por servicio.
          Mientras tanto, puedes explorar los trabajos dentro de cada servicio.
        </p>

        <div className="mt-9">
          <InteractiveCtaButton
            text="VER SERVICIOS"
            onClick={() =>
              triggerPageTransition(() => {
                router.push("/servicios");
              })
            }
          />
        </div>
      </main>

      <FooterSection />
    </div>
  );
}
