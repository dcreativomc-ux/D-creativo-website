"use client";

import React, { useEffect, useRef } from "react";

interface ElasticHeadingProps {
  text: string;
  className?: string;
  as?: "h1" | "h2" | "h3";
}

interface CharState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  cx: number;
  cy: number;
  mass: number;
}

/**
 * Realistic elastic typography.
 * - The pointer "grabs" glyphs like rubber: they follow, stretch along the pull axis
 *   (volume-preserving squash on the perpendicular axis) and the pull travels through the word
 *   via neighbour coupling (each letter drags the next ones like a rubber band).
 * - On release every glyph snaps back with an under-damped spring (small overshoot bounce).
 * Demand-driven RAF, only transform updates.
 */
export default function ElasticHeading({
  text,
  className = "",
  as = "h2",
}: ElasticHeadingProps) {
  const containerRef = useRef<HTMLHeadingElement | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const chars = charRefs.current;
    const n = chars.length;
    const states: CharState[] = chars.map((_, i) => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      cx: 0,
      cy: 0,
      mass: 0.85 + ((i * 37) % 7) * 0.05,
    }));

    // Layout positions via offsets (immune to the transforms we apply)
    const measure = () => {
      for (let i = 0; i < n; i++) {
        const c = chars[i];
        if (!c) continue;
        states[i].cx = c.offsetLeft + c.offsetWidth * 0.5;
        states[i].cy = c.offsetTop + c.offsetHeight * 0.5;
      }
    };

    let px = -9999;
    let py = -9999;
    let active = false;
    let rafId = 0;
    let running = false;

    const radius = 210;
    const maxPull = 0.62;
    const k = 0.1; // spring toward target
    const couple = 0.16; // neighbour coupling (rubber chain)
    const damp = 0.8; // < 1 under-damped => light bounce

    const step = () => {
      let alive = false;
      const tx = new Array<number>(n).fill(0);
      const ty = new Array<number>(n).fill(0);

      if (active) {
        for (let i = 0; i < n; i++) {
          const s = states[i];
          const dx = px - s.cx;
          const dy = py - s.cy;
          const dist = Math.hypot(dx, dy);
          if (dist < radius && dist > 0.001) {
            const f = 1 - dist / radius;
            const pull = f * f * (3 - 2 * f) * maxPull;
            const mag = Math.min(dist * pull, 84);
            tx[i] = (dx / dist) * mag;
            ty[i] = (dy / dist) * mag * 1.05;
          }
        }
      }

      for (let i = 0; i < n; i++) {
        const c = chars[i];
        if (!c) continue;
        const s = states[i];
        const l = i > 0 ? states[i - 1] : s;
        const r = i < n - 1 ? states[i + 1] : s;

        const ax =
          ((tx[i] - s.x) * k + ((l.x + r.x) * 0.5 - s.x) * couple) / s.mass;
        const ay =
          ((ty[i] - s.y) * k + ((l.y + r.y) * 0.5 - s.y) * couple) / s.mass;
        s.vx = (s.vx + ax) * damp;
        s.vy = (s.vy + ay) * damp;
        s.x += s.vx;
        s.y += s.vy;

        const disp = Math.hypot(s.x, s.y);
        const speed = Math.hypot(s.vx, s.vy);

        if (disp > 0.03 || speed > 0.03) {
          alive = true;
          const ang = Math.atan2(s.y, s.x);
          // Stretch along the pull axis; squash perpendicular to preserve apparent volume
          const stretch = Math.min(2.1, 1 + disp * 0.026 + speed * 0.018);
          const squash = 1 / Math.sqrt(stretch);
          c.style.transform =
            `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) ` +
            `rotate(${ang.toFixed(4)}rad) scale(${stretch.toFixed(3)}, ${squash.toFixed(3)}) rotate(${(-ang).toFixed(4)}rad)`;
        } else if (c.style.transform) {
          s.x = 0;
          s.y = 0;
          s.vx = 0;
          s.vy = 0;
          c.style.transform = "";
        }
      }

      if (active || alive) {
        rafId = requestAnimationFrame(step);
      } else {
        running = false;
      }
    };

    const kick = () => {
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(step);
      }
    };

    const onEnter = () => {
      measure();
      active = true;
      kick();
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = e.clientX - r.left;
      py = e.clientY - r.top;
      active = true;
      kick();
    };
    const onLeave = () => {
      active = false;
      kick();
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.addEventListener("pointerenter", onEnter, { passive: true });
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [text]);

  const Tag = as;

  return (
    <Tag
      ref={containerRef}
      className={className}
      style={{ position: "relative" }}
      aria-label={text}
    >
      {Array.from(text).map((ch, idx) => (
        <span
          key={`${ch}-${idx}`}
          ref={(node) => {
            charRefs.current[idx] = node;
          }}
          aria-hidden="true"
          className="inline-block will-change-transform origin-center"
        >
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </Tag>
  );
}
