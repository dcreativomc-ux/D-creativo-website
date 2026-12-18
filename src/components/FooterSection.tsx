"use client";

import React, { useEffect, useRef, useState } from "react";
import InteractiveCtaButton from "./InteractiveCtaButton";
import HandsAsciiCanvas from "./HandsAsciiCanvas";
import FingerSparksCanvas from "./FingerSparksCanvas";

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
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [hoveredLetter, setHoveredLetter] = useState<number | null>(null);

  const handsContainerRef = useRef<HTMLDivElement | null>(null);
  const leftHandRef = useRef<HTMLDivElement | null>(null);
  const rightHandRef = useRef<HTMLDivElement | null>(null);
  const copyrightInnerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId: number | null = null;
    let currentProgress = 0;
    let targetProgress = 0;

    const computeTarget = () => {
      const el = handsContainerRef.current;
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const startTop = vh * 1.15;
      const endTop = vh * 0.14;
      const raw = (startTop - rect.top) / Math.max(1, startTop - endTop);
      return Math.max(0, Math.min(1, raw));
    };

    const applyTransforms = (progress: number) => {
      const eased = 1 - Math.pow(1 - progress, 3);
      const inv = 1 - eased;

      const scale = 1 + inv * 0.32;
      const shiftX = inv * 16;
      const shiftY = inv * 4;

      if (leftHandRef.current) {
        leftHandRef.current.style.transform = `translate3d(${shiftX}%, ${-shiftY}%, 0) scale(${scale})`;
      }
      if (rightHandRef.current) {
        rightHandRef.current.style.transform = `translate3d(${-shiftX}%, ${shiftY}%, 0) scale(${scale})`;
      }
      if (copyrightInnerRef.current) {
        const textProgress = Math.max(0, Math.min(1, (eased - 0.45) / 0.55));
        copyrightInnerRef.current.style.opacity = `${textProgress}`;
        copyrightInnerRef.current.style.transform = `scale(${0.92 + textProgress * 0.08})`;
      }
    };

    const tick = () => {
      const diff = targetProgress - currentProgress;
      if (Math.abs(diff) < 0.001) {
        currentProgress = targetProgress;
        applyTransforms(currentProgress);
        rafId = null;
        return;
      }
      currentProgress += diff * 0.085;
      applyTransforms(currentProgress);
      rafId = requestAnimationFrame(tick);
    };

    const onScrollOrResize = () => {
      targetProgress = computeTarget();
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    };

    targetProgress = computeTarget();
    currentProgress = targetProgress;
    applyTransforms(currentProgress);

    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (rafId !== null) cancelAnimationFrame(rafId);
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
              No te pierdas las próximas actualizaciones.
            </h3>

            <form onSubmit={handleSubmit} noValidate className="w-full">
              <div className="mb-3">
                <input
                  type="text"
                  placeholder="Nombre"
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
                  placeholder="Correo electrónico"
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
                      ? "ENVIANDO..."
                      : status === "success"
                      ? "¡SUSCRITO!"
                      : "SUSCRIBIRSE"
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
                  Cancela tu suscripción en cualquier momento.
                </p>
              )}
            </form>
          </div>

          {/* Right Column: Contact & Legal */}
          <div className="flex w-full flex-col space-y-5 lg:col-start-3 lg:w-fit lg:justify-self-end lg:items-end lg:text-right">
            {/* Emails & Phone */}
            <div className="flex flex-col space-y-2 font-sans text-sm sm:text-base">
              <a
                href="mailto:contact@dcreativo.mx"
                className="inline-block text-[#ffffff] hover:text-[#e6d4be] underline underline-offset-4 decoration-white/40 hover:decoration-[#e6d4be] transition-colors duration-200"
              >
                contact@dcreativo.mx
              </a>
              <a
                href="tel:+529581305305"
                className="inline-block text-[#ffffff] hover:text-[#e6d4be] underline underline-offset-4 decoration-white/40 hover:decoration-[#e6d4be] transition-colors duration-200"
              >
                +52 958 130 5305
              </a>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-4 pt-1 text-[#999999]">
              <div className="flex items-center gap-5">
                <a
                  href="https://www.facebook.com/dcreativo.gerencia"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Facebook"
                  className="text-[#999999] transition-all duration-200 hover:scale-110 hover:text-[#e6d4be]"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                    <path d="M13.7 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.4V10H7.5v3h2.8v8h3.4Z" />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/dcreativo.mx/"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Instagram"
                  className="text-[#999999] transition-all duration-200 hover:scale-110 hover:text-[#e6d4be]"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
                    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
                  </svg>
                </a>
                <a
                  href="https://www.tiktok.com/@dcreativo.mx?is_from_webapp=1&sender_device=pc"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="TikTok"
                  className="text-[#999999] transition-all duration-200 hover:scale-110 hover:text-[#e6d4be]"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                    <path d="M14.6 3c.4 2.2 1.7 3.6 3.9 3.8v3c-1.4 0-2.7-.4-3.9-1.2v6.5a5.3 5.3 0 1 1-4.5-5.2v3.1a2.3 2.3 0 1 0 1.5 2.2V3h3Z" />
                  </svg>
                </a>
              </div>
              <span className="hidden sm:flex items-center gap-2.5 font-mono text-sm text-[#999999]">
                <span className="border border-white/20 bg-[#262628] px-2 py-0.5 text-xs text-[#ffffff]">D</span>
                cambiar colores
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* Middle Section: Michelangelo Hands ASCII Art & Dead-Center Copyright */}
      <div
        ref={handsContainerRef}
        className="relative my-auto h-[260px] w-full overflow-hidden sm:h-[380px] md:h-[440px] lg:h-[480px]"
      >
        {/* Left Hand: Pure white ASCII Art reaching towards center */}
        <div
          ref={leftHandRef}
          className="absolute left-0 top-0 bottom-0 w-[38vw] sm:w-[38vw] md:w-[41vw] max-w-[580px] pointer-events-auto z-10 origin-left will-change-transform"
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
          leftHandRef={leftHandRef}
          rightHandRef={rightHandRef}
        />

        {/* Center Copyright Notice: Pure text centered between fingertips */}
        <div className="absolute left-1/2 top-[62%] sm:top-[64%] z-20 -translate-x-1/2 -translate-y-1/2 pointer-events-none px-4 py-2 w-[min(88vw,340px)] sm:w-auto">
          <div
            ref={copyrightInnerRef}
            className="space-y-1 text-center font-sans text-xs sm:text-sm sm:whitespace-nowrap will-change-transform"
          >
            <p className="text-xs text-[#999999]">© 2026</p>
            <p className="font-medium text-[#eeeeee] tracking-wide">D-CREATIVO.</p>
            <p className="text-xs sm:text-sm text-[#aaaaaa]">Nos encantaría colaborar contigo.</p>
          </div>
        </div>

        {/* Right Hand: Warm ivory ASCII Art reaching towards center */}
        <div
          ref={rightHandRef}
          className="absolute right-0 top-0 bottom-0 w-[38vw] sm:w-[38vw] md:w-[41vw] max-w-[580px] pointer-events-auto z-10 origin-right will-change-transform"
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

      {/* Bottom interactive watermark */}
      <div className="relative z-0 w-full overflow-hidden pointer-events-none select-none text-center pt-6 sm:pt-8 pb-12 sm:pb-4">
        <h1
          className="footer-wordmark pointer-events-auto cursor-crosshair text-[16.2vw] font-black tracking-[-0.05em] leading-[0.76] text-[#242426] uppercase"
          style={{
            fontFamily: "var(--font-geist-sans), sans-serif",
            textTransform: "none",
          }}
          aria-label="D-CREATIVO"
          onPointerLeave={() => setHoveredLetter(null)}
        >
          {Array.from("D-CREATIVO").map((letter, index) => {
            const distance = hoveredLetter === null ? Infinity : Math.abs(hoveredLetter - index);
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
