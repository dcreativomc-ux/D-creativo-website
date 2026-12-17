"use client";

import React, { useEffect, useState } from "react";
import { usePreloader } from "@/context/PreloaderContext";

export default function PageTransitionOverlay() {
  const { isTransitioning } = usePreloader();
  const [active, setActive] = useState(false);
  const [direction, setDirection] = useState<"down" | "up">("down");

  useEffect(() => {
    if (isTransitioning) {
      setDirection("down");
      setActive(true);
      const exitTimer = setTimeout(() => {
        setDirection("up");
        setTimeout(() => {
          setActive(false);
        }, 1200);
      }, 700);
      return () => clearTimeout(exitTimer);
    }
  }, [isTransitioning]);

  const columns = Array.from({ length: 12 });

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[9999] transition-opacity duration-300 ${
        active ? "opacity-100" : "opacity-0"
      }`}
      aria-hidden="true"
    >
      <div className="w-full h-full px-4 md:px-8">
        <div className="grid grid-cols-12 h-full gap-2 md:gap-4">
          {columns.map((_, i) => (
            <div
              key={i}
              className="h-full bg-[#e6d4be]/25 backdrop-blur-[2px] border-x border-[#e6d4be]/30 transition-transform duration-[1200ms]"
              style={{
                transformOrigin: direction === "down" ? "top" : "bottom",
                transform: active ? "scaleY(1)" : "scaleY(0)",
                transitionTimingFunction: "cubic-bezier(0.76, 0, 0.24, 1)",
                transitionDelay: `${i * 30}ms`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
