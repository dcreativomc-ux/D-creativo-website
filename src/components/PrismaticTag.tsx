"use client";

import React, { useRef, useState } from "react";

interface PrismaticTagProps {
  label: string;
  index?: number;
  visible?: boolean;
  compact?: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * Architectural 90° tag that transforms into translucent prismatic crystal glass
 * with 3D pointer tilt & rainbow caustic dispersion on hover (desktop) or tap (mobile).
 * 100% GPU-composited (transform + opacity + background-position), zero external deps.
 */
export default function PrismaticTag({
  label,
  index = 0,
  visible = true,
  compact = false,
  onClick,
}: PrismaticTagProps) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const prismRef = useRef<HTMLSpanElement | null>(null);
  const glowRef = useRef<HTMLSpanElement | null>(null);
  const borderRef = useRef<HTMLSpanElement | null>(null);
  const [tapped, setTapped] = useState(false);
  const [hovered, setHovered] = useState(false);

  const isActive = hovered || tapped;

  const updatePrism = (nx: number, ny: number, active: boolean) => {
    const el = cardRef.current;
    const prism = prismRef.current;
    const glow = glowRef.current;
    const border = borderRef.current;
    if (!el) return;

    if (!active) {
      el.style.transform = visible
        ? "perspective(560px) translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg)"
        : "perspective(560px) translate3d(0, 18px, 0)";
      if (prism) prism.style.opacity = "0";
      if (glow) glow.style.opacity = "0";
      if (border) border.style.opacity = "0";
      return;
    }

    const rotY = nx * 13;
    const rotX = -ny * 11;
    el.style.transform = `perspective(560px) translate3d(${(nx * 3).toFixed(1)}px, ${(ny * 3 - 2).toFixed(1)}px, 14px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.03, 1.03, 1.03)`;

    if (prism) {
      const pctX = 50 + nx * 60;
      const pctY = 50 + ny * 40;
      prism.style.opacity = "0.82";
      prism.style.backgroundPosition = `${pctX.toFixed(1)}% ${pctY.toFixed(1)}%`;
    }

    if (glow) {
      const gx = (nx + 1) * 50;
      const gy = (ny + 1) * 50;
      glow.style.opacity = "1";
      glow.style.background = `radial-gradient(circle at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(255,255,255,0.92) 0%, rgba(168,238,255,0.42) 28%, rgba(235,190,255,0.28) 54%, transparent 78%)`;
    }

    if (border) {
      const deg = 118 + nx * 72 + ny * 40;
      border.style.opacity = "1";
      border.style.background = `linear-gradient(${deg.toFixed(0)}deg, rgba(110,226,255,0.95) 0%, rgba(198,154,255,0.92) 30%, rgba(255,168,214,0.92) 58%, rgba(230,212,190,0.95) 82%, rgba(255,255,255,0.98) 100%)`;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    if (!hovered) setHovered(true);
    updatePrism(nx, ny, true);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    if (!tapped) updatePrism(0, 0, false);
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    const next = !tapped;
    setTapped(next);
    if (next) {
      updatePrism(0.45, -0.35, true);
    } else if (!hovered) {
      updatePrism(0, 0, false);
    }
  };

  return (
    <button
      ref={cardRef}
      type="button"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      className={`group relative overflow-hidden rounded-none text-left cursor-pointer select-none will-change-transform transition-[transform,opacity,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        compact ? "px-3 py-2" : "px-4 py-3.5"
      } ${
        isActive
          ? "bg-white/45 backdrop-blur-md shadow-[0_14px_34px_rgba(20,19,20,0.12)]"
          : "bg-[#f4f3ef] border border-black/15 shadow-none"
      }`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible
          ? "perspective(560px) translate3d(0, 0, 0)"
          : "perspective(560px) translate3d(0, 18px, 0)",
        transitionDelay: visible ? `${index * 65}ms` : "0ms",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Prismatic Iridescent Border Frame */}
      <span
        ref={borderRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 p-[1.5px]"
        style={{
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
      />

      {/* Diagonal Translucent Rainbow Crystal Caustic Dispersion */}
      <span
        ref={prismRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
        style={{
          backgroundImage:
            "linear-gradient(120deg, rgba(255,255,255,0.22) 8%, rgba(126,232,255,0.34) 26%, rgba(198,158,255,0.36) 42%, rgba(255,168,216,0.34) 56%, rgba(230,212,190,0.42) 72%, rgba(255,255,255,0.58) 84%, transparent 96%)",
          backgroundSize: "230% 230%",
          backgroundPosition: "50% 50%",
        }}
      />

      {/* Pointer-Tracked Specular Glass Glint */}
      <span
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 mix-blend-overlay"
      />

      {/* Crisp Content Layer */}
      <span
        className={`relative z-10 flex items-center justify-between gap-2 font-mono uppercase text-[#141314] ${
          compact ? "text-[11px] tracking-[0.1em]" : "text-xs tracking-[0.13em]"
        }`}
      >
        <span className="flex items-center gap-2">
          <span
            className={`inline-block font-bold transition-transform duration-300 ${
              isActive ? "rotate-90 text-[#141314]" : "rotate-0 text-[#665a48]"
            }`}
          >
            +
          </span>
          <span className="transition-transform duration-300 group-hover:translate-x-0.5">
            {label}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`text-[10px] transition-all duration-300 ${
            isActive ? "opacity-100 scale-100 text-[#141314]" : "opacity-0 scale-75"
          }`}
        >
          ✦
        </span>
      </span>
    </button>
  );
}
