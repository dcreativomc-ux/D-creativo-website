"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AsciiCanvas from "./AsciiCanvas";
import ClientLogos from "./ClientLogos";
import InteractiveCtaButton from "./InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";
import { useLanguage } from "@/context/LanguageContext";

export default function HeroSection() {
  const { isLoading, replayPreloader, triggerPageTransition } = usePreloader();
  const { lang } = useLanguage();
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
        className="relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden bg-[#141314] text-[#eeeeee] md:min-h-screen [@media(max-height:560px)]:h-auto [@media(max-height:560px)]:min-h-[580px] [@media(max-height:560px)]:pt-24"
      style={{
          paddingLeft: "clamp(20px, 2.5vw, 36px)",
        paddingRight: "clamp(20px, 2.5vw, 36px)",
        paddingBottom: "36px",
        boxSizing: "border-box",
      }}
    >
      {/* Right Column Canvas — Rodin's Thinker with glowing bulb */}
      <div
        className="absolute top-0 bottom-0 z-0 flex w-full items-end justify-end overflow-hidden pointer-events-none opacity-20 sm:opacity-30 md:opacity-100 md:z-20 md:w-[58vw] md:translate-y-6 md:pointer-events-auto lg:w-[55vw] lg:translate-y-8 transition-opacity duration-700"
        style={{ right: "clamp(0px, 1.2vw, 22px)" }}
      >
        <AsciiCanvas
          imageSrc="/Thinkerr.jpeg"
          cellSize={6.5}
          className="w-full h-full"
        />
      </div>

      {/* Main content — vertically centered with clearance below the header */}
      <div
        className="relative z-10 flex flex-1 flex-col justify-center pb-6 pt-20 pointer-events-none md:-translate-y-6 md:pb-0 md:pt-0"
      >
        <div className="max-w-xl lg:max-w-2xl pointer-events-auto">

          {/* Main Headline with Sequential 2-Line Block Sweep Reveal */}
          <div className="relative inline-block overflow-visible">
            <h1
              className="font-[family-name:var(--font-dm-serif-display)] text-[34px] sm:text-5xl md:text-6xl lg:text-[80px] xl:text-[88px] font-normal tracking-[-0.035em] leading-[1.08] text-[#eeeeee]"
            >
              <span className="relative inline-block sm:whitespace-nowrap">
                {hasRevealed && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-[#e6d4be] z-20 pointer-events-none animate-block-reveal"
                    style={{
                      borderLeft: "6px solid #ffffff",
                      width: "100%",
                    }}
                  />
                )}
                <span
                  className="inline-block transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    opacity: hasRevealed ? 1 : 0,
                    transform: hasRevealed ? "translateY(0px)" : "translateY(10px)",
                    transitionDelay: "60ms",
                  }}
                >
                  {lang === "es" ? (
                    <>
                      LLEVAMOS <span className="italic">TU MARCA</span>
                    </>
                  ) : (
                    <>
                      WE TAKE <span className="italic">YOUR BRAND</span>
                    </>
                  )}
                </span>
              </span>
              <br />
              <span className="relative inline-block mt-1">
                {hasRevealed && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-[#e6d4be] z-20 pointer-events-none animate-block-reveal"
                    style={{
                      borderLeft: "6px solid #ffffff",
                      width: "100%",
                      transform: "scaleX(0)",
                      animationDelay: "140ms",
                    }}
                  />
                )}
                <span
                  className="inline-block transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{
                    opacity: hasRevealed ? 1 : 0,
                    transform: hasRevealed ? "translateY(0px)" : "translateY(10px)",
                    transitionDelay: "200ms",
                  }}
                >
                  {lang === "es" ? "A OTRO NIVEL" : "TO THE NEXT LEVEL"}
                </span>
              </span>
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
            {lang === "es"
              ? "Somos una agencia de comunicación estratégica y marketing. Unimos estrategia, branding y contenido para que tu marca conecte con las personas correctas y venda más."
              : "We are a strategic communication and marketing studio. We unite strategy, branding, and content so your brand connects with the right audience and drives growth."}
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
              text={lang === "es" ? "AGENDA UNA CITA" : "BOOK A CALL"}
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
