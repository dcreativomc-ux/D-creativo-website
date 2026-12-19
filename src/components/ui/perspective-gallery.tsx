"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type GallerySwatch = {
  hex: string;
  name: string;
};

export type GalleryItem = {
  title: string;
  subtitle: string;
  image: string;
  tag?: string;
  description?: string;
  rationale?: string;
  scope?: string[];
  palette?: GallerySwatch[];
  gallery?: string[];
};

const defaults: GalleryItem[] = [
  { title: "Identidad Visual", subtitle: "Sistema de marca y aplicaciones", image: "/projects/1.webp", tag: "BRANDING" },
  { title: "Catálogo Editorial", subtitle: "Dirección tipográfica e impreso", image: "/projects/2.webp", tag: "EDITORIAL" },
  { title: "Producción en Set", subtitle: "Fotografía y video comercial", image: "/projects/3.webp", tag: "AUDIOVISUAL" },
  { title: "Arquitectura Web", subtitle: "Experiencia digital a medida", image: "/projects/4.webp", tag: "WEB" },
  { title: "Campaña Digital", subtitle: "Estrategia y pauta segmentada", image: "/projects/5.webp", tag: "DIGITAL" },
  { title: "Dirección de Arte", subtitle: "Fotografía de concepto", image: "/projects/project-1.jpg", tag: "ARTE" },
];

export function PerspectiveGallery({
  title = "Proyectos destacados.",
  description = "Haz clic en una pieza para centrarla y vuelve a hacer clic para ver el proyecto.",
  items = defaults,
  onSelectItem,
  className,
}: {
  title?: string;
  description?: string;
  items?: GalleryItem[];
  onSelectItem?: (item: GalleryItem) => void;
  className?: string;
}) {
  const [active, setActive] = useState(Math.floor(items.length / 2));
  const stage = useRef<HTMLDivElement>(null);
  const pos = useRef(active);
  const target = useRef(active);
  const cards = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    target.current = active;
  }, [active]);

  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const loop = () => {
      pos.current += (target.current - pos.current) * (reduce ? 1 : 0.1);
      const w = Math.min(310, (stage.current?.clientWidth ?? 900) * 0.44);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = i - pos.current;
        const a = Math.min(Math.abs(d), 3);
        el.style.transform = `translate3d(${d * w * 0.78}px,0,${-a * 115}px) rotateY(${Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 34}deg) scale(${1 - a * 0.04})`;
        el.style.opacity = String(1 - Math.min(a / 3.4, 0.85));
        el.style.zIndex = String(100 - Math.round(a * 10));
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [items.length]);

  const clamp = (n: number) => Math.max(0, Math.min(items.length - 1, n));

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") setActive((a) => clamp(a + 1));
        if (e.key === "ArrowLeft") setActive((a) => clamp(a - 1));
      }}
      className={cn(
        "relative flex min-h-[560px] w-full flex-col items-center justify-center overflow-hidden bg-[#f4f3ef] px-5 sm:px-8 py-16 sm:py-20 text-[#141314] outline-none",
        className
      )}
    >
      <div className="max-w-2xl text-center">
        <p className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-3">
          GALERÍA INTERACTIVA
        </p>
        <h2 className="font-[family-name:var(--font-dm-serif-display)] text-balance text-3xl sm:text-5xl font-normal tracking-[-0.02em] leading-[1.08] uppercase">
          {title}
        </h2>
        <p className="mt-3 font-sans text-sm text-[#525152]">{description}</p>
      </div>

      <div
        ref={stage}
        className="relative mt-12 h-[330px] sm:h-[380px] w-full max-w-5xl [perspective:1400px] [transform-style:preserve-3d]"
      >
        {items.map((it, i) => {
          const isCurrent = i === active;
          return (
            <div
              key={`${it.title}-${i}`}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className="absolute left-1/2 top-0 h-full w-[min(17.5rem,56vw)] -ml-[min(8.75rem,28vw)] will-change-transform"
            >
              <button
                type="button"
                aria-label={`${it.title}, ${it.subtitle}`}
                aria-current={isCurrent}
                onClick={() => {
                  if (isCurrent && onSelectItem) {
                    onSelectItem(it);
                  } else {
                    setActive(i);
                  }
                }}
                className="group relative block size-full overflow-hidden rounded-none border border-[#141314]/15 bg-[#141314] text-left shadow-[0_24px_50px_rgba(0,0,0,0.2)] outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-[#141314] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f3ef]"
              >
                <Image
                  src={it.image}
                  alt={it.title}
                  fill
                  sizes="(max-width: 640px) 56vw, 280px"
                  className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#141314]/90 via-[#141314]/20 to-transparent"
                />
                {it.tag && (
                  <span className="absolute top-3.5 left-3.5 bg-[#141314]/90 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.16em] text-[#e6d4be] uppercase">
                    {it.tag}
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 p-5 pt-12 text-white">
                  <span className="block font-sans text-lg font-bold tracking-tight uppercase">
                    {it.title}
                  </span>
                  <span className="block mt-0.5 font-mono text-[11px] tracking-[0.08em] text-[#e6d4be]/85 uppercase">
                    {it.subtitle}
                  </span>
                  {isCurrent && onSelectItem && (
                    <span className="mt-2.5 inline-block border-b border-white/70 pb-0.5 font-mono text-[10px] tracking-[0.16em] text-white uppercase">
                      Ver proyecto +
                    </span>
                  )}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex items-center gap-3">
        <button
          type="button"
          aria-label="Anterior"
          onClick={() => setActive((a) => clamp(a - 1))}
          disabled={active === 0}
          className="grid size-10 place-items-center rounded-none border border-black/20 bg-white text-[#141314] outline-none transition-colors hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="size-4" />
        </button>
        <p
          className="w-16 text-center font-mono text-xs tracking-[0.16em] tabular-nums text-[#141314]"
          aria-live="polite"
        >
          0{active + 1} / 0{items.length}
        </p>
        <button
          type="button"
          aria-label="Siguiente"
          onClick={() => setActive((a) => clamp(a + 1))}
          disabled={active === items.length - 1}
          className="grid size-10 place-items-center rounded-none border border-black/20 bg-white text-[#141314] outline-none transition-colors hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </section>
  );
}
