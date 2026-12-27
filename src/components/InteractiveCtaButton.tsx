"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";

interface InteractiveCtaButtonProps {
  text: string;
  onClick?: () => void;
  href?: string;
  className?: string;
  variant?: "orange" | "white";
}

const GLYPHS = "!<>-_\\/[]{}—=+*^?#890XYZ";

export default function InteractiveCtaButton({
  text,
  onClick,
  href,
  className = "",
  variant = "orange",
}: InteractiveCtaButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [displayText, setDisplayText] = useState(text);

  // Always stay in sync immediately when `text` changes (e.g. ES <-> EN switch)
  useEffect(() => {
    setDisplayText(text);
  }, [text]);

  // Fast, glitch-free character scramble on hover only
  useEffect(() => {
    if (!isHovered) {
      setDisplayText(text);
      return;
    }

    let step = 0;
    const total = text.length;
    const interval = window.setInterval(() => {
      step += 1;
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " ") return " ";
          if (idx < step - 1) return ch;
          if (idx === step || idx === step - 1) {
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          }
          return ch;
        })
        .join("");

      setDisplayText(next);

      if (step >= total + 1) {
        window.clearInterval(interval);
        setDisplayText(text);
      }
    }, 22);

    return () => {
      window.clearInterval(interval);
    };
  }, [isHovered, text]);

  const isWhite = variant === "white";

  const surfaceClasses = isWhite
    ? "bg-white text-[#141314] hover:bg-[#e6d4be]"
    : "bg-[#e6d4be] text-[#141314] hover:bg-white";

  const badgeClasses = isWhite
    ? "bg-white text-[#141314] group-hover/cta:bg-[#e6d4be]"
    : "bg-[#e6d4be] text-[#141314] group-hover/cta:bg-white";

  const inner = (
    <>
      <span
        className={`inline-flex h-[40px] items-center justify-center px-5 font-mono text-[11px] font-bold tracking-[0.14em] uppercase whitespace-nowrap rounded-none group-hover/cta:rounded-[20px] transition-[border-radius,background-color,color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${surfaceClasses}`}
      >
        {displayText}
      </span>
      <span
        aria-hidden="true"
        className={`grid h-[40px] w-[40px] shrink-0 place-items-center rounded-none group-hover/cta:rounded-[20px] transition-[border-radius,background-color,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${badgeClasses}`}
      >
        <Plus className="h-3.5 w-3.5 stroke-[2.2] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/cta:rotate-90" />
      </span>
    </>
  );

  const wrapperClass = `group/cta inline-flex items-center gap-[3px] select-none cursor-pointer focus:outline-none ${className}`;

  if (href) {
    return (
      <a
        href={href}
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={wrapperClass}
      >
        {inner}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={wrapperClass}
    >
      {inner}
    </button>
  );
}
