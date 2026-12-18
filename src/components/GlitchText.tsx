"use client";

import React, { useEffect, useState } from "react";

interface GlitchTextProps {
  text: string;
  active: boolean;
  className?: string;
  stepMs?: number;
  waveColorClass?: string;
}

/**
 * Renders text that sweeps a clean color wave across its characters when
 * `active` becomes true and settles back to the base text color.
 */
export default function GlitchText({
  text,
  active,
  className = "",
  stepMs = 28,
  waveColorClass = "text-[#e6d4be]",
}: GlitchTextProps) {
  const [waveStep, setWaveStep] = useState<number | null>(null);

  useEffect(() => {
    if (!active) {
      setWaveStep(null);
      return;
    }

    const totalChars = text.length;
    const waveWidth = 3;
    const totalSteps = totalChars + waveWidth + 2;
    let step = 0;

    const interval = setInterval(() => {
      step++;
      setWaveStep(step);

      if (step >= totalSteps) {
        clearInterval(interval);
        setWaveStep(null);
      }
    }, stepMs);

    return () => {
      clearInterval(interval);
      setWaveStep(null);
    };
  }, [active, text, stepMs]);

  return (
    <span className={className}>
      {text.split("").map((char, idx) => {
        if (char === " ") return <span key={idx}> </span>;
        const inWave =
          waveStep !== null && idx >= waveStep - 3 && idx <= waveStep;
        return (
          <span
            key={idx}
            className={`transition-colors duration-150 ${
              inWave ? waveColorClass : ""
            }`}
          >
            {char}
          </span>
        );
      })}
    </span>
  );
}
