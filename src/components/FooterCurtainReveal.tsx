"use client";

import React, { useEffect, useRef } from "react";

interface FooterCurtainRevealProps {
  children: React.ReactNode;
}

/**
 * Wraps <FooterSection /> with a GPU-composited parallax curtain reveal.
 * Works cleanly at every viewport height (no clipping) and exposes
 * `data-footer-boundary` so Header pushes up 1:1 on contact.
 */
export default function FooterCurtainReveal({ children }: FooterCurtainRevealProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId: number | null = null;

    const updateCurtain = () => {
      rafId = null;
      const wrapper = wrapperRef.current;
      const inner = innerRef.current;
      if (!wrapper || !inner) return;

      const rect = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = Math.min(Math.max((vh - rect.top) / vh, 0), 1);
      const offsetY = (1 - progress) * -32;
      inner.style.transform = `translate3d(0, ${offsetY.toFixed(2)}%, 0)`;
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateCurtain);
      }
    };

    updateCurtain();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      data-footer-boundary
      className="relative z-0 overflow-hidden bg-[#141314]"
    >
      <div
        ref={innerRef}
        className="will-change-transform"
        style={{ transform: "translate3d(0, -32%, 0)" }}
      >
        {children}
      </div>
    </div>
  );
}
