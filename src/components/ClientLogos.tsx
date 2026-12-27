"use client";

import Image from "next/image";
import React from "react";

const allLogos = [
  { src: "/barcelo.svg", alt: "Barceló", scale: "scale-100" },
  { src: "/cemex.svg", alt: "CEMEX", scale: "scale-100" },
  { src: "/honda.svg", alt: "Honda", scale: "scale-100" },
  { src: "/circa.svg", alt: "Circa", scale: "scale-[0.84]" },
  { src: "/gurrion-com.svg", alt: "Gurrion", scale: "scale-115" },
  { src: "/ucsa.svg", alt: "UCSA", scale: "scale-[0.88]" },
];

export default function ClientLogos({ className = "" }: { className?: string }) {
  return (
    <div
      className={`grid w-full max-w-[360px] sm:max-w-[780px] grid-cols-3 sm:grid-cols-6 items-center justify-items-center gap-x-5 gap-y-4 sm:gap-x-8 select-none ${className}`}
      aria-label="Clientes seleccionados"
    >
      {allLogos.map((logo) => (
        <div
          key={logo.src}
          className="relative h-6 w-full max-w-[96px] sm:h-8 sm:max-w-[116px] opacity-75"
        >
          <Image
            src={logo.src}
            alt={logo.alt}
            fill
            sizes="(min-width: 640px) 116px, 28vw"
            className={`object-contain brightness-0 invert ${logo.scale}`}
          />
        </div>
      ))}
    </div>
  );
}
