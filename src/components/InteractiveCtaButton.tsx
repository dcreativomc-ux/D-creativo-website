"use client";

import React, { useState, useEffect, useRef } from "react";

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
  const [isSwapped, setIsSwapped] = useState(false);
  const [smallBoxPhase, setSmallBoxPhase] = useState<"visible" | "hiding" | "entering">("visible");
  const [plusIsWhite, setPlusIsWhite] = useState(false);

  const [chars, setChars] = useState<{ char: string; isWhite: boolean }[]>(() =>
    text.split("").map((c) => ({ char: c, isWhite: false }))
  );

  const largeBoxRef = useRef<HTMLSpanElement | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [largeBoxWidth, setLargeBoxWidth] = useState(160);

  const clearPendingTimers = () => {
    for (const id of timersRef.current) {
      clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    if (largeBoxRef.current) {
      setLargeBoxWidth(largeBoxRef.current.offsetWidth);
    }
  }, [text]);

  useEffect(() => {
    return () => clearPendingTimers();
  }, []);

  // Crisp, fast letter wave on hover
  useEffect(() => {
    if (!isHovered) return;

    const totalChars = text.length;
    let step = 0;
    const waveWidth = 3;
    const totalSteps = totalChars + waveWidth + 1;

    const interval = setInterval(() => {
      step++;

      setChars(
        text.split("").map((originalChar, idx) => {
          if (originalChar === " ") return { char: " ", isWhite: false };

          const inWave = idx >= step - waveWidth && idx <= step;
          if (inWave) {
            const glyph =
              Math.random() > 0.55
                ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
                : originalChar;
            return { char: glyph, isWhite: true };
          }

          return { char: originalChar, isWhite: false };
        })
      );

      setPlusIsWhite(step >= totalChars - 1 && step <= totalSteps);

      if (step >= totalSteps) {
        clearInterval(interval);
        setChars(text.split("").map((c) => ({ char: c, isWhite: false })));
        setPlusIsWhite(false);
      }
    }, 20);

    return () => clearInterval(interval);
  }, [isHovered, text]);

  // Crisp, responsive hover orchestration (instant pill morph + snappy swap, zero sluggish 1s lag!)
  const handleMouseEnter = () => {
    clearPendingTimers();
    setIsHovered(true);

    timersRef.current.push(
      setTimeout(() => {
        setSmallBoxPhase("hiding");

        timersRef.current.push(
          setTimeout(() => {
            setIsSwapped(true);
            setSmallBoxPhase("entering");

            timersRef.current.push(
              setTimeout(() => {
                setSmallBoxPhase("visible");
              }, 240)
            );
          }, 190)
        );
      }, 210)
    );
  };

  const handleMouseLeave = () => {
    clearPendingTimers();
    setIsHovered(false);
    setChars(text.split("").map((c) => ({ char: c, isWhite: false })));
    setPlusIsWhite(false);
    setSmallBoxPhase("hiding");

    timersRef.current.push(
      setTimeout(() => {
        setIsSwapped(false);
        setSmallBoxPhase("entering");

        timersRef.current.push(
          setTimeout(() => {
            setSmallBoxPhase("visible");
          }, 220)
        );
      }, 150)
    );
  };

  const gap = 5;
  const smallBoxWidth = 40;
  const shiftLarge = smallBoxWidth + gap;
  const shiftSmall = -(largeBoxWidth + gap);

  const buttonInner = (
    <div
      className={`relative inline-flex items-center h-10 select-none cursor-pointer ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Large Box — sharp 90° (0px) <-> exact half-height pill (20px) for silky 2-way morph */}
      <span
        ref={largeBoxRef}
        className={`flex items-center h-10 ${
          variant === "white" ? "w-[180px] justify-center px-3" : "px-5 sm:px-6"
        } font-mono text-xs font-bold tracking-[0.08em] uppercase ${
          variant === "white" ? "bg-[#ffffff] text-[#141314]" : "bg-[#e6d4be] text-[#141314]"
        } ${isHovered ? "rounded-[20px]" : "rounded-none"}`}
        style={{
          transform: isSwapped ? `translateX(${shiftLarge}px)` : "translateX(0px)",
          transition:
            "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), border-radius 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {chars.map((item, idx) => (
          <span
            key={idx}
            className="inline-block transition-colors duration-150"
            style={{
              color: item.isWhite
                ? variant === "white"
                  ? "#665a48"
                  : "#ffffff"
                : "#141314",
            }}
          >
            {item.char === " " ? "\u00A0" : item.char}
          </span>
        ))}
      </span>

      {/* Gap Spacer */}
      <div style={{ width: `${gap}px` }} />

      {/* Complementary '+' Box — sharp 90° <-> smooth 20px circle */}
      <span
        className={`w-10 h-10 flex items-center justify-center text-base font-bold ${
          variant === "white" ? "bg-[#ffffff] text-[#141314]" : "bg-[#e6d4be] text-[#141314]"
        } ${isHovered ? "rounded-[20px]" : "rounded-none"}`}
        style={{
          transform: isSwapped
            ? `translateX(${shiftSmall}px) ${
                smallBoxPhase === "hiding"
                  ? "scale(0) rotate(90deg)"
                  : smallBoxPhase === "entering"
                    ? "scale(1.06) rotate(0deg)"
                    : "scale(1) rotate(0deg)"
              }`
            : `translateX(0px) ${
                smallBoxPhase === "hiding"
                  ? "scale(0) rotate(-90deg)"
                  : smallBoxPhase === "entering"
                    ? "scale(1.06) rotate(0deg)"
                    : "scale(1) rotate(0deg)"
              }`,
          opacity: smallBoxPhase === "hiding" ? 0 : 1,
          transition:
            smallBoxPhase === "hiding"
              ? "transform 0.19s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.17s ease, border-radius 0.24s cubic-bezier(0.22, 1, 0.36, 1)"
              : smallBoxPhase === "entering"
                ? "transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease, border-radius 0.24s cubic-bezier(0.22, 1, 0.36, 1)"
                : "transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease, border-radius 0.24s cubic-bezier(0.22, 1, 0.36, 1)",
          color: plusIsWhite
            ? variant === "white"
              ? "#665a48"
              : "#ffffff"
            : "#141314",
        }}
      >
        <span
          className="inline-block transition-transform duration-250"
          style={{
            transform: isHovered ? "rotate(90deg)" : "rotate(0deg)",
          }}
        >
          +
        </span>
      </span>
    </div>
  );

  if (href) {
    return (
      <a href={href} className="inline-block" onClick={onClick}>
        {buttonInner}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-block bg-transparent border-0 p-0 cursor-pointer"
    >
      {buttonInner}
    </button>
  );
}
