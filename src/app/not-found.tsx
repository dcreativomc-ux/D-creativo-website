"use client";

import React, { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { usePreloader } from "@/context/PreloaderContext";

interface DotParticle {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
  delay: number;
}

export default function NotFound() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();
  const { lang } = useLanguage();
  const { triggerPageTransition } = usePreloader();
  const es = lang === "es";

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isLowEnd =
      typeof navigator !== "undefined" &&
      typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 4;

    let particles: DotParticle[] = [];
    let rafId = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerActive = false;
    let w = 0;
    let h = 0;
    let startAt = performance.now();
    let destroyed = false;

    const buildParticles = () => {
      if (destroyed) return;
      const rect = wrap.getBoundingClientRect();
      w = Math.max(1, Math.floor(rect.width));
      h = Math.max(1, Math.floor(rect.height));
      if (w < 10 || h < 10) return;

      const dpr = Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.5 : 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;

      // Resolve actual font family (never pass CSS var() into Canvas 2D ctx.font!)
      const fontSize = Math.round(Math.min(w * 0.44, h * 0.92, 390));
      octx.fillStyle = "#000";
      octx.strokeStyle = "#000";
      octx.lineJoin = "round";
      octx.lineWidth = Math.max(6, fontSize * 0.045);
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.font = `800 ${fontSize}px "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      octx.fillText("404", w * 0.5, h * 0.52);
      octx.strokeText("404", w * 0.5, h * 0.52);

      const imgData = octx.getImageData(0, 0, w, h).data;
      // Clean circular dot-matrix density (like Contact's SocialParticleChamber)
      const step = isLowEnd
        ? w < 640 ? 9 : 11
        : w < 640 ? 7 : w < 1024 ? 8 : 9;

      const next: DotParticle[] = [];
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step) {
          const a = imgData[(y * w + x) * 4 + 3];
          if (a > 120) {
            const ang = Math.random() * Math.PI * 2;
            const dist = prefersReducedMotion ? 0 : 120 + Math.random() * 320;
            next.push({
              x: x + Math.cos(ang) * dist,
              y: y + Math.sin(ang) * dist,
              tx: x,
              ty: y,
              vx: 0,
              vy: 0,
              radius: (step * 0.34) * (0.82 + Math.random() * 0.38),
              alpha: 0.72 + Math.random() * 0.28,
              phase: Math.random() * Math.PI * 2,
              delay: prefersReducedMotion ? 0 : (x / w) * 0.35 + Math.random() * 0.25,
            });
          }
        }
      }
      particles = next;
      startAt = performance.now();

      if (prefersReducedMotion) {
        drawStatic();
      }
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.fillStyle = `rgba(20, 19, 20, ${p.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.tx, p.ty, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const r = wrap.getBoundingClientRect();
      pointerX = e.clientX - r.left;
      pointerY = e.clientY - r.top;
      pointerActive = true;
    };
    const onLeave = () => {
      pointerActive = false;
      pointerX = -9999;
      pointerY = -9999;
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (prefersReducedMotion) return;

      const t = (now - startAt) * 0.001;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const k = t > p.delay ? 0.068 : 0;
        p.vx += (p.tx - p.x) * k;
        p.vy += (p.ty - p.y) * k;

        if (pointerActive) {
          const mx = p.x - pointerX;
          const my = p.y - pointerY;
          const d2 = mx * mx + my * my;
          const rad = w < 640 ? 75 : 120;
          if (d2 < rad * rad && d2 > 1) {
            const d = Math.sqrt(d2);
            const f = (1 - d / rad) * 6.2;
            p.vx += (mx / d) * f;
            p.vy += (my / d) * f;
          }
        }

        p.vx *= 0.82;
        p.vy *= 0.82;
        p.x += p.vx;
        p.y += p.vy;

        const wave = Math.sin(t * 1.5 + p.tx * 0.012 + p.ty * 0.008);
        const driftX = Math.sin(t * 1.2 + p.phase) * 0.65;
        const driftY = Math.cos(t * 1.1 + p.phase) * 0.65 + wave * 1.15;
        const appear = Math.min(1, Math.max(0, (t - p.delay) * 2.4));

        ctx.fillStyle = `rgba(20, 19, 20, ${(p.alpha * appear).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x + driftX, p.y + driftY, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    buildParticles();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(buildParticles);
    }

    window.addEventListener("resize", buildParticles, { passive: true });
    wrap.addEventListener("pointermove", onMove, { passive: true });
    wrap.addEventListener("pointerleave", onLeave, { passive: true });
    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", buildParticles);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const go = (href: string) => {
    triggerPageTransition(() => router.push(href));
  };

  const links = [
    { n: "01", label: es ? "Portafolio" : "Portfolio", href: "/portafolio" },
    { n: "02", label: es ? "Servicios" : "Services", href: "/servicios" },
    { n: "03", label: es ? "Contacto" : "Contact", href: "/contacto" },
  ];

  return (
    <main
      data-light-section
      className="relative flex h-[100svh] w-full flex-col items-center justify-between bg-[#f4f3ef] text-[#141314] pt-20 sm:pt-24 pb-6 sm:pb-8 overflow-hidden select-none"
    >
      {/* Monumental circular dot-particle 404 — fills available space dead-center on every screen */}
      <div
        ref={wrapRef}
        className="relative w-full flex-1 min-h-[160px] cursor-crosshair"
        role="img"
        aria-label="404"
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Bottom editorial block anchored cleanly with zero wasted gaps */}
      <div className="w-full flex flex-col items-center shrink-0">
        <h1 className="max-w-2xl px-6 text-center font-sans text-lg sm:text-2xl lg:text-3xl font-bold tracking-[-0.025em] leading-[1.18] text-[#141314]">
          {es
            ? "¡Ups! Esta página está en mantenimiento o cambió de lugar."
            : "Oops! This page is under maintenance or has moved."}
        </h1>
        <p className="mt-1.5 px-6 text-center font-sans text-xs sm:text-sm text-[#525152]">
          {es ? "Mientras tanto, explora:" : "In the meantime, explore:"}
        </p>

        {/* Focused 3-choice conversion nav (proof -> value -> contact) */}
        <nav className="mt-4 sm:mt-6 w-full max-w-4xl px-6 sm:px-10" aria-label={es ? "Navegación de recuperación" : "Recovery navigation"}>
          {links.map((l) => (
            <button
              key={l.href}
              type="button"
              onClick={() => go(l.href)}
              className="group relative flex w-full items-center justify-between gap-4 border-t border-black/15 last:border-b py-3 sm:py-4 text-left overflow-hidden cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-bottom scale-y-0 bg-[#141314] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
              />
              <span className="relative z-10 flex items-baseline gap-4 sm:gap-6 px-1 sm:px-3 transition-[transform,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3 group-hover:text-[#e6d4be]">
                <span className="font-mono text-[10px] sm:text-xs tracking-[0.2em] text-[#666566] group-hover:text-[#e6d4be]/70 transition-colors duration-500">
                  {l.n}
                </span>
                <span className="font-sans font-bold uppercase tracking-[-0.04em] leading-[0.95] text-[clamp(1.6rem,4vw,3.4rem)]">
                  {l.label}
                </span>
              </span>
              <span className="relative z-10 pr-2 sm:pr-3 text-[#141314] group-hover:text-[#e6d4be] transition-[transform,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:rotate-12">
                <ArrowUpRight className="h-6 w-6 sm:h-9 sm:w-9" strokeWidth={1.5} />
              </span>
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => go("/")}
          className="mt-4 sm:mt-5 font-mono text-[11px] tracking-[0.2em] uppercase text-[#666566] hover:text-[#141314] transition-colors cursor-pointer underline underline-offset-4"
        >
          {es ? "← Volver al inicio" : "← Back to home"}
        </button>
      </div>
    </main>
  );
}
