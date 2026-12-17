"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import GoodLogo from "./GoodLogo";
import InteractiveCtaButton from "./InteractiveCtaButton";
import { usePreloader } from "@/context/PreloaderContext";

export default function Header() {
  const { isLoading, replayPreloader, triggerPageTransition } = usePreloader();
  const router = useRouter();
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);
  const [isScrollingDown, setIsScrollingDown] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Switch navbar background once scrolled past the initial hero buffer
      if (currentScrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }

      // Hide while moving down; reveal only when the visitor scrolls upward.
      if (currentScrollY <= 20) {
        setIsScrollingDown(false);
      } else if (currentScrollY > lastScrollY.current + 8) {
        setIsScrollingDown(true);
      } else if (currentScrollY < lastScrollY.current - 8) {
        setIsScrollingDown(false);
      }
      lastScrollY.current = currentScrollY;

      // Check if footer has scrolled into the viewport top zone
      const footer = document.querySelector("footer");
      if (footer) {
        const rect = footer.getBoundingClientRect();
        if (rect.top <= 100) {
          setIsFooterVisible(true);
        } else {
          setIsFooterVisible(false);
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    handleScroll();
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  return (
    <>
      <header
        className={`fixed top-3 sm:top-4 md:top-5 left-0 right-0 z-50 pointer-events-none transition-all duration-500 ease-out ${
          isLoading || isFooterVisible || isScrollingDown ? "-translate-y-[150%] opacity-0" : "translate-y-0 opacity-100"
        }`}
        style={{
          paddingLeft: "clamp(12px, 1.8vw, 24px)",
          paddingRight: "clamp(12px, 1.8vw, 24px)",
        }}
      >
        <div
          className={`w-full h-[62px] md:h-[66px] flex items-center justify-between pointer-events-auto transition-all duration-300 ease-out ${
            isScrolled
              ? "bg-[#333333] border border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.4)]"
              : "bg-transparent border border-transparent"
          }`}
          style={{
            paddingLeft: "clamp(16px, 1.8vw, 22px)",
            paddingRight: "clamp(14px, 1.6vw, 18px)",
          }}
        >
          {/* The contact page starts with its dark logo, then switches to white once scrolling. */}
          <div className="flex items-center">
            <a href="/" className="cursor-pointer block">
              {pathname === "/contacto" && !isScrolled ? (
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

          {pathname !== "/contacto" && (
            <div className="flex items-center">
              {/* Mobile Compact CTA */}
              <div className="flex items-center sm:hidden">
                <button
                  onClick={() => triggerPageTransition(() => {
                    replayPreloader();
                    router.push("/contacto");
                  })}
                  className="flex items-center gap-1.5 bg-[#e6d4be] text-black font-mono text-[11px] font-bold tracking-wider uppercase px-3 py-1.5 transition-all active:scale-95 shadow-sm"
                >
                  <span>CONTACTO</span>
                  <span className="font-bold text-[#141314]">+</span>
                </button>
              </div>

              {/* Tablet/Desktop full InteractiveCtaButton */}
              <div className="hidden items-center sm:flex">
                <InteractiveCtaButton
                  text="TRABAJEMOS JUNTOS"
                  className="[&>span:first-child]:w-[180px] [&>span:first-child]:justify-center"
                  onClick={() => triggerPageTransition(() => {
                    replayPreloader();
                    router.push("/contacto");
                  })}
                />
              </div>
            </div>
          )}
        </div>
      </header>
    </>
  );
}
