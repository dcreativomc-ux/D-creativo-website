"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePreloader } from "@/context/PreloaderContext";

export default function PageTransitionOverlay() {
  const { isTransitioning } = usePreloader();
  const [active, setActive] = useState(false);
  const [phase, setPhase] = useState<"close" | "open">("close");
  const [showMark, setShowMark] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const clearAll = () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current = [];
    };

    if (isTransitioning) {
      clearAll();
      setPhase("close");
      setActive(true);
      timersRef.current.push(setTimeout(() => setShowMark(true), 120));
      timersRef.current.push(
        setTimeout(() => {
          setShowMark(false);
          setPhase("open");
          timersRef.current.push(
            setTimeout(() => {
              setActive(false);
            }, 560)
          );
        }, 620)
      );
    }

    return clearAll;
  }, [isTransitioning]);

  const columns = Array.from({ length: 24 });

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[9999] transition-opacity duration-150 ${
        active ? "opacity-100" : "opacity-0"
      }`}
      aria-hidden="true"
    >
      <div className="grid grid-cols-12 md:grid-cols-24 w-full h-full gap-0">
        {columns.map((_, i) => {
          const isEven = i % 2 === 0;
          const pairIdx = Math.floor(i / 2);
          const delayMs = isEven ? pairIdx * 16 : 85 + pairIdx * 16;

          const origin =
            phase === "close"
              ? isEven
                ? "bottom"
                : "top"
              : isEven
                ? "top"
                : "bottom";

          return (
            <div
              key={i}
              className={`${i >= 12 ? "hidden md:block " : ""}h-full w-[calc(100%+1px)] md:w-full bg-[#e6d4be] md:border-x md:border-[#141314]/10 border-y-[3px] border-y-[#141314] will-change-transform transition-transform duration-[480ms]`}
              style={{
                transformOrigin: origin,
                transform: active && phase === "close" ? "scaleY(1)" : "scaleY(0)",
                transitionTimingFunction: "cubic-bezier(0.76, 0, 0.24, 1)",
                transitionDelay: `${delayMs}ms`,
              }}
            />
          );
        })}
      </div>

      {/* Centered editorial mark when teeth interlock */}
      <div
        className={`absolute inset-0 flex items-center justify-center transition-all duration-150 ease-out will-change-transform ${
          showMark ? "opacity-100 scale-100" : "opacity-0 scale-95"
        }`}
      >
        <div className="flex items-center gap-4 border-2 border-[#141314] bg-[#141314] px-8 py-4 text-[#e6d4be] font-mono text-2xl sm:text-4xl md:text-5xl font-bold tracking-[0.24em] uppercase shadow-[0_16px_40px_rgba(0,0,0,0.28)]">
          <span className="inline-block h-3 w-3 sm:h-4 sm:w-4 bg-[#e6d4be]" />
          <span>D-CREATIVO</span>
        </div>
      </div>
    </div>
  );
}
