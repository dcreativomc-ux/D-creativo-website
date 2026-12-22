"use client";

import React, { useEffect, useRef } from "react";
import AsciiRibbonCanvas from "./AsciiRibbonCanvas";

interface LightFlowCanvasProps {
  children: React.ReactNode;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/**
 * Single continuous light editorial surface (#f4f3ef) wrapping Services + Portfolio
 * so the Thinker ASCII ribbon flows seamlessly behind both sections with zero seam or double background.
 */
export default function LightFlowCanvas({ children }: LightFlowCanvasProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    let rafId = 0;
    let smooth = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const el = wrapRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const total = Math.max(1, el.offsetHeight - vh * 0.25);
      const raw = clamp01((vh * 0.85 - rect.top) / total);

      smooth += (raw - smooth) * 0.14;
      if (Math.abs(raw - smooth) < 0.0005) smooth = raw;
      progressRef.current = smooth;
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      ref={wrapRef}
      data-light-section
      className="relative z-20 bg-[#f4f3ef] overflow-x-clip shadow-[0_28px_70px_rgba(0,0,0,0.48)]"
    >
      {/* Continuous full-height Thinker ASCII ribbon connecting Services -> Portfolio */}
      <AsciiRibbonCanvas progressRef={progressRef} theme="light" className="z-0" />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
