"use client";

import React, { useEffect, useRef, useState } from "react";
import InteractiveCtaButton from "./InteractiveCtaButton";
import HandsAsciiCanvas from "./HandsAsciiCanvas";
import FingerSparksCanvas from "./FingerSparksCanvas";
import { useLanguage } from "@/context/LanguageContext";
import { useColorPalette } from "@/context/ColorPaletteContext";

const NAME_REGEX = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ\s]+$/;
const EMAIL_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@(?:(?=[a-zA-Z0-9-]*[a-zA-Z])[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

function validateName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Por favor ingresa tu nombre.";
  if (!NAME_REGEX.test(trimmed)) {
    return "El nombre solo puede contener letras y espacios (sin números ni símbolos).";
  }
  if (trimmed.length < 2) {
    return "El nombre debe tener al menos 2 letras.";
  }
  return null;
}

function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Por favor ingresa tu correo electrónico.";
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Ingresa un correo con dominio válido (ej. nombre@empresa.mx o .com).";
  }
  return null;
}

export default function FooterSection() {
  const { lang } = useLanguage();
  const { togglePalette } = useColorPalette();
  const [isDKeyPressed, setIsDKeyPressed] = useState(false);
  const [dSparkKey, setDSparkKey] = useState(0);

  // Visually depress the 3D "D" keycap and drop ASCII sparks on keyboard D press
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.matches("input, textarea, select, [contenteditable='true']")) return;
      if (e.key?.toLowerCase() === "d") {
        setIsDKeyPressed(true);
        setDSparkKey((k) => k + 1);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() === "d") setIsDKeyPressed(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [hoveredLetter, setHoveredLetter] = useState<number | null>(null);
  const [autoLetter, setAutoLetter] = useState<number>(0);

  // Infinite letter-by-letter glitch wave across the footer D-CREATIVO wordmark
  useEffect(() => {
    const wordLen = "D-CREATIVO".length;
    let step = 0;
    const interval = setInterval(() => {
      if (step < wordLen) {
        setAutoLetter(step);
      } else {
        setAutoLetter(-1); // brief calm pause before restarting
      }
      step = (step + 1) % (wordLen + 5);
    }, 240);
    return () => clearInterval(interval);
  }, []);

  const handsContainerRef = useRef<HTMLDivElement | null>(null);
  const leftHandRef = useRef<HTMLDivElement | null>(null);
  const rightHandRef = useRef<HTMLDivElement | null>(null);
  const copyrightInnerRef = useRef<HTMLDivElement | null>(null);
  const surgeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollProgressRef = useRef(0);

  const triggerCopyrightSurge = () => {
    const el = copyrightInnerRef.current;
    if (!el || el.classList.contains("opacity-0")) return;
    el.classList.remove("is-copyright-electrified");
    // Restart the shatter-and-reform animation cleanly without React re-renders
    void el.offsetWidth;
    el.classList.add("is-copyright-electrified");
    if (surgeTimeoutRef.current) clearTimeout(surgeTimeoutRef.current);
    surgeTimeoutRef.current = setTimeout(() => {
      el.classList.remove("is-copyright-electrified");
    }, 1200);
  };

  useEffect(() => {
    return () => {
      if (surgeTimeoutRef.current) clearTimeout(surgeTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    const computeAndApply = () => {
      const el = handsContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const startTop = vh * 1.1;
      const endTop = vh * 0.18;
      const raw = (startTop - rect.top) / Math.max(1, startTop - endTop);
      const progress = Math.max(0, Math.min(1, raw));
      scrollProgressRef.current = progress;

      const eased = 1 - Math.pow(1 - progress, 3);
      const inv = 1 - eased;

      const scale = 1 + inv * 0.18;
      const shiftX = inv * 10;
      const shiftY = inv * 2.5;

      if (leftHandRef.current) {
        leftHandRef.current.style.transform = `translate3d(${shiftX}%, ${-shiftY}%, 0) scale(${scale})`;
      }
      if (rightHandRef.current) {
        rightHandRef.current.style.transform = `translate3d(${-shiftX}%, ${shiftY}%, 0) scale(${scale})`;
      }
    };

    computeAndApply();

    window.addEventListener("scroll", computeAndApply, { passive: true });
    window.addEventListener("resize", computeAndApply, { passive: true });

    return () => {
      window.removeEventListener("scroll", computeAndApply);
      window.removeEventListener("resize", computeAndApply);
    };
  }, []);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!value.trim()) {
      setNameError(null);
      return;
    }
    setNameError(validateName(value));
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (!value.trim()) {
      setEmailError(null);
      return;
    }
    setEmailError(validateEmail(value));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const nErr = validateName(name);
    const eErr = validateEmail(email);
    setNameError(nErr);
    setEmailError(eErr);

    if (nErr || eErr) {
      setStatus("idle");
      return;
    }

    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: name.trim(), email: email.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Error al procesar la suscripción.");
      }

      setStatus("success");
      setName("");
      setEmail("");
      setNameError(null);
      setEmailError(null);
      setTimeout(() => setStatus("idle"), 5000);
    } catch (err: unknown) {
      console.error(err);
      setStatus("error");
      const msg = err instanceof Error ? err.message : "Error al procesar la suscripción.";
      setErrorMessage(msg);
      setTimeout(() => setStatus("idle"), 5000);
    }
  };

  return (
    <footer
      className="relative w-full bg-[#141314] text-[#eeeeee] overflow-hidden flex flex-col justify-between pb-0 select-none"
      style={{
        minHeight: "100svh",
        paddingTop: "clamp(60px, 8vh, 96px)",
      }}
    >
      {/* Top 2-Columns Row: Newsletter on left, Contacts on right */}
      <div
        className="relative z-30 w-full"
        style={{
          paddingLeft: "clamp(20px, 2.5vw, 40px)",
          paddingRight: "clamp(20px, 2.5vw, 40px)",
          paddingTop: "clamp(16px, 2vh, 32px)",
        }}
      >
        <div className="grid w-full grid-cols-1 items-start gap-12 lg:grid-cols-[1.2fr_0.7fr_1fr] lg:gap-0">

          {/* Column 1: Newsletter Form & Status (Width 300px) */}
          <div className="w-full max-w-[468px]">
            <h3 className="font-sans text-sm sm:text-base font-medium text-[#ffffff] mb-6 tracking-normal">
              {lang === "es"
                ? "No te pierdas las próximas actualizaciones."
                : "Don't miss our next updates."}
            </h3>

            <form onSubmit={handleSubmit} noValidate className="w-full">
              <div className="mb-3">
                <input
                  type="text"
                  placeholder={lang === "es" ? "Nombre" : "Name"}
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  onBlur={() => name.trim() && setNameError(validateName(name))}
                  disabled={status === "loading"}
                  aria-invalid={Boolean(nameError)}
                  className={`w-full h-12 px-6 bg-[#202022] border text-sm text-[#ffffff] placeholder:text-[#999999] font-sans focus:outline-none transition-colors rounded-none disabled:opacity-50 ${
                    nameError ? "border-rose-400/70 focus:border-rose-400" : "border-white/20 focus:border-white/50"
                  }`}
                />
                {nameError && (
                  <p className="font-sans text-xs text-rose-400 mt-1.5">{nameError}</p>
                )}
              </div>
              <div className="mb-3">
                <input
                  type="email"
                  placeholder={lang === "es" ? "Correo electrónico" : "Email address"}
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  onBlur={() => email.trim() && setEmailError(validateEmail(email))}
                  required
                  disabled={status === "loading"}
                  aria-invalid={Boolean(emailError)}
                  className={`w-full h-12 px-6 bg-[#202022] border text-sm text-[#ffffff] placeholder:text-[#999999] font-sans focus:outline-none transition-colors rounded-none disabled:opacity-50 ${
                    emailError ? "border-rose-400/70 focus:border-rose-400" : "border-white/20 focus:border-white/50"
                  }`}
                />
                {emailError && (
                  <p className="font-sans text-xs text-rose-400 mt-1.5">{emailError}</p>
                )}
              </div>
              <br />
              <div className="w-full">
                <InteractiveCtaButton
                  text={
                    status === "loading"
                      ? lang === "es"
                        ? "ENVIANDO..."
                        : "SENDING..."
                      : status === "success"
                      ? lang === "es"
                        ? "¡SUSCRITO!"
                        : "SUBSCRIBED!"
                      : lang === "es"
                      ? "SUSCRIBIRSE"
                      : "SUBSCRIBE"
                  }
                  variant="white"
                  onClick={() => handleSubmit()}
                />
              </div>

              {status === "success" && (
                <p className="font-sans text-xs text-[#e6d4be] mt-2 font-medium">
                  ¡Gracias por suscribirte! Te hemos enviado la confirmación a tu correo.
                </p>
              )}

              {status === "error" && (
                <p className="font-sans text-xs text-rose-400 mt-2 font-medium">
                  {errorMessage}
                </p>
              )}

              {status === "idle" && (
                <p className="font-sans text-sm text-[#999999] mt-5">
                  {lang === "es"
                    ? "Cancela tu suscripción en cualquier momento."
                    : "Unsubscribe anytime."}
                </p>
              )}
            </form>
          </div>

          {/* Right Column: Bold Editorial Contact & Disruptive Socials */}
          <div className="flex w-full flex-col space-y-6 lg:col-start-3 lg:w-fit lg:justify-self-end lg:items-end lg:text-right">
            {/* Larger Contact Details */}
            <div className="flex flex-col space-y-2.5 font-sans">
              <a
                href="mailto:contact@dcreativo.mx"
                className="group/mail inline-flex items-center gap-2 text-lg sm:text-2xl lg:text-[26px] font-light tracking-[-0.025em] text-[#ffffff] hover:text-[#e6d4be] transition-colors duration-200"
              >
                <span className="border-b border-white/25 pb-0.5 transition-colors duration-200 group-hover/mail:border-[#e6d4be]">
                  contact@dcreativo.mx
                </span>
                <span className="text-sm text-[#e6d4be] opacity-70 transition-transform duration-200 group-hover/mail:translate-x-0.5 group-hover/mail:-translate-y-0.5">
                  ↗
                </span>
              </a>
              <a
                href="tel:+529581305305"
                className="group/tel inline-flex items-center gap-2 lg:justify-end text-lg sm:text-xl lg:text-[22px] font-mono font-normal tracking-[0.04em] text-white/85 hover:text-[#e6d4be] transition-colors duration-200"
              >
                <span>+52 958 130 5305</span>
              </a>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-5 pt-1 text-[#999999]">
              {/* Disruptive Sharp 90° Architectural Social Rows */}
              <div className="flex flex-wrap items-center gap-2.5">
                {[
                  {
                    label: "IG",
                    name: "Instagram",
                    href: "https://www.instagram.com/dcreativo.mx/",
                  },
                  {
                    label: "FB",
                    name: "Facebook",
                    href: "https://www.facebook.com/dcreativo.gerencia",
                  },
                  {
                    label: "TT",
                    name: "TikTok",
                    href: "https://www.tiktok.com/@dcreativo.mx?is_from_webapp=1&sender_device=pc",
                  },
                ].map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={social.name}
                    className="group/soc relative inline-flex items-center gap-2 overflow-hidden rounded-none border border-white/18 bg-[#191819] px-3.5 py-2 font-mono text-[11px] font-medium tracking-[0.18em] uppercase text-white/80 transition-colors duration-200 hover:border-[#e6d4be] hover:text-[#141314]"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 origin-bottom scale-y-0 bg-[#e6d4be] transition-transform duration-300 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/soc:scale-y-100"
                    />
                    <span className="relative z-10">{social.name}</span>
                    <span className="relative z-10 text-[10px] transition-transform duration-200 group-hover/soc:translate-x-0.5 group-hover/soc:-translate-y-0.5">
                      ↗
                    </span>
                  </a>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  togglePalette();
                  setDSparkKey((k) => k + 1);
                }}
                onPointerDown={() => setIsDKeyPressed(true)}
                onPointerUp={() => setIsDKeyPressed(false)}
                onPointerLeave={() => setIsDKeyPressed(false)}
                aria-label={lang === "es" ? "Presiona D para cambiar colores" : "Press D to switch colors"}
                className="group relative flex flex-col items-center gap-2 font-mono text-[10px] tracking-[0.18em] uppercase text-[#88888a] hover:text-[#e6d4be] transition-colors cursor-pointer select-none"
              >
                {/* Sculpted matte-black mechanical keycap (clean, zero LED glow) */}
                <span className="relative flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#080809] p-[2px] shadow-[inset_0_2px_4px_rgba(0,0,0,0.95),0_1px_0_rgba(255,255,255,0.06)]">
                  {/* Keycap body (travels down physically on press) */}
                  <span
                    className={`relative z-10 flex h-full w-full items-center justify-center rounded-[10px] bg-gradient-to-b from-[#343438] via-[#202023] to-[#111113] p-[6px] transition-transform duration-100 ease-out ${
                      isDKeyPressed
                        ? "translate-y-[2px] scale-[0.97] shadow-[inset_0_1px_1px_rgba(255,255,255,0.14),0_1px_2px_rgba(0,0,0,0.9)]"
                        : "translate-y-0 scale-100 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),inset_0_-2px_4px_rgba(0,0,0,0.8),0_2px_4px_rgba(0,0,0,0.9)]"
                    }`}
                  >
                    {/* Concave sculpted top dish */}
                    <span className="flex h-full w-full items-center justify-center rounded-[7px] bg-gradient-to-b from-[#232326] via-[#2d2d31] to-[#3a3a3f] shadow-[inset_0_3px_6px_rgba(0,0,0,0.65),inset_0_-1px_1px_rgba(255,255,255,0.12)] font-sans text-sm font-semibold tracking-tight text-[#e6d4be]/90 group-hover:text-[#ffffff] transition-colors">
                      D
                    </span>
                  </span>

                  {/* Falling ASCII particles dropped with gravity toward the hands */}
                  {dSparkKey > 0 && (
                    <span
                      key={dSparkKey}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-full z-40"
                    >
                      {[
                        { char: "*", x: -28, y: 120, delay: "0ms" },
                        { char: "·", x: 18, y: 145, delay: "40ms" },
                        { char: "+", x: -46, y: 165, delay: "70ms" },
                        { char: "°", x: 34, y: 130, delay: "90ms" },
                        { char: "░", x: -8, y: 185, delay: "120ms" },
                        { char: "✦", x: -62, y: 140, delay: "30ms" },
                        { char: "·", x: 8, y: 160, delay: "150ms" },
                      ].map((sp, i) => (
                        <span
                          key={i}
                          className="absolute left-0 top-0 font-mono text-[11px] leading-none text-[#e6d4be] animate-keycap-ascii-fall"
                          style={
                            {
                              "--kx": `${sp.x}px`,
                              "--ky": `${sp.y}px`,
                              animationDelay: sp.delay,
                            } as React.CSSProperties
                          }
                        >
                          {sp.char}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
                <span className="leading-none">{lang === "es" ? "cambiar color" : "switch color"}</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Middle Section: Michelangelo Hands ASCII Art & Dead-Center Copyright */}
      <div
        ref={handsContainerRef}
        className="relative my-auto h-[260px] w-full overflow-hidden sm:h-[420px] md:h-[480px] lg:h-[clamp(520px,36.1vw,820px)]"
      >
        {/* Left Hand: Pure white ASCII Art reaching towards center */}
        <div
          ref={leftHandRef}
          className="absolute left-0 top-0 bottom-0 w-[38vw] sm:w-[42vw] md:w-[44vw] pointer-events-auto z-10 origin-left will-change-transform [backface-visibility:hidden]"
        >
          <HandsAsciiCanvas
            imageSrc="/hands-left-tight.png"
            align="left"
            color="white"
            cellSize={7.5}
            className="w-full h-full"
          />
        </div>

        {/* Electric arcs & micro-sparks bridging the two index fingers */}
        <FingerSparksCanvas
          containerRef={handsContainerRef}
          scrollProgressRef={scrollProgressRef}
          onFirstBurst={() => {
            const el = copyrightInnerRef.current;
            if (!el) return;
            el.classList.remove("opacity-0");
            el.classList.add("animate-thor-strike");
          }}
          onBurst={triggerCopyrightSurge}
          onVisibilityChange={(visible) => {
            const el = copyrightInnerRef.current;
            if (!el || visible) return;
            el.classList.remove("animate-thor-strike");
            el.classList.remove("is-copyright-electrified");
            el.classList.add("opacity-0");
          }}
        />

        {/* Center Copyright Notice: Shatters outward & reforms on each lightning strike */}
        <div className="absolute left-1/2 top-[62%] sm:top-[64%] z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-none px-4 py-2 w-[min(88vw,340px)] sm:w-auto">
          <div
            ref={copyrightInnerRef}
            className="footer-copyright-charge space-y-1 text-center font-sans text-xs sm:text-sm sm:whitespace-nowrap opacity-0"
          >
            {[
              { text: "© 2026", className: "text-xs text-[#999999]", seed: 11 },
              { text: "D-CREATIVO.", className: "font-medium text-[#eeeeee] tracking-wide", seed: 29 },
              {
                text: lang === "es" ? "Nos encantaría colaborar contigo." : "We'd love to work with you.",
                className: "text-xs sm:text-sm text-[#aaaaaa]",
                seed: 53,
              },
            ].map((line, lineIdx) => {
              const chars = Array.from(line.text);
              const mid = (chars.length - 1) * 0.5;
              return (
                <p key={lineIdx} className={line.className}>
                  {chars.map((ch, idx) => {
                    if (ch === " ") {
                      return <span key={idx} className="inline-block w-[0.28em]">&nbsp;</span>;
                    }
                    // Irregular, subtle fracture: only some characters drift noticeably, others barely twitch
                    const h1 = Math.sin((idx + 1) * 12.9898 + line.seed * 78.233) * 43758.5453;
                    const h2 = Math.sin((idx + 1) * 41.1234 + line.seed * 19.713) * 24634.6345;
                    const h3 = Math.sin((idx + 1) * 93.7192 + line.seed * 37.511) * 18493.2917;
                    const r1 = h1 - Math.floor(h1);
                    const r2 = h2 - Math.floor(h2);
                    const r3 = h3 - Math.floor(h3);
                    const dir = idx < mid ? -1 : idx > mid ? 1 : r1 > 0.5 ? 1 : -1;
                    // Irregular strength multiplier: calm (0.18), mild (0.55), cracked (1.0)
                    const intensity = r3 > 0.8 ? 1.0 : r3 > 0.45 ? 0.52 : 0.16;
                    const sx = Math.round(dir * (2 + r1 * 11) * intensity + (r2 - 0.5) * 4 * intensity);
                    const sy = Math.round(((r2 - 0.5) * 15 - 1) * intensity);
                    const sr = Math.round((r1 - 0.5) * 26 * intensity);
                    const sd = Math.round(r3 * 150 + r2 * 45);
                    return (
                      <span
                        key={idx}
                        className="footer-shatter-char"
                        style={
                          {
                            "--sx": `${sx}px`,
                            "--sy": `${sy}px`,
                            "--sr": `${sr}deg`,
                            "--sd": `${sd}ms`,
                          } as React.CSSProperties
                        }
                      >
                        {ch}
                      </span>
                    );
                  })}
                </p>
              );
            })}
          </div>
        </div>

        {/* Right Hand: Warm ivory ASCII Art reaching towards center */}
        <div
          ref={rightHandRef}
          className="absolute right-0 top-0 bottom-0 w-[38vw] sm:w-[42vw] md:w-[44vw] pointer-events-auto z-10 origin-right will-change-transform [backface-visibility:hidden]"
        >
          <HandsAsciiCanvas
            imageSrc="/hands-right-tight.png"
            align="right"
            color="ivory"
            cellSize={7.5}
            className="w-full h-full"
          />
        </div>
      </div>

      {/* Bottom interactive watermark — spans edge-to-edge */}
      <div className="relative z-0 w-full overflow-hidden pointer-events-none select-none pt-6 sm:pt-8 pb-12 sm:pb-4">
        <h1
          className="footer-wordmark pointer-events-auto cursor-crosshair flex w-full items-baseline justify-between px-0 text-[16.4vw] font-bold tracking-[-0.055em] leading-[0.76] text-[#242426] uppercase"
          style={{
            fontFamily: "var(--font-dm-sans), sans-serif",
            textTransform: "none",
          }}
          aria-label="D-CREATIVO"
          onPointerLeave={() => setHoveredLetter(null)}
        >
          {Array.from("D-CREATIVO").map((letter, index) => {
            const activeIdx = hoveredLetter !== null ? hoveredLetter : autoLetter;
            const distance = activeIdx < 0 ? Infinity : Math.abs(activeIdx - index);
            const effectClass = distance === 0 ? "footer-wordmark-glyph-active" : distance === 1 ? "footer-wordmark-glyph-near" : "";

            return (
              <span
                key={`${letter}-${index}`}
                aria-hidden="true"
                data-glyph={letter}
                className={`footer-wordmark-glyph ${effectClass}`}
                onPointerEnter={() => setHoveredLetter(index)}
              >
                {letter}
              </span>
            );
          })}
        </h1>
      </div>
    </footer>
  );
}
