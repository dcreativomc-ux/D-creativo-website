"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import InteractiveCtaButton from "@/components/InteractiveCtaButton";
import PageCurlLightbox from "@/components/PageCurlLightbox";
import { useLanguage } from "@/context/LanguageContext";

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

const DEFAULT_PALETTE: GallerySwatch[] = [
  { hex: "#141314", name: "Obsidiana" },
  { hex: "#e6d4be", name: "Marfil" },
  { hex: "#f4f3ef", name: "Editorial" },
  { hex: "#525152", name: "Grafito" },
];

const defaults: GalleryItem[] = [
  { title: "Identidad Visual", subtitle: "Sistema de marca y aplicaciones", image: "/projects/1.webp", tag: "BRANDING" },
  { title: "Catálogo Editorial", subtitle: "Dirección tipográfica e impreso", image: "/projects/2.webp", tag: "EDITORIAL" },
  { title: "Producción en Set", subtitle: "Fotografía y video comercial", image: "/projects/3.webp", tag: "AUDIOVISUAL" },
  { title: "Arquitectura Web", subtitle: "Experiencia digital a medida", image: "/projects/4.webp", tag: "WEB" },
  { title: "Campaña Digital", subtitle: "Estrategia y pauta segmentada", image: "/projects/5.webp", tag: "DIGITAL" },
  { title: "Dirección de Arte", subtitle: "Fotografía de concepto", image: "/projects/project-1.jpg", tag: "ARTE" },
];

type SpringVal = { v: number; vel: number };
type CardSpring = {
  x: SpringVal;
  y: SpringVal;
  z: SpringVal;
  rotY: SpringVal;
  rotZ: SpringVal;
  scale: SpringVal;
  opacity: number;
};

const CARD_W = 280;
const CARD_H = 360;

const THINKER_GLYPHS = ["❖", "✦", "✱", "✧", "⚹", "◇", "•", "+"];

/** Returns true ONLY for very bright swatches (like #f4f3ef or #ffffff) that would disappear on a light background */
function isVeryLightHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 195;
}

/** Color swatch whose solid fill breaks into densely packed Thinker/Hands ASCII particles (interactive only, no copy) */
function AsciiColorSwatch({ swatch }: { swatch: GallerySwatch }) {
  const [active, setActive] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: -1000, y: -1000 });
  const needsDarkBackdrop = isVeryLightHex(swatch.hex);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Ultra-dense edge-to-edge packing so there are zero empty gaps
    const cell = 3.8;
    const cols = Math.ceil(width / cell) + 2;
    const rows = Math.ceil(height / cell) + 2;

    type Particle = {
      ox: number;
      oy: number;
      x: number;
      y: number;
      char: string;
      phase: number;
      alpha: number;
    };

    const particles: Particle[] = [];
    for (let r = -1; r < rows - 1; r++) {
      for (let c = -1; c < cols - 1; c++) {
        const ox = c * cell + cell * 0.5;
        const oy = r * cell + cell * 0.5;
        particles.push({
          ox,
          oy,
          x: ox,
          y: oy,
          char: THINKER_GLYPHS[(Math.abs(r) * 7 + Math.abs(c) * 13) % THINKER_GLYPHS.length],
          phase: (r * 0.55 + c * 0.4) % (Math.PI * 2),
          alpha: 0.85 + (((Math.abs(r) * 11 + Math.abs(c) * 17) % 10) / 10) * 0.15,
        });
      }
    }

    let raf = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      const t = (now - startTime) * 0.0028;
      const scrollDrift = (window.scrollY % 240) * 0.05;
      const mx = pointerRef.current.x;
      const my = pointerRef.current.y;

      ctx.clearRect(0, 0, width, height);
      ctx.font = "900 7.5px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = swatch.hex;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const waveX = Math.sin(t + p.phase) * 1.1;
        const waveY = Math.cos(t * 0.95 + p.phase + scrollDrift) * 1.1;

        let targetX = p.ox + waveX;
        let targetY = p.oy + waveY;

        // Smooth ripple repulsion around cursor just like AsciiCanvas
        const dx = p.ox - mx;
        const dy = p.oy - my;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 26) {
          const push = (1 - dist / 26) * 6.0;
          targetX += (dx / dist) * push;
          targetY += (dy / dist) * push;
        }

        p.x += (targetX - p.x) * 0.22;
        p.y += (targetY - p.y) * 0.22;

        if (Math.sin(t * 2.1 + p.phase * 2.7) > 0.94) {
          p.char = THINKER_GLYPHS[(Math.floor(t * 5) + i) % THINKER_GLYPHS.length];
        }

        ctx.globalAlpha = p.alpha;
        ctx.fillText(p.char, p.x, p.y);
      }

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [active, swatch.hex]);

  const handleTap = () => {
    setActive(true);
    setTimeout(() => setActive(false), 1800);
  };

  return (
    <button
      type="button"
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => {
        setActive(false);
        pointerRef.current = { x: -1000, y: -1000 };
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
      }}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      onClick={handleTap}
      className="group border border-black/15 bg-transparent text-left cursor-pointer overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-[#141314]"
    >
      <span
        className="relative block h-11 w-full overflow-hidden"
        style={{ backgroundColor: needsDarkBackdrop ? "#141314" : "transparent" }}
      >
        {/* Solid color block */}
        <span
          className={cn(
            "absolute inset-0 transition-opacity duration-200 ease-out",
            active ? "opacity-0" : "opacity-100"
          )}
          style={{ backgroundColor: swatch.hex }}
        />
        {/* Ultra-dense Thinker/Hands ASCII particles replacing the color block */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={cn(
            "absolute inset-0 block size-full transition-opacity duration-200 ease-out",
            active ? "opacity-100" : "opacity-0"
          )}
        />
      </span>
      <span className="flex items-center justify-between gap-1 px-2 py-1 font-mono text-[10px] text-[#141314] bg-white uppercase">
        <span>{swatch.hex}</span>
      </span>
    </button>
  );
}

export function PerspectiveGallery({
  eyebrow,
  title = "Proyectos destacados.",
  description = "Haz clic en una pieza para centrarla y vuelve a hacer clic para ver el proyecto.",
  actionLabel,
  lightboxOnly = false,
  items = defaults,
  onSelectItem,
  onQuote,
  className,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  actionLabel?: string;
  lightboxOnly?: boolean;
  items?: GalleryItem[];
  onSelectItem?: (item: GalleryItem) => void;
  onQuote?: () => void;
  className?: string;
}) {
  const [active, setActive] = useState(Math.floor(items.length / 2));
  const { lang } = useLanguage();
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isContracting, setIsContracting] = useState(false);
  const [mobileFlipDir, setMobileFlipDir] = useState<1 | -1>(1);
  const [mobileTrackIdx, setMobileTrackIdx] = useState(Math.floor(items.length / 2) + 1);
  const [mobileTrackAnimating, setMobileTrackAnimating] = useState(true);
  const [swapKey, setSwapKey] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const sectionRef = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const expandedFrameRef = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const springs = useRef<CardSpring[]>([]);
  const pos = useRef(active);
  const target = useRef(active);
  const expandedRef = useRef<number | null>(expandedIdx);
  const hoveredRef = useRef<number | null>(hoveredIdx);
  const touchStartXRef = useRef<number | null>(null);
  const modeChangedAt = useRef<number>(0);
  const switchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isExpanded = expandedIdx !== null;
  const currentItem = isExpanded ? items[expandedIdx] : null;

  useEffect(() => {
    target.current = active;
  }, [active]);

  useEffect(() => {
    if (expandedRef.current !== expandedIdx) {
      modeChangedAt.current = performance.now();
    }
    expandedRef.current = expandedIdx;
    if (expandedIdx !== null) {
      setActiveImageIdx(0);
      setCopiedHex(null);
    }
  }, [expandedIdx]);

  useEffect(() => {
    hoveredRef.current = hoveredIdx;
  }, [hoveredIdx]);

  // Cleanup swap timer on unmount
  useEffect(() => {
    return () => {
      if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    };
  }, []);

  // Escape closes lightbox first, otherwise closes expanded view
  useEffect(() => {
    if (!isExpanded && !isLightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isLightboxOpen) {
          setIsLightboxOpen(false);
          return;
        }
        if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
        setIsContracting(false);
        setExpandedIdx(null);
        setHoveredIdx(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isExpanded, isLightboxOpen]);

  // Single unified 60fps damped spring physics loop with staggered pop on arrival
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stepSpring = (s: SpringVal, dst: number, k: number, d: number) => {
      if (reduce) {
        s.v = dst;
        s.vel = 0;
        return;
      }
      const force = (dst - s.v) * k;
      s.vel = (s.vel + force) * d;
      s.v += s.vel;
    };

    const makeS = (v: number): SpringVal => ({ v, vel: 0 });
    springs.current = items.map((_, i) => {
      const d = i - pos.current;
      const a = Math.min(Math.abs(d), 3);
      return {
        x: makeS(d * 220),
        y: makeS(0),
        z: makeS(-a * 115),
        rotY: makeS(Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 34),
        rotZ: makeS(0),
        scale: makeS(1 - a * 0.04),
        opacity: 1 - Math.min(a / 3.4, 0.85),
      };
    });

    let raf = 0;
    const loop = (now: number) => {
      const stageEl = stage.current;
      const stageW = stageEl?.clientWidth ?? 1200;
      const stageH = stageEl?.clientHeight ?? 600;
      const isDesktop = window.innerWidth >= 1024;
      const exp = expandedRef.current;
      const hov = hoveredRef.current;
      const elapsed = now - modeChangedAt.current;

      if (exp === null) {
        // Calm, noticeable, elegant glide between carousel cards
        pos.current += (target.current - pos.current) * (reduce ? 1 : 0.055);
      }

      const carouselW = Math.min(310, stageW * 0.44);
      const dockCount = Math.max(1, items.length - 1);

      // Larger, non-overlapping dock cards nicely spaced across the taller stage
      const dockScale = Math.min(0.38, (stageH - 44) / (dockCount * CARD_H * 1.13));
      const dockVisualH = CARD_H * dockScale;
      const dockGap = 16;
      const totalDockH = dockCount * dockVisualH + Math.max(0, dockCount - 1) * dockGap;
      const dockStartY = -totalDockH / 2 + dockVisualH / 2;
      const dockLeftX = -stageW / 2 + 96;

      let dockSlot = 0;

      items.forEach((_, i) => {
        const el = cards.current[i];
        if (!el) return;
        const s = springs.current[i];
        if (!s) return;

        let tx = 0;
        let ty = 0;
        let tz = 0;
        let trY = 0;
        let trZ = 0;
        let ts = 1;
        let to = 1;
        let zIndex = 20;
        let k = 0.085; // calmer, more graceful stiffness
        let d = 0.80; // smooth damped settle

        // Gentle stagger delay so each card sweeps into its slot sequentially
        const staggerMs = exp !== null ? i * 55 : i * 45;
        const isWaitingStagger = elapsed < staggerMs && modeChangedAt.current > 0;

        if (exp !== null && isDesktop) {
          if (i === exp) {
            // Keep completely hidden underneath with zero ghost transparency over the detail panel
            tx = -stageW / 2 + 225;
            ty = 0;
            tz = -40;
            trY = 0;
            trZ = 0;
            ts = 0.85;
            to = 0;
            zIndex = 0;
            s.opacity = 0;
            k = 0.14;
            d = 0.82;
          } else {
            const slot = dockSlot++;
            const t = dockCount > 1 ? (slot / (dockCount - 1)) * 2 - 1 : 0;
            // Pronounced C-curve (media luna)
            const curveX = t * t * 38;
            const isHovered = hov === i;

            tx = dockLeftX + curveX + (isHovered ? 64 : 0);
            ty = dockStartY + slot * (dockVisualH + dockGap);
            tz = isHovered ? 120 : 12;
            trY = isHovered ? 4 : 22 + Math.abs(t) * 6;
            trZ = isHovered ? 0 : t * -6;
            // Much bigger on hover so title & subtitle read razor sharp!
            ts = isHovered ? Math.min(0.76, dockScale * 2.02) : dockScale;
            to = 1;
            zIndex = isHovered ? 95 : 40 + (dockCount - Math.round(Math.abs(t) * 4));
            k = isHovered ? 0.14 : 0.085;
            d = isHovered ? 0.78 : 0.79;
          }
        } else {
          // Centered 3D perspective carousel with smooth scroll-linked convergence entrance
          const rect = sectionRef.current?.getBoundingClientRect();
          const vh = window.innerHeight || 900;
          // 0 when section is just entering the bottom, 1 when it's fully centered in view
          const rawScroll = rect ? (vh * 1.0 - rect.top) / (vh * 0.92) : 1;
          const clampedScroll = Math.max(0, Math.min(1, rawScroll));
          const easedScroll = 1 - Math.pow(1 - clampedScroll, 2.2);
          const scrollSpread = 1 + (1 - easedScroll) * 0.85;
          const scrollDrop = (1 - easedScroll) * 68;
          const scrollAngleBoost = 1 + (1 - easedScroll) * 0.38;

          const diff = i - pos.current;
          const a = Math.min(Math.abs(diff), 3);
          const isCarouselHovered = hov === i;
          tx = diff * carouselW * 0.78 * scrollSpread;
          ty = scrollDrop * (0.45 + a * 0.28) + (isCarouselHovered ? -14 : 0);
          tz = -a * 115 - (1 - easedScroll) * 90 + (isCarouselHovered ? 42 : 0);
          trY = Math.max(-1, Math.min(1, -diff)) * Math.min(a, 1.4) * 34 * scrollAngleBoost * (isCarouselHovered ? 0.55 : 1);
          trZ = diff * (1 - easedScroll) * -4.5;
          ts = (1 - a * 0.04) * (0.88 + easedScroll * 0.12) * (isCarouselHovered ? 1.06 : 1);
          to = exp !== null && !isDesktop
            ? 0
            : isCarouselHovered
              ? 1
              : (1 - Math.min(a / 3.4, 0.85)) * (0.3 + easedScroll * 0.7);
          zIndex = isCarouselHovered ? 110 : 100 - Math.round(a * 10);
          k = isCarouselHovered ? 0.1 : 0.06;
          d = 0.84;
        }

        if (!isWaitingStagger) {
          stepSpring(s.x, tx, k, d);
          stepSpring(s.y, ty, k, d);
          stepSpring(s.z, tz, k, d);
          stepSpring(s.rotY, trY, k, d);
          stepSpring(s.rotZ, trZ, k, d);
          stepSpring(s.scale, ts, k, d);
          s.opacity += (to - s.opacity) * (reduce ? 1 : exp !== null && i === exp ? 0.18 : 0.12);
        }

        el.style.transform = `translate3d(${s.x.v}px, ${s.y.v}px, ${s.z.v}px) rotateY(${s.rotY.v}deg) rotateZ(${s.rotZ.v}deg) scale(${Math.max(0.1, s.scale.v)})`;
        el.style.opacity = String(s.opacity);
        el.style.zIndex = String(zIndex);
      });

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [items.length]);

  // Infinite wrap-around so users never hit a dead end
  const wrap = (n: number) => ((n % items.length) + items.length) % items.length;

  const extendedItems = [items[items.length - 1], ...items, items[0]];

  const choreographedSwap = (nextIdx: number, dir: 1 | -1 = 1, rawTrackTarget?: number) => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    setHoveredIdx(null);
    setMobileFlipDir(dir);
    const isMobile = typeof window !== "undefined" && window.innerWidth < 1024;
    if (isMobile) {
      // Seamless infinite horizontal sliding track with cloned bookends
      setIsContracting(false);
      setMobileTrackAnimating(true);
      setMobileTrackIdx(rawTrackTarget ?? nextIdx + 1);
      setActive(nextIdx);
      setExpandedIdx(nextIdx);
      setSwapKey((k) => k + 1);
      expandedFrameRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setIsContracting(true);
    // Desktop: 460ms Stage Manager fold
    switchTimerRef.current = setTimeout(() => {
      setActive(nextIdx);
      setExpandedIdx(nextIdx);
      setSwapKey((k) => k + 1);
      setIsContracting(false);
    }, 460);
  };

  const goToIndex = (next: number) => {
    const wrapped = wrap(next);
    if (wrapped === active) return;
    const dir: 1 | -1 = next > active ? 1 : -1;
    if (isExpanded) {
      let rawTarget = wrapped + 1;
      if (active === items.length - 1 && next === items.length) {
        rawTarget = items.length + 1; // slide forward into clone of 01
      } else if (active === 0 && next === -1) {
        rawTarget = 0; // slide backward into clone of last
      }
      choreographedSwap(wrapped, dir, rawTarget);
    } else {
      setActive(wrapped);
      setMobileTrackIdx(wrapped + 1);
    }
  };

  const handleMobileTrackTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (mobileTrackIdx === 0) {
      setMobileTrackAnimating(false);
      setMobileTrackIdx(items.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setMobileTrackAnimating(true));
      });
    } else if (mobileTrackIdx === items.length + 1) {
      setMobileTrackAnimating(false);
      setMobileTrackIdx(1);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setMobileTrackAnimating(true));
      });
    }
  };

  const handleCardClick = (i: number) => {
    if (isExpanded) {
      if (i === expandedIdx) {
        if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
        setIsContracting(false);
        setExpandedIdx(null);
        setHoveredIdx(null);
      } else {
        choreographedSwap(i, i > expandedIdx ? 1 : -1);
      }
      return;
    }

    if (i === active) {
      onSelectItem?.(items[i]);
      if (lightboxOnly) return;
      setIsContracting(false);
      setMobileTrackAnimating(false);
      setMobileTrackIdx(i + 1);
      setExpandedIdx(i);
      setSwapKey((k) => k + 1);
      if (typeof window !== "undefined" && window.innerWidth < 1024) {
        setTimeout(() => {
          expandedFrameRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
      }
    } else {
      setActive(i);
      setMobileTrackIdx(i + 1);
    }
  };

  const handleCloseExpanded = () => {
    if (switchTimerRef.current) clearTimeout(switchTimerRef.current);
    setIsContracting(false);
    setExpandedIdx(null);
    setHoveredIdx(null);
  };

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1200);
  };

  const activeImages =
    currentItem?.gallery && currentItem.gallery.length > 0
      ? currentItem.gallery
      : currentItem
        ? [currentItem.image, "/projects/1.webp", "/projects/2.webp", "/projects/3.webp"].filter(
            (src, idx, arr) => arr.indexOf(src) === idx
          )
        : [];
  const activePalette =
    currentItem?.palette && currentItem.palette.length > 0
      ? currentItem.palette
      : DEFAULT_PALETTE;
  const activeScope =
    currentItem?.scope ??
    (lang === "es"
      ? [
          "Dirección creativa y concepto",
          "Sistema visual y aplicaciones",
          "Producción y entrega final",
        ]
      : [
          "Creative direction & concept",
          "Visual system & applications",
          "Production & final delivery",
        ]);

  const panelAnimClass = isContracting
    ? "animate-[stageContract_460ms_cubic-bezier(0.76,0,0.24,1)_forwards]"
    : "animate-[stageExpand_780ms_cubic-bezier(0.76,0,0.24,1)]";

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label={title}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") goToIndex(active + 1);
        if (e.key === "ArrowLeft") goToIndex(active - 1);
      }}
      className={cn(
        "relative flex min-h-[560px] w-full flex-col items-center justify-center overflow-hidden bg-[#f4f3ef] px-5 sm:px-8 py-16 sm:py-20 text-[#141314] outline-none",
        className
      )}
    >
      <div className="max-w-2xl text-center">
        <p className="font-mono text-[11px] tracking-[0.22em] text-[#666566] uppercase mb-3">
          {eyebrow ?? (lang === "es" ? "GALERÍA INTERACTIVA" : "INTERACTIVE GALLERY")}
        </p>
        <h2 className="font-[family-name:var(--font-dm-serif-display)] text-balance text-3xl sm:text-5xl font-normal tracking-[-0.02em] leading-[1.08] uppercase">
          {title}
        </h2>
        <p className="mt-3 font-sans text-sm text-[#525152]">
          {isExpanded
            ? lang === "es"
              ? "Pasa el cursor sobre las tarjetas laterales para ampliarlas o haz clic para cambiar de proyecto."
              : "Hover over side cards to preview or click to switch projects."
            : description}
        </p>
      </div>

      {/* Unified Stage (supports touch swipe left/right on mobile) */}
      <div
        ref={stage}
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          const startX = touchStartXRef.current;
          touchStartXRef.current = null;
          if (startX === null) return;
          const endX = e.changedTouches[0]?.clientX ?? startX;
          const deltaX = endX - startX;
          if (Math.abs(deltaX) > 42) {
            goToIndex(deltaX < 0 ? active + 1 : active - 1);
          }
        }}
        className={cn(
          "relative mt-12 w-full max-w-[1320px] mx-auto transition-[min-height] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
          isExpanded ? "lg:min-h-[600px]" : "h-[360px] sm:h-[400px]"
        )}
      >
        {/* Mobile-only REAL horizontal sliding track (cards physically slide side-by-side, ZERO fade out!) */}
        {isExpanded && currentItem && (
          <div
            ref={expandedFrameRef}
            className="lg:hidden relative z-10 w-full overflow-hidden bg-white shadow-[0_24px_60px_rgba(0,0,0,0.14)] scroll-mt-24"
          >
            {/* Stationary clean control bar ABOVE the sliding cards */}
            <div className="flex items-center justify-between gap-3 bg-[#f4f3ef] px-4 py-3 border-b border-black/10">
              <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#141314] uppercase tabular-nums">
                0{expandedIdx + 1} / 0{items.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={lang === "es" ? "Proyecto anterior" : "Previous project"}
                  onClick={() => goToIndex(active - 1)}
                  className="grid size-8 place-items-center bg-white text-[#141314] active:scale-95 transition-transform cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={lang === "es" ? "Siguiente proyecto" : "Next project"}
                  onClick={() => goToIndex(active + 1)}
                  className="grid size-8 place-items-center bg-white text-[#141314] active:scale-95 transition-transform cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCloseExpanded}
                  aria-label={lang === "es" ? "Cerrar detalle del proyecto" : "Close project details"}
                  className="ml-1 grid size-8 place-items-center bg-[#141314] text-[#e6d4be] active:scale-95 transition-transform cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Real side-by-side infinite sliding track with cloned bookends */}
            <div
              onTransitionEnd={handleMobileTrackTransitionEnd}
              className={cn(
                "flex items-start will-change-transform",
                mobileTrackAnimating
                  ? "transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                  : "transition-none"
              )}
              style={{ transform: `translate3d(-${mobileTrackIdx * 100}%, 0, 0)` }}
            >
              {extendedItems.map((slideItem, rawIdx) => {
                const realIdx = (rawIdx - 1 + items.length) % items.length;
                const slideIdx = realIdx;
                const isSlideCurrent = rawIdx === mobileTrackIdx;
                const slideImages =
                  slideItem.gallery && slideItem.gallery.length > 0
                    ? slideItem.gallery
                    : [slideItem.image, "/projects/1.webp", "/projects/2.webp", "/projects/3.webp"].filter(
                        (src, idx, arr) => arr.indexOf(src) === idx
                      );
                const slidePalette =
                  slideItem.palette && slideItem.palette.length > 0
                    ? slideItem.palette
                    : DEFAULT_PALETTE;
                const slideScope =
                  slideItem.scope ??
                  (lang === "es"
                    ? [
                        "Dirección creativa y concepto",
                        "Sistema visual y aplicaciones",
                        "Producción y entrega final",
                      ]
                    : [
                        "Creative direction & concept",
                        "Visual system & applications",
                        "Production & final delivery",
                      ]);
                const shownImgIdx = isSlideCurrent ? activeImageIdx : 0;

                return (
                  <div key={`m-slide-${slideItem.title}-${rawIdx}`} className="w-full shrink-0 bg-white">
                    {/* Photo */}
                    <div className="relative flex flex-col justify-end min-h-[250px] sm:min-h-[320px] bg-[#141314] overflow-hidden">
                      <Image
                        src={slideImages[shownImgIdx] || slideItem.image}
                        alt={slideItem.title}
                        fill
                        sizes="(max-width: 768px) 82vw, (max-width: 1200px) 48vw, 36vw"
                        onClick={() => {
                          if (isSlideCurrent) setIsLightboxOpen(true);
                        }}
                        className="object-cover cursor-zoom-in"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (isSlideCurrent) setIsLightboxOpen(true);
                        }}
                        aria-label={lang === "es" ? "Ver imagen en pantalla completa" : "View image fullscreen"}
                        className="absolute top-3 right-3 z-20 grid size-9 place-items-center bg-[#141314]/75 text-white cursor-pointer"
                      >
                        <Maximize2 className="size-4" />
                      </button>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141314]/92 via-[#141314]/25 to-[#141314]/15"
                      />
                      <div className="relative z-10 p-5 text-white space-y-3">
                        <div>
                          <h3 className="font-[family-name:var(--font-dm-serif-display)] text-2xl font-normal tracking-[-0.02em] leading-[1.06] text-white uppercase">
                            {slideItem.title}
                          </h3>
                          <p className="mt-1 font-mono text-[11px] tracking-[0.1em] text-white/90 uppercase">
                            {slideItem.subtitle}
                          </p>
                        </div>
                        {slideImages.length > 1 && (
                          <div className="grid grid-cols-4 gap-2">
                            {slideImages.slice(0, 4).map((src, idx) => (
                              <button
                                key={`${src}-${idx}`}
                                type="button"
                                onClick={() => isSlideCurrent && setActiveImageIdx(idx)}
                                className={cn(
                                  "relative aspect-[4/3] overflow-hidden cursor-pointer transition-opacity",
                                  shownImgIdx === idx ? "ring-2 ring-white opacity-100" : "opacity-55"
                                )}
                              >
                                <Image src={src} alt="" fill sizes="90px" className="object-cover" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Details */}
                    <div className="bg-[#f4f3ef]/60 p-5 space-y-4">
                      <div className="border-b border-black/10 pb-3.5">
                        <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase">
                          {lang === "es" ? "Detalle del proyecto" : "Project details"} — 0{slideIdx + 1} / 0{items.length}
                        </p>
                        <p className="mt-2 font-sans text-sm text-[#2a292a] leading-relaxed">
                          {slideItem.description ||
                            (lang === "es"
                              ? "Resumen provisional del proyecto. Aquí irá el contexto real, reto y resultado obtenido con el cliente."
                              : "Placeholder project overview. Real client context, challenge, and outcomes will live here.")}
                        </p>
                      </div>

                      <div>
                        <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-1.5">
                          {lang === "es" ? "Enfoque / Por qué" : "Approach / Why"}
                        </p>
                        <p className="font-sans text-sm text-[#3a393a] leading-relaxed">
                          {slideItem.rationale ||
                            (lang === "es"
                              ? "Se priorizó una dirección visual sobria y reconocible para destacar la marca frente a su competencia sin saturar al usuario."
                              : "We prioritized a restrained, unmistakable visual direction to set the brand apart without overwhelming the user.")}
                        </p>
                      </div>

                      <div className="border-t border-black/10 pt-3.5">
                        <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-2">
                          {lang === "es" ? "Qué se hizo" : "What we built"}
                        </p>
                        <ul className="space-y-1.5 font-sans text-sm text-[#141314]">
                          {slideScope.map((line) => (
                            <li key={line} className="before:mr-2 before:font-mono before:text-[#141314] before:content-['■']">
                              {line}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="border-t border-black/10 pt-3.5">
                        <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-2.5">
                          {lang === "es" ? "Paleta de colores" : "Color palette"}
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {slidePalette.map((swatch) => (
                            <AsciiColorSwatch key={swatch.hex} swatch={swatch} />
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
                        <InteractiveCtaButton
                          text={lang === "es" ? "COTIZAR PROYECTO" : "QUOTE PROJECT"}
                          onClick={() => onQuote?.()}
                        />
                        <button
                          type="button"
                          onClick={handleCloseExpanded}
                          className="font-mono text-[11px] tracking-[0.16em] text-[#525152] uppercase underline underline-offset-4 cursor-pointer"
                        >
                          {lang === "es" ? "Volver al carrusel" : "Back to carousel"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Desktop-only Stage Manager Connected Frame (borderless, NO inner scrollbar) */}
        {isExpanded && currentItem && (
          <div className="hidden lg:flex relative lg:ml-[225px] z-10 items-center lg:min-h-[600px]">
            <div
              key={swapKey}
              className={cn(
                "w-full bg-white shadow-[0_28px_72px_rgba(0,0,0,0.14)] overflow-hidden",
                panelAnimClass
              )}
            >
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(300px,0.9fr)_1.1fr] lg:min-h-[580px]">
                {/* Mobile-only clean control bar ABOVE the photo (never covers the image!) */}
                <div className="flex lg:hidden items-center justify-between gap-3 bg-[#f4f3ef] px-4 py-3 border-b border-black/10">
                  <span className="font-mono text-[11px] font-semibold tracking-[0.16em] text-[#141314] uppercase tabular-nums">
                    0{expandedIdx + 1} / 0{items.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={lang === "es" ? "Proyecto anterior" : "Previous project"}
                      onClick={() => goToIndex(active - 1)}
                      className="grid size-8 place-items-center bg-white text-[#141314] active:scale-95 transition-transform cursor-pointer"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={lang === "es" ? "Siguiente proyecto" : "Next project"}
                      onClick={() => goToIndex(active + 1)}
                      className="grid size-8 place-items-center bg-white text-[#141314] active:scale-95 transition-transform cursor-pointer"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseExpanded}
                      aria-label={lang === "es" ? "Cerrar detalle del proyecto" : "Close project details"}
                      className="ml-1 grid size-8 place-items-center bg-[#141314] text-[#e6d4be] active:scale-95 transition-transform cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                </div>

                {/* Left Half: Fused Active Project Card (compact height on mobile) */}
                <div className="relative flex flex-col justify-end min-h-[240px] sm:min-h-[320px] lg:min-h-full bg-[#141314] overflow-hidden">
                  <Image
                    key={`${expandedIdx}-${activeImageIdx}`}
                    src={activeImages[activeImageIdx] || currentItem.image}
                    alt={currentItem.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    onClick={() => setIsLightboxOpen(true)}
                    className="object-cover cursor-zoom-in animate-[imageFadeIn_420ms_cubic-bezier(0.22,1,0.36,1)]"
                    priority
                  />
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    aria-label={lang === "es" ? "Ver imagen en pantalla completa" : "View image fullscreen"}
                    className="absolute top-3 right-3 z-20 grid size-9 place-items-center bg-[#141314]/75 text-white hover:bg-[#141314] hover:text-[#e6d4be] transition-colors cursor-pointer"
                  >
                    <Maximize2 className="size-4" />
                  </button>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141314]/92 via-[#141314]/25 to-[#141314]/15"
                  />

                  <div className="relative z-10 p-5 sm:p-6 text-white space-y-4">
                    <div>
                      <h3 className="font-[family-name:var(--font-dm-serif-display)] text-2xl sm:text-3xl font-normal tracking-[-0.02em] leading-[1.06] text-white uppercase">
                        {currentItem.title}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] tracking-[0.1em] text-white/90 uppercase">
                        {currentItem.subtitle}
                      </p>
                    </div>

                    {activeImages.length > 1 && (
                      <div className="grid grid-cols-4 gap-2 pt-1">
                        {activeImages.slice(0, 4).map((src, idx) => (
                          <button
                            key={`${src}-${idx}`}
                            type="button"
                            onClick={() => setActiveImageIdx(idx)}
                            aria-label={`Ver imagen ${idx + 1}`}
                            className={cn(
                              "relative aspect-[4/3] overflow-hidden transition-all duration-300 cursor-pointer",
                              activeImageIdx === idx
                                ? "ring-2 ring-white opacity-100 scale-[1.02]"
                                : "opacity-55 hover:opacity-90"
                            )}
                          >
                            <Image src={src} alt="" fill sizes="90px" className="object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Half: Connected Extension Details (compact on mobile, natural height on desktop) */}
                <div className="flex flex-col justify-between bg-[#f4f3ef]/60 p-5 sm:p-8 lg:p-9">
                  <div className="space-y-4 sm:space-y-5">
                    <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
                      <div>
                        <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase">
                          {lang === "es" ? "Detalle del proyecto" : "Project details"} — 0{expandedIdx + 1} / 0{items.length}
                        </p>
                        <p className="mt-2 font-sans text-sm sm:text-[15px] text-[#2a292a] leading-relaxed">
                          {currentItem.description ||
                            (lang === "es"
                              ? "Resumen provisional del proyecto. Aquí irá el contexto real, reto y resultado obtenido con el cliente."
                              : "Placeholder project overview. Real client context, challenge, and outcomes will live here.")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCloseExpanded}
                        aria-label="Cerrar detalle del proyecto"
                        className="hidden lg:grid size-9 shrink-0 place-items-center border border-black/15 bg-white text-[#141314] hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] transition-colors cursor-pointer"
                      >
                        <X className="size-4" />
                      </button>
                    </div>

                    <div>
                      <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-1.5">
                        {lang === "es" ? "Enfoque / Por qué" : "Approach / Why"}
                      </p>
                      <p className="font-sans text-sm text-[#3a393a] leading-relaxed">
                        {currentItem.rationale ||
                          (lang === "es"
                            ? "Se priorizó una dirección visual sobria y reconocible para destacar la marca frente a su competencia sin saturar al usuario."
                            : "We prioritized a restrained, unmistakable visual direction to set the brand apart without overwhelming the user.")}
                      </p>
                    </div>

                    <div className="border-t border-black/10 pt-4">
                      <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-2">
                        {lang === "es" ? "Qué se hizo" : "What we built"}
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 font-sans text-sm text-[#141314]">
                        {activeScope.map((line) => (
                          <li
                            key={line}
                            className="before:mr-2 before:font-mono before:text-[#141314] before:content-['■']"
                          >
                            {line}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="border-t border-black/10 pt-4">
                      <p className="font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase mb-2.5">
                        {lang === "es" ? "Paleta de colores" : "Color palette"}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {activePalette.map((swatch) => (
                          <AsciiColorSwatch
                            key={swatch.hex}
                            swatch={swatch}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
                    <InteractiveCtaButton
                      text={lang === "es" ? "COTIZAR PROYECTO" : "QUOTE PROJECT"}
                      onClick={() => onQuote?.()}
                    />
                    <button
                      type="button"
                      onClick={handleCloseExpanded}
                      className="font-mono text-[11px] tracking-[0.16em] text-[#525152] hover:text-[#141314] uppercase underline underline-offset-4 cursor-pointer"
                    >
                      {lang === "es" ? "Volver al carrusel" : "Back to carousel"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Persistent 3D Cards Layer */}
        <div
          className="pointer-events-none absolute inset-0 z-30 [perspective:1400px]"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          {items.map((it, i) => {
            const isCurrent = i === active;
            const isActiveInExpanded = isExpanded && i === expandedIdx;
            const isDockCard = isExpanded && i !== expandedIdx;
            const isHovered = hoveredIdx === i;
            const isDockHovered = isDockCard && isHovered;

            return (
              <div
                key={`${it.title}-${i}`}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                style={{
                  width: CARD_W,
                  height: CARD_H,
                  marginLeft: -CARD_W / 2,
                  marginTop: -CARD_H / 2,
                }}
                className={cn(
                  "absolute left-1/2 top-1/2 will-change-transform",
                  isExpanded ? "hidden lg:block" : "block"
                )}
              >
                <button
                  type="button"
                  aria-label={`${it.title}, ${it.subtitle}`}
                  aria-current={isCurrent}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx((prev) => (prev === i ? null : prev))}
                  onFocus={() => setHoveredIdx(i)}
                  onBlur={() => setHoveredIdx((prev) => (prev === i ? null : prev))}
                  onClick={() => handleCardClick(i)}
                  className={cn(
                    "group relative block size-full overflow-hidden rounded-none bg-[#141314] text-left outline-none cursor-pointer transition-[box-shadow] duration-300 focus-visible:ring-2 focus-visible:ring-[#141314] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f3ef]",
                    isActiveInExpanded ? "pointer-events-none" : "pointer-events-auto",
                    isDockHovered
                      ? "shadow-[0_30px_65px_rgba(0,0,0,0.42)]"
                      : "shadow-[0_20px_44px_rgba(0,0,0,0.22)]"
                  )}
                >
                  <Image
                    src={it.image}
                    alt={it.title}
                    fill
                    sizes="280px"
                    className="object-cover"
                  />

                  {/* Gradient overlay (stronger bottom scrim so white text is always super readable) */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-0 bg-gradient-to-t from-[#141314]/96 via-[#141314]/45 to-transparent transition-opacity duration-300",
                      isDockCard
                        ? isDockHovered
                          ? "opacity-100"
                          : "opacity-0"
                        : "opacity-100"
                    )}
                  />

                  {/* Card Info: crisp white text with inverted dark-wave sweep on hover */}
                  <span
                    className={cn(
                      "absolute inset-x-0 bottom-0 p-5 pt-16 text-white transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      isDockCard
                        ? isDockHovered
                          ? "opacity-100 translate-y-0"
                          : "opacity-0 translate-y-3 pointer-events-none"
                        : "opacity-100 translate-y-0"
                    )}
                  >
                    <span
                      className={cn(
                        "block font-sans font-bold tracking-tight uppercase leading-[1.1] text-white",
                        isDockCard ? "text-[26px]" : "text-lg",
                        isHovered && "card-title-shimmer-dark-sweep"
                      )}
                    >
                      {it.title}
                    </span>
                    <span
                      className={cn(
                        "block mt-1.5 font-mono font-medium tracking-[0.08em] text-white/90 uppercase",
                        isDockCard ? "text-[13px]" : "text-[11px]"
                      )}
                    >
                      {it.subtitle}
                    </span>
                    {!isExpanded && (
                      <span
                        className={cn(
                          "mt-2.5 inline-block border-b border-white/80 pb-0.5 font-mono text-[10px] tracking-[0.16em] text-white uppercase transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]",
                          isCurrent
                            ? "opacity-100 translate-y-0"
                            : "opacity-0 translate-y-2 pointer-events-none"
                        )}
                      >
                        {actionLabel ?? (lang === "es" ? "Ver proyecto +" : "View project +")}
                      </span>
                    )}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls (infinite loop, always enabled) */}
      <div className={cn("mt-10 flex items-center gap-3", isExpanded && "pb-24 lg:pb-0")}>
        <button
          type="button"
          aria-label="Anterior"
          onClick={() => goToIndex(active - 1)}
          className="grid size-10 place-items-center rounded-none border border-black/20 bg-white text-[#141314] outline-none transition-colors hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] cursor-pointer"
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
          onClick={() => goToIndex(active + 1)}
          className="grid size-10 place-items-center rounded-none border border-black/20 bg-white text-[#141314] outline-none transition-colors hover:bg-[#141314] hover:text-[#e6d4be] hover:border-[#141314] cursor-pointer"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      {!isExpanded && (
        <p className="lg:hidden mt-4 font-mono text-[10px] tracking-[0.2em] text-[#666566] uppercase select-none">
          {lang === "es" ? "← Desliza para ver más →" : "← Swipe to explore →"}
        </p>
      )}

      {/* Physical Book Page-Curl Lightbox (zero external dependencies, 60fps Canvas corner-peel) */}
      {isLightboxOpen && currentItem && (
        <PageCurlLightbox
          images={activeImages}
          currentIndex={activeImageIdx}
          title={currentItem.title}
          lang={lang}
          onChangeIndex={(nextIdx) => setActiveImageIdx(nextIdx)}
          onClose={() => setIsLightboxOpen(false)}
        />
      )}

      {/* Mobile Fixed Bottom Dock Bar (translucent light glass, jumping square + ASCII sparks indicator) */}
      {isExpanded && (
        <div
          aria-label="Proyectos"
          className="fixed inset-x-0 bottom-0 z-40 lg:hidden bg-[#f4f3ef]/80 backdrop-blur-xl border-t border-black/10 px-3 pt-2.5 shadow-[0_-10px_30px_rgba(0,0,0,0.08)]"
          style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-start justify-center gap-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {items.map((it, i) => {
              const isCurrent = i === expandedIdx;
              return (
                <button
                  key={`mobile-dock-${it.title}-${i}`}
                  type="button"
                  onClick={() => (isCurrent ? handleCloseExpanded() : goToIndex(i))}
                  aria-label={isCurrent ? `Cerrar ${it.title}` : `Ver ${it.title}`}
                  className="flex shrink-0 flex-col items-center gap-1.5 cursor-pointer"
                >
                  <span
                    className={cn(
                      "relative block h-13 w-11 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                      isCurrent
                        ? "opacity-100 scale-105 shadow-[0_6px_16px_rgba(0,0,0,0.22)]"
                        : "opacity-55 active:scale-95"
                    )}
                  >
                    <Image
                      src={it.image}
                      alt={it.title}
                      fill
                      sizes="60px"
                      className="object-cover"
                    />
                  </span>
                  {/* Jumping square + tiny ASCII sparks (no beige outline border) */}
                  <span className="relative h-2.5 w-2.5 flex items-center justify-center">
                    {isCurrent && (
                      <span
                        key={`dock-jump-${swapKey}`}
                        className="relative block h-2 w-2 animate-square-arc-jump"
                      >
                        <span className="block h-full w-full bg-[#141314]" />
                        {[
                          { char: "·", x: -8, y: -8 },
                          { char: "+", x: 9, y: -9 },
                          { char: "▪", x: -10, y: 0 },
                          { char: "·", x: 10, y: -1 },
                        ].map((sp, spIdx) => (
                          <span
                            key={spIdx}
                            className="pointer-events-none absolute left-1/2 top-1/2 font-mono text-[8px] leading-none text-[#141314] animate-landing-spark"
                            style={
                              {
                                "--sx": `${sp.x}px`,
                                "--sy": `${sp.y}px`,
                              } as React.CSSProperties
                            }
                          >
                            {sp.char}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleCloseExpanded}
              aria-label="Volver al carrusel"
              className="ml-1 grid shrink-0 h-13 w-10 place-items-center bg-[#141314] text-[#e6d4be] cursor-pointer active:scale-95 transition-transform"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
