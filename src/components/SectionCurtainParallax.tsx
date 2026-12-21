"use client";

import React, { useEffect, useRef } from "react";

interface SectionCurtainParallaxProps {
  children: React.ReactNode;
}

/**
 * Adds subtle downward depth parallax as a contrasting section scrolls up
 * over the wrapped section (GPU-composited transform, zero re-renders).
 */
export default function SectionCurtainParallax({
  children,
}: SectionCurtainParallaxProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const wrapper = wrapperRef.current;
      const inner = innerRef.current;
      if (!wrapper || !inner) return;

      const rect = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 while bottom of section is still below viewport bottom,
      // 1 once the section has completely scrolled past the top.
      const exitProgress = Math.min(
        Math.max((vh - rect.bottom) / vh, 0),
        1
      );
      const offsetY = exitProgress * 18;
      inner.style.transform = `translate3d(0, ${offsetY.toFixed(2)}%, 0)`;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="relative z-0 overflow-hidden bg-[#141314]">
      <div
        ref={innerRef}
        className="will-change-transform"
        style={{ transform: "translate3d(0, 0%, 0)" }}
      >
        {children}
      </div>
    </div>
  );
}
