"use client";

import React, { useEffect, useState } from "react";
import { usePreloader } from "@/context/PreloaderContext";

export default function Preloader() {
  const { isLoading, finishPreloader } = usePreloader();
  const [displayText, setDisplayText] = useState("");
  const [isExiting, setIsExiting] = useState(false);
  const [shouldRender, setShouldRender] = useState(isLoading);

  // Typewriter effect for "LOADING"
  useEffect(() => {
    if (!isLoading) return;

    const fullText = "CARGANDO";
    let index = 0;
    setDisplayText("");

    const typeInterval = setInterval(() => {
      index++;
      if (index <= fullText.length) {
        setDisplayText(fullText.slice(0, index));
      } else {
        clearInterval(typeInterval);
      }
    }, 120);

    return () => clearInterval(typeInterval);
  }, [isLoading]);

  // Loading timer and blade wipe exit orchestration
  useEffect(() => {
    if (!isLoading) {
      setIsExiting(true);
      const timer = setTimeout(() => {
        setShouldRender(false);
      }, 820);
      return () => clearTimeout(timer);
    }

    setShouldRender(true);
    setIsExiting(false);

    // Keep loading screen visible for ~2.1 seconds
    const exitTimer = setTimeout(() => {
      setIsExiting(true);

      // Trigger page content reveal right as the blade cuts past halfway (~1050ms)
      const triggerPageTimer = setTimeout(() => {
        finishPreloader();
      }, 1050);

      // Remove from DOM once the blade wipe completely leaves the screen
      const removeTimer = setTimeout(() => {
        setShouldRender(false);
      }, 1880);

      return () => {
        clearTimeout(triggerPageTimer);
        clearTimeout(removeTimer);
      };
    }, 2100);

    return () => clearTimeout(exitTimer);
  }, [isLoading, finishPreloader]);

  if (!shouldRender) return null;

  return (
    <aside
      role="status"
      aria-label="Cargando experiencia Good-Fella"
      className="fixed inset-0 z-[10000] pointer-events-none select-none overflow-hidden"
    >
      {/* GPU Hardware-Accelerated Ivory Blade Layer */}
      <div
        className={`absolute inset-x-0 top-0 w-full bg-[#e6d4be] gpu-blade-shape ${
          isExiting ? "animate-gpu-blade-exit" : ""
        }`}
        style={{ height: "300vh" }}
      />

      {/* Center Box: 4 Domino Cubes + Typewriter "LOADING" */}
      <div
        className={`fixed inset-0 flex flex-col items-center justify-center transition-opacity duration-150 pointer-events-auto ${
          isExiting ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* The 4 Black Domino Cubes */}
        <div className="flex items-center justify-center gap-1.5 py-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-4 h-4 bg-[#141314] rounded-[1.5px]"
              style={{
                animation: "dominoTilt 1.2s cubic-bezier(0.4, 0, 0.2, 1) infinite",
                animationDelay: `${i * 0.15}s`,
                transformOrigin: "bottom right",
                boxShadow: "0 2px 8px rgba(0, 0, 0, 0.18)",
              }}
            />
          ))}
        </div>

        {/* Monospace Typewriter "LOADING" */}
        <div className="h-6 flex items-center justify-center mt-2.5">
          <span className="font-mono text-[11px] font-bold tracking-[0.3em] text-[#141314] uppercase select-none">
            {displayText}
            <span className="inline-block w-1.5 h-3 ml-0.5 bg-[#141314] animate-pulse align-middle" />
          </span>
        </div>
      </div>
    </aside>
  );
}
