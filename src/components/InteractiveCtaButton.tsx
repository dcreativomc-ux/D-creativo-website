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

  // Array of characters with individual wave color state
  const [chars, setChars] = useState<{ char: string; isWhite: boolean }[]>(() =>
    text.split("").map((c) => ({ char: c, isWhite: false }))
  );

  const largeBoxRef = useRef<HTMLSpanElement | null>(null);
  const [largeBoxWidth, setLargeBoxWidth] = useState(160);

  // Measure large box width
  useEffect(() => {
    if (largeBoxRef.current) {
      setLargeBoxWidth(largeBoxRef.current.offsetWidth);
    }
  }, [text]);

  // Wave of white across the letters on hover
  useEffect(() => {
    if (!isHovered) {
      setChars(text.split("").map((c) => ({ char: c, isWhite: false })));
      setPlusIsWhite(false);
      return;
    }

    const totalChars = text.length;
    let step = 0;
    const waveWidth = 3; // span of characters that are white at any moment
    const totalSteps = totalChars + waveWidth + 2;

    const interval = setInterval(() => {
      step++;

      setChars(
        text.split("").map((originalChar, idx) => {
          if (originalChar === " ") return { char: " ", isWhite: false };

          const inWave = idx >= step - waveWidth && idx <= step;
          if (inWave) {
            // While in the wave, it's white and occasionally scrambles
            const glyph = Math.random() > 0.4 ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : originalChar;
            return { char: glyph, isWhite: true };
          }

          // Once wave has passed (or before it reaches), it is solid black with original character
          return { char: originalChar, isWhite: false };
        })
      );

      // Plus symbol catches the wave near the end
      if (step >= totalChars - 1 && step <= totalSteps) {
        setPlusIsWhite(true);
      } else {
        setPlusIsWhite(false);
      }

      if (step >= totalSteps) {
        clearInterval(interval);
        // All letters are firmly back to black
        setChars(text.split("").map((c) => ({ char: c, isWhite: false })));
        setPlusIsWhite(false);
      }
    }, 28);

    return () => clearInterval(interval);
  }, [isHovered, text]);

  // Slower, elegant, unhurried swap orchestration
  const handleMouseEnter = () => {
    setIsHovered(true);

    // 1. Let the wave of white pass across the letters (~450ms)
    const waveCompleteTimer = setTimeout(() => {
      // 2. Small box begins its calm, visible rotation and scales down (takes 380ms)
      setSmallBoxPhase("hiding");

      const swapTimer = setTimeout(() => {
        // 3. Large box slides smoothly to the right, small box pops in on the left
        setIsSwapped(true);
        setSmallBoxPhase("entering");

        const settledTimer = setTimeout(() => {
          setSmallBoxPhase("visible");
        }, 380);

        return () => clearTimeout(settledTimer);
      }, 360);

      return () => clearTimeout(swapTimer);
    }, 460);

    return () => clearTimeout(waveCompleteTimer);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);

    // Gracefully reverse position
    setSmallBoxPhase("hiding");

    setTimeout(() => {
      setIsSwapped(false);
      setSmallBoxPhase("entering");

      setTimeout(() => {
        setSmallBoxPhase("visible");
      }, 360);
    }, 320);
  };

  const gap = 5;
  const smallBoxWidth = 40;
  const shiftLarge = smallBoxWidth + gap; // +45px
  const shiftSmall = -(largeBoxWidth + gap); // -(width + 5)px

  const buttonInner = (
    <div
      className={`relative inline-flex items-center h-10 select-none cursor-pointer ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Large Box */}
      <span
        ref={largeBoxRef}
        className={`flex items-center h-10 ${variant === "white" ? "w-[180px] justify-center px-3" : "px-5 sm:px-6"} font-mono text-xs font-bold tracking-[0.08em] uppercase ${variant === "white" ? "bg-[#ffffff] text-[#141314]" : "bg-[#e6d4be] text-[#141314]"
          }`}
        style={{
          transform: isSwapped ? `translateX(${shiftLarge}px)` : "translateX(0px)",
          transition: "transform 0.48s cubic-bezier(0.65, 0, 0.35, 1)",
        }}
      >
        {chars.map((item, idx) => (
          <span
            key={idx}
            className="inline-block transition-colors duration-150"
            style={{
              color: item.isWhite
                ? variant === "white"
                  ? "#e6d4be"
                  : "#ffffff"
                : "#141314",
              textShadow: item.isWhite ? "0 0 6px rgba(255, 255, 255, 0.7)" : "none",
            }}
          >
            {item.char === " " ? "\u00A0" : item.char}
          </span>
        ))}
      </span>

      {/* Small Box Gap Spacer */}
      <div style={{ width: `${gap}px` }} />

      {/* Small Box with '+' */}
      <span
        className={`w-10 h-10 flex items-center justify-center text-base font-bold ${variant === "white" ? "bg-[#ffffff] text-[#141314]" : "bg-[#e6d4be] text-[#141314]"
          }`}
        style={{
          transform: isSwapped
            ? `translateX(${shiftSmall}px) ${smallBoxPhase === "hiding"
              ? "scale(0) rotate(90deg)"
              : smallBoxPhase === "entering"
                ? "scale(1.1) rotate(0deg)"
                : "scale(1) rotate(0deg)"
            }`
            : `translateX(0px) ${smallBoxPhase === "hiding"
              ? "scale(0) rotate(-90deg)"
              : smallBoxPhase === "entering"
                ? "scale(1.1) rotate(0deg)"
                : "scale(1) rotate(0deg)"
            }`,
          opacity: smallBoxPhase === "hiding" ? 0 : 1,
          transition:
            smallBoxPhase === "hiding"
              ? "transform 0.36s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.32s ease"
              : smallBoxPhase === "entering"
                ? "transform 0.38s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease"
                : "transform 0.48s cubic-bezier(0.65, 0, 0.35, 1), opacity 0.3s ease",
          color: plusIsWhite
            ? variant === "white"
              ? "#e6d4be"
              : "#ffffff"
            : "#141314",
        }}
      >
        <span
          className="inline-block transition-transform duration-380"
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
    <button type="button" onClick={onClick} className="inline-block bg-transparent border-0 p-0 cursor-pointer">
      {buttonInner}
    </button>
  );
}
