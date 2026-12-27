"use client";

import * as React from "react";

/*
 * Tumble Deck Showcase — endless 3D stack of project cards standing on edge.
 * The front card tips forward on its bottom hinge and lands flat on the floor,
 * the deck slides forward infinitely without ever reversing or stalling.
 *
 * Zero external dependencies — pure GPU transform3d + requestAnimationFrame.
 */

export type TumbleCard = {
  src: string;
  alt?: string;
  title?: string;
  category?: string;
  number?: string;
  client?: string;
  logo?: string;
};

export type TumbleDeckShowcaseProps = {
  cards: TumbleCard[];
  /** Any CSS length. Default 100svh. */
  height?: number | string;
  /** Card width ÷ height. Images are cropped to it from the top. */
  aspect?: number;
  /** Wheel / trackpad travel (px) that tips one card (standalone mode). */
  scrollPerCard?: number;
  /** How many upright cards show behind the front one. */
  depth?: number;
  background?: string;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel?: string;
  /** When true (default), wheel scrubs cards directly. Set false inside scroll-driven sections. */
  allowWheel?: boolean;
  /** Optional external deck position (e.g. driven by page scroll progress + manual arrow offset). */
  controlledPos?: number;
  /** Optional callback fired whenever the rounded front card index changes. */
  onActiveIndexChange?: (index: number) => void;
  /** Optional callback fired when clicking the front card (opens project detail). */
  onCardClick?: (index: number) => void;
  /** Optional ref for imperatively stepping endlessly or advancing forward to a target card index. */
  stepRef?: React.MutableRefObject<{
    step: (dir: 1 | -1) => void;
    goToIndex: (index: number) => void;
  } | null>;
};

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Euclidean modulo: card k of an endless deck shows image wrap(k, n). */
export const wrap = (k: number, n: number) => (n ? ((k % n) + n) % n : 0);

/**
 * Hinge angle (deg, CSS rotateX) of a card `t` of the way through its fall.
 * 0 stands upright, -90 lies flat towards the viewer. Accelerates under real
 * gravity, impacts the floor, and settles with a subtle damped double-bounce.
 */
export function fallAngle(t: number): number {
  const u = clamp01(t);
  const land = 0.62;
  if (u <= land) {
    const k = u / land;
    return -90 * Math.pow(k, 2.35);
  }
  const k = (u - land) / (1 - land);
  return -90 + 10.5 * Math.abs(Math.sin(Math.PI * 1.65 * k)) * Math.pow(1 - k, 1.35);
}

/** How far the deck has slid forward, in card gaps, at deck position `pos`. */
export function deckAdvance(pos: number): number {
  const i = Math.floor(pos);
  const f = pos - i;
  const k = clamp01((f - 0.18) / 0.52);
  return i + k * k * (3 - 2 * k);
}

export type Pose = {
  angle: number;
  z: number;
  lift: number;
  opacity: number;
  flat: boolean;
};

/**
 * Pure endless pose of virtual card `k` when the deck is at `pos`.
 * Cards fall forward endlessly and loop seamlessly without ever snapping backward.
 */
export function cardPose(k: number, pos: number, depth: number): Pose {
  const t = pos - k;
  const lift = (k - Math.floor(pos) + 3) * 0.6;
  if (t >= 1) {
    // Resting flat on the floor; latest two stay visible while older ones vanish cleanly underneath
    return { angle: -90, z: 0, lift, opacity: t < 3 ? 1 : 0, flat: true };
  }
  if (t > 0) return { angle: fallAngle(t), z: 0, lift, opacity: 1, flat: false };
  const rel = k - deckAdvance(pos);
  const opacity = clamp01(depth + 1 - rel);
  return { angle: 0, z: -Math.max(rel, 0), lift: 0, opacity, flat: false };
}

export default function TumbleDeckShowcase({
  cards,
  height = "100svh",
  aspect = 1.9,
  scrollPerCard = 240,
  depth = 5,
  background = "#f4f3ef",
  className,
  style,
  ariaLabel = "Portafolio de proyectos",
  allowWheel = true,
  controlledPos,
  onActiveIndexChange,
  onCardClick,
  stepRef,
}: TumbleDeckShowcaseProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const sceneRef = React.useRef<HTMLDivElement>(null);
  const cardRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const imgRefs = React.useRef<(HTMLImageElement | null)[]>([]);
  const logoRefs = React.useRef<(HTMLImageElement | null)[]>([]);
  const catRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
  const backImgRefs = React.useRef<(HTMLImageElement | null)[]>([]);
  const backLogoRefs = React.useRef<(HTMLImageElement | null)[]>([]);
  const backCatRefs = React.useRef<(HTMLSpanElement | null)[]>([]);
  const slotK = React.useRef<number[]>([]);
  const state = React.useRef({ pos: controlledPos ?? 0 });
  const targetRef = React.useRef(controlledPos ?? 0);
  const lastReportedIdxRef = React.useRef(-1);
  const geo = React.useRef({ h: 200, gap: 44 });
  const n = cards.length;
  // Two on the floor, the falling one, the front one, `depth` behind, one fading in.
  const pool = n ? depth + 5 : 0;

  const paint = React.useCallback(() => {
    const { pos } = state.current;
    const { gap } = geo.current;
    const base = Math.floor(pos) - 2;

    cardRefs.current.forEach((el, j) => {
      const img = imgRefs.current[j];
      if (!el || !img || j >= pool) return;
      const k = base + wrap(j - base, pool);
      if (slotK.current[j] !== k) {
        slotK.current[j] = k;
        const c = cards[wrap(k, n)];
        img.src = c.src;
        img.alt = c.alt ?? c.client ?? c.title ?? "";

        const logoEl = logoRefs.current[j];
        if (logoEl) {
          if (c.logo) {
            logoEl.src = c.logo;
            logoEl.alt = c.client ?? "";
            logoEl.style.display = "block";
          } else {
            logoEl.style.display = "none";
          }
        }
        const catEl = catRefs.current[j];
        if (catEl) catEl.textContent = c.category ?? c.title ?? "";

        // Mirror exact photo, logo, and category on back face so iOS Safari fallen cards match desktop 1:1
        const bImg = backImgRefs.current[j];
        if (bImg) {
          bImg.src = c.src;
          bImg.alt = "";
        }
        const bLogo = backLogoRefs.current[j];
        if (bLogo) {
          if (c.logo) {
            bLogo.src = c.logo;
            bLogo.alt = "";
            bLogo.style.display = "block";
          } else {
            bLogo.style.display = "none";
          }
        }
        const bCat = backCatRefs.current[j];
        if (bCat) bCat.textContent = c.category ?? c.title ?? "";
      }

      const p = cardPose(k, pos, depth);
      el.style.transform = `translate3d(0, ${-p.lift}px, ${p.z * gap}px) rotateX(${p.angle}deg)`;
      el.style.opacity = String(p.opacity);
      el.style.visibility = p.opacity > 0 ? "visible" : "hidden";
      const shade = p.flat ? 0.08 : (-p.angle / 90) * 0.08;
      el.style.setProperty("--td-shade", String(shade));
    });

    if (onActiveIndexChange && n > 0) {
      const idx = wrap(Math.round(pos), n);
      if (idx !== lastReportedIdxRef.current) {
        lastReportedIdxRef.current = idx;
        onActiveIndexChange(idx);
      }
    }
  }, [depth, pool, cards, n, onActiveIndexChange]);

  // New images: re-point every slot on the next paint.
  React.useLayoutEffect(() => {
    slotK.current = [];
  }, [cards]);

  // Generous card sizing WITH guaranteed bottom clearance so the entire fallen card stays visible above the bottom bar
  React.useLayoutEffect(() => {
    const root = rootRef.current;
    const scene = sceneRef.current;
    if (!root || !scene) return;
    const fit = () => {
      const W0 = root.clientWidth;
      const H0 = root.clientHeight;
      const wFrac = W0 < 520 ? 0.9 : W0 < 1024 ? 0.82 : 0.7;
      // Cap height at 44% of stage so the fallen floor card (top + ~1.52*h) always clears the bottom bar cleanly!
      const h = Math.max(120, Math.min((W0 * wFrac) / aspect, H0 * 0.44, 480));
      const w = h * aspect;
      const top = H0 * 0.42 - 0.46 * h;
      geo.current = { h, gap: 0.24 * h };
      scene.style.perspective = `${6 * h}px`;
      scene.style.perspectiveOrigin = `50% ${top - 1.58 * h}px`;
      root.style.setProperty("--td-w", `${w}px`);
      root.style.setProperty("--td-h", `${h}px`);
      root.style.setProperty("--td-top", `${top}px`);
      paint();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, [aspect, paint]);

  const api = React.useRef<{
    step: (dir: 1 | -1) => void;
    goToIndex: (index: number) => void;
    pushTo: (to: number) => void;
  }>({
    step: () => {},
    goToIndex: () => {},
    pushTo: () => {},
  });
  const dragged = React.useRef(false);

  // Sync external scroll-driven position cleanly into the easing target
  React.useEffect(() => {
    if (typeof controlledPos === "number") {
      api.current.pushTo(controlledPos);
    }
  }, [controlledPos]);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || n === 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = state.current;
    let rafId: number | null = null;
    let lastTime = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let acc = 0;

    const tick = (now: number) => {
      if (!lastTime) lastTime = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const target = targetRef.current;
      const diff = target - s.pos;
      const dist = Math.abs(diff);
      // Smooth gravity-paced follow so the drop & landing bounce always play visibly
      const speed = dist > 1.4 ? 5.2 : 6.4;
      s.pos += diff * (1 - Math.exp(-dt * speed));

      if (dist < 1.0e-3) {
        s.pos = target;
        rafId = null;
        lastTime = 0;
        paint();
        return;
      }

      paint();
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId === null) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const push = (to: number, clampStep = true) => {
      targetRef.current = clampStep
        ? Math.max(Math.round(s.pos) - 3, Math.min(Math.round(s.pos) + 3, to))
        : to;
      if (reduce) {
        s.pos = targetRef.current;
        paint();
      } else {
        startLoop();
      }
    };

    const settle = (bias = 0) => {
      const target = targetRef.current;
      push(
        bias > 0
          ? Math.floor(target + 0.7)
          : bias < 0
            ? Math.ceil(target - 0.7)
            : Math.round(target)
      );
    };

    // Purely endless forward & backward stepping (never snaps backward on wrap!)
    api.current.step = (dir) => {
      const current = Math.round(targetRef.current);
      push(current + dir, false);
    };

    // Always advance smoothly forward to the requested project index
    api.current.goToIndex = (index) => {
      if (n <= 0) return;
      const current = Math.round(targetRef.current);
      const currentWrapped = wrap(current, n);
      const targetWrapped = wrap(index, n);
      const forwardDelta = (targetWrapped - currentWrapped + n) % n;
      if (forwardDelta === 0) return;
      push(current + forwardDelta, false);
    };

    api.current.pushTo = (to) => push(to, false);

    if (stepRef) {
      stepRef.current = {
        step: api.current.step,
        goToIndex: api.current.goToIndex,
      };
    }

    const onWheel = (e: WheelEvent) => {
      if (!allowWheel) return;
      e.preventDefault();
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? root.clientHeight : 1;
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * scale;
      if (reduce) {
        acc += d;
        while (Math.abs(acc) >= scrollPerCard) {
          const dir = Math.sign(acc);
          acc -= dir * scrollPerCard;
          push(targetRef.current + dir);
        }
        return;
      }
      push(targetRef.current + d / scrollPerCard);
      clearTimeout(idle);
      idle = setTimeout(() => settle(Math.sign(d)), 140);
    };

    let drag: { id: number; x: number; y: number; travel: number; last: number; axis: "x" | "y" | null } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0, last: 0, axis: null };
      dragged.current = false;
      clearTimeout(idle);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = drag.x - e.clientX;
      const dy = drag.y - e.clientY;
      if (!drag.axis && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        drag.axis =
          e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx) ? "y" : "x";
      }
      if (drag.axis === "y") return;
      drag.x = e.clientX;
      drag.y = e.clientY;
      const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
      drag.travel += Math.abs(delta);
      if (delta) drag.last = Math.sign(delta);
      if (drag.travel > 6 && !dragged.current) {
        dragged.current = true;
        root.setPointerCapture(e.pointerId);
      }
      if (dragged.current && !reduce) push(targetRef.current + delta / (geo.current.h * 0.95));
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (dragged.current) {
        if (reduce) push(Math.round(targetRef.current) + (drag.last || 0));
        else settle(drag.last);
      }
      drag = null;
    };

    if (allowWheel) {
      root.addEventListener("wheel", onWheel, { passive: false });
    }
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    paint();

    return () => {
      clearTimeout(idle);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (allowWheel) {
        root.removeEventListener("wheel", onWheel);
      }
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
    };
  }, [n, scrollPerCard, allowWheel, paint, stepRef]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      api.current.step(1);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      api.current.step(-1);
    }
  };

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={onKey}
      className={[
        "td-root relative w-full overflow-hidden outline-none select-none touch-pan-y",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ height, background, ...style }}
    >
      <style>{`
        .td-scene { position: absolute; inset: 0; transform-style: preserve-3d; }
        .td-card {
          position: absolute; left: 50%; top: var(--td-top);
          width: var(--td-w); height: var(--td-h); margin-left: calc(var(--td-w) / -2);
          transform-origin: 50% 100%; transform-style: preserve-3d;
          will-change: transform, opacity;
          cursor: pointer;
        }
        .td-face {
          position: absolute; inset: 0;
          backface-visibility: hidden; -webkit-backface-visibility: hidden;
          overflow: hidden;
        }
        .td-face-front {
          background: #e9e6de;
          transform: translateZ(0.5px);
          box-shadow: 0 0 0 1px rgba(20, 19, 20, 0.14), 0 14px 32px rgba(20, 19, 20, 0.14);
        }
        .td-face-front .td-bg-img {
          display: block; width: 100%; height: 100%; max-width: none;
          object-fit: cover; object-position: 50% 20%; pointer-events: none;
        }
        .td-logo-img {
          display: block; height: 38px; width: auto; max-width: 220px;
          object-fit: contain; object-position: left center;
          filter: brightness(0) invert(1); pointer-events: none;
        }
        @media (min-width: 640px) {
          .td-logo-img { height: 50px; max-width: 290px; }
        }
        @media (min-width: 1024px) {
          .td-logo-img { height: 58px; max-width: 340px; }
        }
        .td-face-front::after {
          content: ""; position: absolute; inset: 0; pointer-events: none;
          background: #000; opacity: var(--td-shade, 0);
        }
        .td-face-back {
          transform: rotateX(180deg) translateZ(0.5px);
          background: #e9e6de;
          box-shadow: 0 0 0 1px rgba(20, 19, 20, 0.14), 0 12px 28px rgba(20, 19, 20, 0.12);
        }
        .td-face-back .td-bg-img {
          display: block; width: 100%; height: 100%; max-width: none;
          object-fit: cover; object-position: 50% 20%; pointer-events: none;
        }
        .td-face-back::after {
          content: ""; position: absolute; inset: 0; pointer-events: none;
          background: #000; opacity: var(--td-shade, 0.08);
        }
        .td-root:focus-visible { box-shadow: inset 0 0 0 2px #141314; }
      `}</style>
      <div ref={sceneRef} className="td-scene">
        {Array.from({ length: pool }, (_, j) => (
          <div
            key={j}
            ref={(el) => {
              cardRefs.current[j] = el;
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (dragged.current) return;
              if (onCardClick && n > 0) {
                const k = slotK.current[j];
                const idx = typeof k === "number" ? wrap(k, n) : wrap(Math.round(state.current.pos), n);
                onCardClick(idx);
              } else {
                api.current.step(1);
              }
            }}
            className="td-card"
          >
            {/* Front face: clean photo + bold white logo + crisp category label */}
            <div className="td-face td-face-front">
              <img
                ref={(el) => {
                  imgRefs.current[j] = el;
                }}
                alt=""
                width={960}
                height={Math.round(960 / aspect)}
                className="td-bg-img"
                draggable={false}
                decoding="async"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 px-5 pb-5 pt-20 sm:px-8 sm:pb-7"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(20,19,20,0) 0%, rgba(20,19,20,0.75) 100%)",
                }}
              >
                <img
                  ref={(el) => {
                    logoRefs.current[j] = el;
                  }}
                  alt=""
                  className="td-logo-img"
                  draggable={false}
                />
                <span
                  ref={(el) => {
                    catRefs.current[j] = el;
                  }}
                  className="font-mono text-xs sm:text-[13px] font-medium tracking-[0.18em] text-white/95 uppercase"
                />
              </div>
            </div>
            {/* Back face: mirrors exact photo, logo & category so iOS Safari fallen cards match desktop 1:1 */}
            <div className="td-face td-face-back" aria-hidden="true">
              <img
                ref={(el) => {
                  backImgRefs.current[j] = el;
                }}
                alt=""
                width={960}
                height={Math.round(960 / aspect)}
                className="td-bg-img"
                draggable={false}
                decoding="async"
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 px-5 pb-5 pt-20 sm:px-8 sm:pb-7"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(20,19,20,0) 0%, rgba(20,19,20,0.75) 100%)",
                }}
              >
                <img
                  ref={(el) => {
                    backLogoRefs.current[j] = el;
                  }}
                  alt=""
                  className="td-logo-img"
                  draggable={false}
                />
                <span
                  ref={(el) => {
                    backCatRefs.current[j] = el;
                  }}
                  className="font-mono text-xs sm:text-[13px] font-medium tracking-[0.18em] text-white/95 uppercase"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">
        {n} proyectos. Haz scroll, arrastra, haz clic o usa las flechas para explorarlos.
      </span>
    </div>
  );
}
