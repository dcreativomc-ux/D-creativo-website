"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AsciiCanvas from "./AsciiCanvas";
import ClientLogos from "./ClientLogos";
import InteractiveCtaButton from "./InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";

export default function HeroSection() {
  const { isLoading, replayPreloader, triggerPageTransition } = usePreloader();
  const router = useRouter();
  const [hasRevealed, setHasRevealed] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => {
        setHasRevealed(true);
      }, 100);
      return () => clearTimeout(timer);
    } else {
      setHasRevealed(false);
    }
  }, [isLoading]);

  return (
    <section
        className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#141314] text-[#eeeeee] md:h-screen"
      style={{
          paddingLeft: "clamp(20px, 2.5vw, 36px)",
        paddingRight: "clamp(20px, 2.5vw, 36px)",
        paddingBottom: "36px",
        boxSizing: "border-box",
      }}
    >
      {/* Right Column Canvas — Rodin's Thinker with glowing bulb */}
      <div
        className="absolute top-0 bottom-0 z-0 flex w-full items-center justify-end overflow-hidden pointer-events-none opacity-20 sm:opacity-30 md:opacity-100 md:z-20 md:w-[55vw] md:pointer-events-auto lg:w-[53vw] transition-opacity duration-700"
        style={{ right: "clamp(20px, 4.5vw, 75px)" }}
      >
        <AsciiCanvas
          imageSrc="/Thinkerr.jpeg"
          cellSize={6.5}
          className="w-full h-full"
        />

        {/* Click Wave Hint */}
        <div className="absolute bottom-8 right-2 sm:right-6 z-50 flex flex-col items-end gap-1.5 pointer-events-auto select-none">
          <span className="font-mono text-[10px] text-[#e6d4be] tracking-wider uppercase bg-[#1a191a]/85 backdrop-blur-md px-2.5 py-1 border border-white/10 shadow-lg">

          </span>
        </div>
      </div>

      {/* Main content — vertically centered with clearance below the header */}
      <div
        className="relative z-10 flex flex-1 flex-col justify-center pb-6 pt-20 pointer-events-none md:-translate-y-6 md:pb-0 md:pt-0"
      >
        <div className="max-w-xl lg:max-w-2xl pointer-events-auto">

          {/* Main Headline with Orange Block Sweep Reveal (matches reference) */}
          <div className="relative inline-block overflow-visible">
            {hasRevealed && (
              <div
                className="absolute inset-y-0 left-0 bg-[#e6d4be] z-20 pointer-events-none animate-block-reveal"
                style={{
                  borderLeft: "6px solid #ffffff",
                  width: "100%",
                }}
              />
            )}
            <h1
              className="font-[family-name:var(--font-dm-serif-display)] text-[34px] sm:text-5xl md:text-6xl lg:text-[80px] xl:text-[88px] font-normal tracking-[-0.035em] leading-[1.08] text-[#eeeeee] transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{
                opacity: hasRevealed ? 1 : 0,
                transform: hasRevealed ? "translateY(0px)" : "translateY(16px)",
              }}
            >
              <span className="block sm:whitespace-nowrap">LLEVAMOS <span className="italic">TU MARCA</span></span>
              <span className="block">A OTRO NIVEL</span>
            </h1>
          </div>

          {/* Subtext */}
          <p
            className="font-[family-name:var(--font-dm-sans)] text-[15px] sm:text-[16px] text-[#8e8d8e] leading-[1.65] max-w-[430px] transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              marginTop: "28px",
              opacity: hasRevealed ? 1 : 0,
              transform: hasRevealed ? "translateY(0px)" : "translateY(24px)",
              transitionDelay: "200ms",
            }}
          >
            Somos una agencia de comunicación estratégica y marketing. Unimos estrategia, branding y contenido para que tu marca conecte con las personas correctas y venda más.
          </p>

          {/* CTA Buttons */}
          <div
            className="flex items-center gap-6 transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              marginTop: "30px",
              opacity: hasRevealed ? 1 : 0,
              transform: hasRevealed ? "translateY(0px)" : "translateY(24px)",
              transitionDelay: "300ms",
            }}
          >
            <InteractiveCtaButton
              text="AGENDA UNA CITA"
              className="[&>span:first-child]:w-[210px] [&>span:first-child]:justify-center sm:[&>span:first-child]:w-[260px]"
              onClick={() => triggerPageTransition(() => {
                replayPreloader();
                router.push("/contacto");
              })}
            />
          </div>

        </div>
      </div>

      {/* Bottom Client Logos */}
      <div
        className="relative z-10 pb-2 transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)] sm:pb-0"
        style={{
          paddingTop: "24px",
          opacity: hasRevealed ? 1 : 0,
          transform: hasRevealed ? "translateY(0px)" : "translateY(16px)",
          transitionDelay: "500ms",
        }}
      >
        <ClientLogos />
      </div>
    </section>
  );
}
