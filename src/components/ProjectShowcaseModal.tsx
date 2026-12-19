"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { X, Check } from "lucide-react";
import type { GalleryItem } from "@/components/ui/perspective-gallery";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";

interface ProjectShowcaseModalProps {
  item: GalleryItem | null;
  onClose: () => void;
  onQuote: () => void;
}

const DEFAULT_PALETTE = [
  { hex: "#141314", name: "Obsidiana" },
  { hex: "#e6d4be", name: "Marfil" },
  { hex: "#f4f3ef", name: "Editorial" },
  { hex: "#525152", name: "Grafito" },
];

export default function ProjectShowcaseModal({
  item,
  onClose,
  onQuote,
}: ProjectShowcaseModalProps) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  useEffect(() => {
    setActiveImageIdx(0);
    setCopiedHex(null);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  const images =
    item.gallery && item.gallery.length > 0
      ? item.gallery
      : [item.image, "/projects/1.webp", "/projects/2.webp", "/projects/3.webp"].filter(
          (src, idx, arr) => arr.indexOf(src) === idx
        );
  const palette = item.palette && item.palette.length > 0 ? item.palette : DEFAULT_PALETTE;
  const scope = item.scope ?? [
    "Dirección creativa y concepto",
    "Sistema visual y aplicaciones",
    "Producción y entrega final",
  ];

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6 md:p-8"
    >
      {/* Dim backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-[#141314]/82 backdrop-blur-[3px]"
      />

      {/* Sharp 90-degree editorial modal sheet */}
      <div className="relative z-10 w-full max-w-5xl max-h-[calc(100svh-3rem)] overflow-y-auto bg-[#f4f3ef] text-[#141314] border border-black/15 shadow-[0_32px_90px_rgba(0,0,0,0.55)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {/* Top bar */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-black/10 bg-[#f4f3ef]/95 backdrop-blur-sm px-6 py-4">
          <div className="flex items-center gap-3">
            {item.tag && (
              <span className="bg-[#141314] px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.16em] text-[#e6d4be] uppercase">
                {item.tag}
              </span>
            )}
            <span className="font-mono text-[11px] tracking-[0.14em] text-[#525152] uppercase">
              {item.subtitle}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar proyecto"
            className="grid size-9 place-items-center border border-black/15 bg-white text-[#141314] hover:bg-[#141314] hover:text-[#e6d4be] transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-0">
          {/* Left: Interactive Gallery */}
          <div className="p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-black/10 bg-white">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#141314]">
              <Image
                src={images[activeImageIdx] || item.image}
                alt={item.title}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                priority
              />
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2.5">
                {images.slice(0, 4).map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative aspect-[4/3] overflow-hidden border transition-opacity cursor-pointer ${
                      activeImageIdx === idx
                        ? "border-[#141314] opacity-100"
                        : "border-black/15 opacity-55 hover:opacity-90"
                    }`}
                  >
                    <Image src={src} alt="" fill sizes="120px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Case Details, Rationale & Color Palette */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-7">
            <div className="space-y-6">
              <div>
                <h2 className="font-[family-name:var(--font-dm-serif-display)] text-3xl sm:text-4xl font-normal tracking-[-0.02em] leading-[1.05] text-[#141314] uppercase">
                  {item.title}
                </h2>
                <p className="mt-3 font-sans text-sm sm:text-base text-[#3a393a] leading-relaxed">
                  {item.description ||
                    "Resumen provisional del proyecto. Aquí irá el contexto real, reto y resultado obtenido con el cliente."}
                </p>
              </div>

              {/* Rationale (Por qué) */}
              <div className="border-t border-black/10 pt-5">
                <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-2">
                  Enfoque / Por qué
                </p>
                <p className="font-sans text-sm text-[#3a393a] leading-relaxed">
                  {item.rationale ||
                    "Se priorizó una dirección visual sobria y reconocible para destacar la marca frente a su competencia sin saturar al usuario."}
                </p>
              </div>

              {/* Scope (Qué se hizo) */}
              <div className="border-t border-black/10 pt-5">
                <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-2.5">
                  Qué se hizo
                </p>
                <ul className="space-y-1.5 font-sans text-sm text-[#141314]">
                  {scope.map((line) => (
                    <li
                      key={line}
                      className="before:mr-2 before:font-mono before:text-[#141314] before:content-['■']"
                    >
                      {line}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Color Palette */}
              <div className="border-t border-black/10 pt-5">
                <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-3">
                  Paleta de colores
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {palette.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => handleCopyHex(swatch.hex)}
                      className="group border border-black/15 bg-white text-left cursor-pointer"
                      title={`Copiar ${swatch.hex}`}
                    >
                      <span
                        className="block h-10 w-full border-b border-black/10"
                        style={{ backgroundColor: swatch.hex }}
                      />
                      <span className="flex items-center justify-between gap-1 px-2 py-1.5 font-mono text-[10px] text-[#141314] uppercase">
                        <span>{swatch.hex}</span>
                        {copiedHex === swatch.hex && <Check className="size-3 text-[#141314]" />}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-black/10 flex items-center justify-between gap-4">
              <InteractiveCtaButton
                text="COTIZAR PROYECTO"
                onClick={() => {
                  onClose();
                  onQuote();
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
