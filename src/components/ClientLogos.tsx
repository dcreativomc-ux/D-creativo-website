"use client";

import Image from "next/image";
import React, { useEffect, useState } from "react";

const logoGroups = [
  [
    { src: "/barcelo.svg", alt: "Barceló", scale: "scale-100" },
    { src: "/cemex.svg", alt: "CEMEX", scale: "scale-100" },
    { src: "/honda.svg", alt: "Honda", scale: "scale-100" },
  ],
  [
    { src: "/circa.svg", alt: "Circa", scale: "scale-[0.84]" },
    { src: "/gurrion-com.svg", alt: "Gurrion", scale: "scale-125" },
    { src: "/ucsa.svg", alt: "Gurrion", scale: "scale-[0.87]" }
  ],
];

export default function ClientLogos({ className = "" }: { className?: string }) {
  const [activeGroup, setActiveGroup] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveGroup((group) => (group + 1) % logoGroups.length);
    }, 4500);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div
      className={`relative h-8 w-full max-w-[520px] select-none sm:h-10 ${className}`}
      aria-label="Clientes seleccionados"
    >
      {logoGroups.map((logos, groupIndex) => (
        <div
          key={groupIndex}
          className={`absolute inset-0 flex items-center gap-3 sm:gap-10 transition-all duration-700 ease-out ${activeGroup === groupIndex
            ? "translate-y-0 opacity-70"
            : "pointer-events-none translate-y-2 opacity-0"
            }`}
          aria-hidden={activeGroup !== groupIndex}
        >
          {logos.map((logo) => (
            <div key={logo.src} className="relative h-6 w-[calc((100vw-88px)/3)] sm:h-9 sm:w-[140px]">
              <Image
                src={logo.src}
                alt={logo.alt}
                fill
                sizes="(min-width: 640px) 140px, 28vw"
                className={`object-contain brightness-0 invert ${logo.scale}`}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
