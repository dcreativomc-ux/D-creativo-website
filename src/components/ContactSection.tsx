"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import SocialParticleChamber from "@/components/SocialParticleChamber";
import { useLanguage } from "@/context/LanguageContext";

const NAME_REGEX = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ\s'-]+$/;
const EMAIL_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@(?:(?=[a-zA-Z0-9-]*[a-zA-Z])[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

function sanitizePlainText(value: string, maxLen: number): string {
  return value
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .slice(0, maxLen);
}

function sanitizePhone(value: string): string {
  return value.replace(/[^0-9+\s()-]/g, "").slice(0, 22);
}

function validateName(value: string, lang: "es" | "en"): string | null {
  const trimmed = value.trim();
  if (!trimmed) return lang === "es" ? "Ingresa tu nombre." : "Enter your name.";
  if (!NAME_REGEX.test(trimmed)) {
    return lang === "es" ? "Solo letras y espacios." : "Letters and spaces only.";
  }
  if (trimmed.length < 2) {
    return lang === "es" ? "Mínimo 2 letras." : "At least 2 characters.";
  }
  return null;
}

function validatePhone(value: string, lang: "es" | "en"): string | null {
  const digits = value.replace(/\D/g, "");
  if (!digits) return lang === "es" ? "Ingresa tu teléfono." : "Enter your phone.";
  if (digits.length < 10 || digits.length > 15) {
    return lang === "es" ? "10 a 15 dígitos." : "10 to 15 digits.";
  }
  return null;
}

function validateEmail(value: string, lang: "es" | "en"): string | null {
  const trimmed = value.trim();
  if (!trimmed) return lang === "es" ? "Ingresa tu correo." : "Enter your email.";
  if (!EMAIL_REGEX.test(trimmed)) {
    return lang === "es" ? "Correo inválido." : "Invalid email address.";
  }
  return null;
}

function validateMessage(value: string, lang: "es" | "en"): string | null {
  const trimmed = value.trim();
  if (!trimmed) return lang === "es" ? "Cuéntanos brevemente tu idea." : "Tell us briefly about your idea.";
  if (trimmed.length < 10) {
    return lang === "es" ? "Al menos 10 caracteres." : "At least 10 characters.";
  }
  return null;
}

const SERVICE_OPTIONS = [
  { value: "produccion-audiovisual", label: { es: "Producción audiovisual", en: "Audiovisual production" } },
  { value: "marketing-comunicacion", label: { es: "Marketing y comunicación", en: "Marketing & communication" } },
  { value: "desarrollo-web", label: { es: "Desarrollo web", en: "Web development" } },
  { value: "soluciones-impresas", label: { es: "Soluciones impresas", en: "Print solutions" } },
  { value: "consultoria-legal", label: { es: "Consultoría legal de marca", en: "Brand legal advisory" } },
  { value: "otro", label: { es: "Otro proyecto", en: "Other project" } },
];

const SERVICE_SLUG_MAP: Record<string, string> = {
  "produccion-audiovisual": "produccion-audiovisual",
  "marketing-y-comunicacion": "marketing-comunicacion",
  "marketing-comunicacion": "marketing-comunicacion",
  "desarrollo-web": "desarrollo-web",
  "soluciones-impresas": "soluciones-impresas",
  "consultoria-legal-de-marca": "consultoria-legal",
  "consultoria-legal": "consultoria-legal",
  otro: "otro",
};

type FieldName = "nombre" | "telefono" | "email" | "mensaje";

export default function ContactSection() {
  const { lang } = useLanguage();

  const [entered, setEntered] = useState(false);
  const [focusedField, setFocusedField] = useState<FieldName | null>(null);
  const [formData, setFormData] = useState({
    nombre: "",
    telefono: "",
    email: "",
    servicio: "",
    mensaje: "",
  });

  // Preselect service if navigated from a service detail page (?servicio=...)
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("servicio");
    if (param && SERVICE_SLUG_MAP[param]) {
      setFormData((prev) => ({ ...prev, servicio: SERVICE_SLUG_MAP[param] }));
    }
  }, []);

  const [errors, setErrors] = useState<Record<FieldName, string | null>>({
    nombre: null,
    telefono: null,
    email: null,
    mensaje: null,
  });

  const [touched, setTouched] = useState<Record<FieldName, boolean>>({
    nombre: false,
    telefono: false,
    email: false,
    mensaje: false,
  });

  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [emailCopied, setEmailCopied] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const magneticBtnRef = useRef<HTMLButtonElement | null>(null);

  // Smooth staggered reveal on mount
  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // Auto-grow single-line editorial textarea smoothly
  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(180, Math.max(40, el.scrollHeight))}px`;
  };

  const handleMagneticMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = magneticBtnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width * 0.5)) / (rect.width * 0.5);
    const dy = (e.clientY - (rect.top + rect.height * 0.5)) / (rect.height * 0.5);
    el.style.transform = `translate3d(${dx * 8}px, ${dy * 5}px, 0)`;
  };

  const handleMagneticLeave = () => {
    const el = magneticBtnRef.current;
    if (!el) return;
    el.style.transform = "translate3d(0px, 0px, 0)";
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText("contact@dcreativo.mx");
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      window.location.href = "mailto:contact@dcreativo.mx";
    }
  };

  const runValidator = (field: FieldName, value: string): string | null => {
    switch (field) {
      case "nombre":
        return validateName(value, lang);
      case "telefono":
        return validatePhone(value, lang);
      case "email":
        return validateEmail(value, lang);
      case "mensaje":
        return validateMessage(value, lang);
    }
  };

  const handleFieldChange = (field: FieldName, rawValue: string) => {
    let clean = rawValue;
    if (field === "nombre") clean = sanitizePlainText(rawValue, 80);
    else if (field === "telefono") clean = sanitizePhone(rawValue);
    else if (field === "email") clean = sanitizePlainText(rawValue, 120).replace(/\s/g, "");
    else if (field === "mensaje") clean = sanitizePlainText(rawValue, 2000);

    setFormData((prev) => ({ ...prev, [field]: clean }));

    if (!clean.trim()) {
      setErrors((prev) => ({ ...prev, [field]: null }));
      return;
    }

    if (touched[field] || errors[field]) {
      setErrors((prev) => {
        const next = {
          ...prev,
          [field]: runValidator(field, clean),
        };
        if (field === "telefono" && !next.telefono && !formData.email.trim()) {
          next.email = null;
        }
        if (field === "email" && !next.email && !formData.telefono.trim()) {
          next.telefono = null;
        }
        return next;
      });
    }
  };

  const handleBlur = (field: FieldName) => {
    setFocusedField((prev) => (prev === field ? null : prev));
    if (!formData[field].trim()) {
      setErrors((prev) => ({ ...prev, [field]: null }));
      return;
    }
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: runValidator(field, formData[field]) }));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const hasPhone = Boolean(formData.telefono.trim());
    const hasEmail = Boolean(formData.email.trim());
    const missingContactMsg =
      lang === "es"
        ? "Ingresa tu teléfono o tu correo."
        : "Enter your phone or email.";

    const nextErrors: Record<FieldName, string | null> = {
      nombre: validateName(formData.nombre, lang),
      telefono: !hasPhone && !hasEmail
        ? missingContactMsg
        : hasPhone
          ? validatePhone(formData.telefono, lang)
          : null,
      email: !hasPhone && !hasEmail
        ? missingContactMsg
        : hasEmail
          ? validateEmail(formData.email, lang)
          : null,
      mensaje: validateMessage(formData.mensaje, lang),
    };

    setTouched({ nombre: true, telefono: true, email: true, mensaje: true });
    setErrors(nextErrors);

    if (Object.values(nextErrors).some(Boolean)) {
      setStatus("idle");
      return;
    }

    setStatus("loading");
    setFeedbackMessage("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: formData.nombre.trim(),
          telefono: formData.telefono.trim(),
          email: formData.email.trim(),
          servicio: formData.servicio,
          mensaje: formData.mensaje.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error ||
            (lang === "es"
              ? "No pudimos enviar tu mensaje."
              : "Could not send your message.")
        );
      }

      setStatus("success");
      setFormData({ nombre: "", telefono: "", email: "", servicio: "", mensaje: "" });
      setTouched({ nombre: false, telefono: false, email: false, mensaje: false });
      setErrors({ nombre: null, telefono: null, email: null, mensaje: null });
      if (textareaRef.current) textareaRef.current.style.height = "40px";
    } catch (err: unknown) {
      console.error(err);
      setStatus("error");
      setFeedbackMessage(
        err instanceof Error
          ? err.message
          : lang === "es"
            ? "Error al enviar. Inténtalo de nuevo."
            : "Error sending. Please try again."
      );
    }
  };

  const isFieldLifted = (field: FieldName) =>
    focusedField === field || formData[field].length > 0;

  const ctaLabel =
    status === "loading"
      ? lang === "es"
        ? "Enviando..."
        : "Sending..."
      : lang === "es"
        ? "Enviar mensaje"
        : "Send message";

  return (
    <section
      aria-label={lang === "es" ? "Contacto D-CREATIVO" : "Contact D-CREATIVO"}
      className="relative z-10 min-h-[100svh] w-full bg-[#141314] text-[#eeeeee] shadow-[0_28px_70px_rgba(0,0,0,0.55)]"
    >
      <div
        className="mx-auto grid min-h-[100svh] w-full max-w-[1680px] grid-cols-1 lg:grid-cols-[1.06fr_0.94fr] items-center gap-4 sm:gap-8 lg:gap-12"
        style={{
          paddingLeft: "clamp(16px, 3vw, 56px)",
          paddingRight: "clamp(20px, 4vw, 72px)",
        }}
      >
        {/* ═══ LEFT COLUMN: Seamless 3D Social Particle Chamber ═══ */}
        <div className="relative flex items-center justify-center pt-20 sm:pt-24 lg:pt-12 pb-0 lg:pb-6">
          <div className="relative h-[46svh] min-h-[340px] max-h-[460px] sm:h-[58svh] sm:max-h-[560px] lg:h-[calc(100svh-80px)] lg:max-h-none w-full">
            <SocialParticleChamber />
          </div>
        </div>

        {/* ═══ RIGHT COLUMN: Awwwards-Style Minimal Underline Form + Magnetic Kinetic CTA ═══ */}
        <div className="flex flex-col justify-center pb-20 pt-2 sm:pb-24 lg:py-24">
          <div className="w-full max-w-[540px] mx-auto lg:mx-0">
            {/* Clean Sculptural Headline with Staggered Clip-Mask Reveal */}
            <h1 className="font-sans text-4xl sm:text-5xl xl:text-[64px] font-normal tracking-[-0.045em] leading-[0.98] text-[#ffffff]">
              <span className="block overflow-hidden pb-1">
                <span
                  className="block transition-transform duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: entered ? "translateY(0%)" : "translateY(110%)" }}
                >
                  {lang === "es" ? "Hablemos" : "Let's talk"}
                </span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span
                  className="block text-[#e6d4be] transition-transform duration-1000 delay-100 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ transform: entered ? "translateY(0%)" : "translateY(110%)" }}
                >
                  {lang === "es" ? "de tu idea." : "about it."}
                </span>
              </span>
            </h1>

            {status === "success" ? (
              /* Fluid Typographic Confirmation State */
              <div className="mt-14 space-y-8">
                <div className="flex items-center gap-4">
                  <svg
                    viewBox="0 0 32 32"
                    className="h-8 w-8 stroke-[#e6d4be] fill-none stroke-[1.4]"
                    aria-hidden="true"
                  >
                    <path d="M6 16.5L13 23.5L26 9.5" />
                  </svg>
                  <p className="font-sans text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-white">
                    {lang === "es" ? "Mensaje recibido." : "Message received."}
                  </p>
                </div>

                <p className="max-w-[380px] font-sans text-sm leading-relaxed text-white/55">
                  {lang === "es"
                    ? "Gracias por escribirnos. Te respondemos muy pronto."
                    : "Thanks for reaching out. We'll reply very soon."}
                </p>

                <button
                  type="button"
                  onClick={() => setStatus("idle")}
                  className="group inline-flex cursor-pointer items-center gap-3 font-mono text-[11px] tracking-[0.22em] uppercase text-[#e6d4be] transition-opacity hover:opacity-80"
                >
                  <span className="h-[1px] w-6 bg-[#e6d4be] transition-all duration-300 group-hover:w-10" />
                  <span>{lang === "es" ? "Enviar otro" : "Send another"}</span>
                </button>
              </div>
            ) : (
              /* Pure Underline-Only Editorial Form (Zero Boxes, Zero Clutter) */
              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-11 sm:mt-14 space-y-9"
              >
                {/* 01 · Nombre */}
                <div className="relative">
                  <label
                    htmlFor="contact-nombre"
                    className={`pointer-events-none absolute left-0 top-2.5 origin-left transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isFieldLifted("nombre")
                        ? "-translate-y-6 font-mono text-[10px] tracking-[0.22em] uppercase text-[#e6d4be]"
                        : "translate-y-0 font-sans text-base sm:text-lg font-normal text-white/35"
                    }`}
                  >
                    {lang === "es" ? "Tu nombre" : "Your name"}
                  </label>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-0 top-3 font-mono text-[10px] tracking-[0.18em] transition-colors duration-300 ${
                      focusedField === "nombre" ? "text-[#e6d4be]" : "text-white/20"
                    }`}
                  >
                    01
                  </span>
                  <input
                    id="contact-nombre"
                    name="nombre"
                    type="text"
                    autoComplete="name"
                    required
                    value={formData.nombre}
                    onFocus={() => setFocusedField("nombre")}
                    onChange={(e) => handleFieldChange("nombre", e.target.value)}
                    onBlur={() => handleBlur("nombre")}
                    disabled={status === "loading"}
                    aria-invalid={Boolean(errors.nombre)}
                    className="w-full bg-transparent pb-3 pt-2 pr-8 font-sans text-base sm:text-lg font-normal text-white outline-none disabled:opacity-50"
                  />
                  {/* Hairline Track + Animated Focus Sweep */}
                  <div className="relative h-[1px] w-full bg-white/14 overflow-hidden">
                    <span
                      className={`absolute inset-0 origin-left transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] ${
                        errors.nombre
                          ? "scale-x-100 bg-rose-400"
                          : focusedField === "nombre"
                            ? "scale-x-100 bg-[#e6d4be]"
                            : formData.nombre.trim()
                              ? "scale-x-100 bg-white/35"
                              : "scale-x-0 bg-[#e6d4be]"
                      }`}
                    />
                  </div>
                  {errors.nombre && (
                    <p className="mt-2 font-mono text-[10px] tracking-[0.06em] text-rose-400">
                      {errors.nombre}
                    </p>
                  )}
                </div>

                {/* 02 & 03 · Teléfono + Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-9">
                  {/* 02 · Teléfono */}
                  <div className="relative">
                    <label
                      htmlFor="contact-telefono"
                      className={`pointer-events-none absolute left-0 top-2.5 origin-left transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isFieldLifted("telefono")
                          ? "-translate-y-6 font-mono text-[10px] tracking-[0.22em] uppercase text-[#e6d4be]"
                          : "translate-y-0 font-sans text-base sm:text-lg font-normal text-white/35"
                      }`}
                    >
                      {lang === "es" ? "Teléfono" : "Phone"}
                    </label>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute right-0 top-3 font-mono text-[10px] tracking-[0.18em] transition-colors duration-300 ${
                        focusedField === "telefono" ? "text-[#e6d4be]" : "text-white/20"
                      }`}
                    >
                      02
                    </span>
                    <input
                      id="contact-telefono"
                      name="telefono"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={formData.telefono}
                      onFocus={() => setFocusedField("telefono")}
                      onChange={(e) => handleFieldChange("telefono", e.target.value)}
                      onBlur={() => handleBlur("telefono")}
                      disabled={status === "loading"}
                      aria-invalid={Boolean(errors.telefono)}
                      className="w-full bg-transparent pb-3 pt-2 pr-8 font-sans text-base sm:text-lg font-normal text-white outline-none disabled:opacity-50"
                    />
                    <div className="relative h-[1px] w-full bg-white/14 overflow-hidden">
                      <span
                        className={`absolute inset-0 origin-left transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] ${
                          errors.telefono
                            ? "scale-x-100 bg-rose-400"
                            : focusedField === "telefono"
                              ? "scale-x-100 bg-[#e6d4be]"
                              : formData.telefono.trim()
                                ? "scale-x-100 bg-white/35"
                                : "scale-x-0 bg-[#e6d4be]"
                        }`}
                      />
                    </div>
                    {errors.telefono && (
                      <p className="mt-2 font-mono text-[10px] tracking-[0.06em] text-rose-400">
                        {errors.telefono}
                      </p>
                    )}
                  </div>

                  {/* 03 · Email */}
                  <div className="relative">
                    <label
                      htmlFor="contact-email"
                      className={`pointer-events-none absolute left-0 top-2.5 origin-left transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                        isFieldLifted("email")
                          ? "-translate-y-6 font-mono text-[10px] tracking-[0.22em] uppercase text-[#e6d4be]"
                          : "translate-y-0 font-sans text-base sm:text-lg font-normal text-white/35"
                      }`}
                    >
                      Email
                    </label>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute right-0 top-3 font-mono text-[10px] tracking-[0.18em] transition-colors duration-300 ${
                        focusedField === "email" ? "text-[#e6d4be]" : "text-white/20"
                      }`}
                    >
                      03
                    </span>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={formData.email}
                      onFocus={() => setFocusedField("email")}
                      onChange={(e) => handleFieldChange("email", e.target.value)}
                      onBlur={() => handleBlur("email")}
                      disabled={status === "loading"}
                      aria-invalid={Boolean(errors.email)}
                      className="w-full bg-transparent pb-3 pt-2 pr-8 font-sans text-base sm:text-lg font-normal text-white outline-none disabled:opacity-50"
                    />
                    <div className="relative h-[1px] w-full bg-white/14 overflow-hidden">
                      <span
                        className={`absolute inset-0 origin-left transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] ${
                          errors.email
                            ? "scale-x-100 bg-rose-400"
                            : focusedField === "email"
                              ? "scale-x-100 bg-[#e6d4be]"
                              : formData.email.trim()
                                ? "scale-x-100 bg-white/35"
                                : "scale-x-0 bg-[#e6d4be]"
                        }`}
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-2 font-mono text-[10px] tracking-[0.06em] text-rose-400">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                {/* 04 · Servicio de interés */}
                <div className="relative">
                  <label
                    htmlFor="contact-servicio"
                    className="block pb-2 font-mono text-[10px] tracking-[0.22em] uppercase text-[#e6d4be]"
                  >
                    {lang === "es" ? "Servicio de interés" : "Service of interest"}
                  </label>
                  <select
                    id="contact-servicio"
                    name="servicio"
                    value={formData.servicio}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, servicio: e.target.value }))
                    }
                    disabled={status === "loading"}
                    className="w-full cursor-pointer appearance-none bg-transparent pb-3 pt-1 pr-8 font-sans text-base sm:text-lg font-normal text-white outline-none disabled:opacity-50"
                  >
                    <option value="" className="bg-[#1c1b1c] text-white/70">
                      {lang === "es" ? "Selecciona un servicio (opcional)" : "Select a service (optional)"}
                    </option>
                    {SERVICE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#1c1b1c] text-white">
                        {opt.label[lang]}
                      </option>
                    ))}
                  </select>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-8 font-mono text-[10px] text-white/40"
                  >
                    04
                  </span>
                  <div className="relative h-[1px] w-full bg-white/14" />
                </div>

                {/* 05 · Mensaje (Auto-growing clean underline) */}
                <div className="relative">
                  <label
                    htmlFor="contact-mensaje"
                    className={`pointer-events-none absolute left-0 top-2.5 origin-left transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isFieldLifted("mensaje")
                        ? "-translate-y-6 font-mono text-[10px] tracking-[0.22em] uppercase text-[#e6d4be]"
                        : "translate-y-0 font-sans text-base sm:text-lg font-normal text-white/35"
                    }`}
                  >
                    {lang === "es" ? "Cuéntanos tu proyecto" : "Tell us about your project"}
                  </label>
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-0 top-3 font-mono text-[10px] tracking-[0.18em] transition-colors duration-300 ${
                      focusedField === "mensaje" ? "text-[#e6d4be]" : "text-white/20"
                    }`}
                  >
                    04
                  </span>
                  <textarea
                    ref={textareaRef}
                    id="contact-mensaje"
                    name="mensaje"
                    rows={1}
                    required
                    value={formData.mensaje}
                    onFocus={() => setFocusedField("mensaje")}
                    onChange={(e) => {
                      handleFieldChange("mensaje", e.target.value);
                      resizeTextarea(e.target);
                    }}
                    onBlur={() => handleBlur("mensaje")}
                    disabled={status === "loading"}
                    aria-invalid={Boolean(errors.mensaje)}
                    className="block w-full resize-none overflow-hidden bg-transparent pb-3 pt-2 pr-8 font-sans text-base sm:text-lg font-normal leading-relaxed text-white outline-none disabled:opacity-50"
                  />
                  <div className="relative h-[1px] w-full bg-white/14 overflow-hidden">
                    <span
                      className={`absolute inset-0 origin-left transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] ${
                        errors.mensaje
                          ? "scale-x-100 bg-rose-400"
                          : focusedField === "mensaje"
                            ? "scale-x-100 bg-[#e6d4be]"
                            : formData.mensaje.trim()
                              ? "scale-x-100 bg-white/35"
                              : "scale-x-0 bg-[#e6d4be]"
                      }`}
                    />
                  </div>
                  {errors.mensaje && (
                    <p className="mt-2 font-mono text-[10px] tracking-[0.06em] text-rose-400">
                      {errors.mensaje}
                    </p>
                  )}
                </div>

                {status === "error" && (
                  <p className="font-mono text-xs text-rose-400">{feedbackMessage}</p>
                )}

                {/* ═══ MAGNETIC EDITORIAL SLOT-ROLL CTA ═══ */}
                <div className="pt-4">
                  <button
                    ref={magneticBtnRef}
                    type="submit"
                    disabled={status === "loading"}
                    onPointerMove={handleMagneticMove}
                    onPointerLeave={handleMagneticLeave}
                    className="group/send relative inline-flex cursor-pointer items-center gap-5 bg-[#e6d4be] px-7 py-3.5 text-left text-[#141314] transition-transform duration-300 ease-out hover:bg-white disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {/* Dual-Layer Vertical Slot-Roll Text */}
                    <span className="relative block h-[1.35em] overflow-hidden font-sans text-lg sm:text-xl font-medium tracking-[-0.02em] leading-[1.35]">
                      <span className="block transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/send:-translate-y-full">
                        {ctaLabel}
                      </span>
                      <span
                        aria-hidden="true"
                        className="block transition-transform duration-500 ease-[cubic-bezier(0.76,0,0.24,1)] group-hover/send:-translate-y-full"
                      >
                        {ctaLabel}
                      </span>
                    </span>

                    {/* Morphing Long Architectural Arrow */}
                    <span className="relative flex items-center">
                      {status === "loading" ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <svg
                          viewBox="0 0 64 16"
                          className="h-4 w-12 fill-none stroke-current stroke-[1.3] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/send:translate-x-1.5"
                          aria-hidden="true"
                        >
                          <path d="M0 8H61" />
                          <path d="M54 1.5L61 8L54 14.5" />
                        </svg>
                      )}
                    </span>
                  </button>
                </div>
              </form>
            )}

            {/* Quiet Minimal Direct Links (Larger & clearer) */}
            <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-sm sm:text-base tracking-[0.04em] text-white/65">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="cursor-pointer transition-colors hover:text-[#e6d4be]"
              >
                {emailCopied
                  ? lang === "es"
                    ? "contact@dcreativo.mx · copiado"
                    : "contact@dcreativo.mx · copied"
                  : "contact@dcreativo.mx"}
              </button>
              <span aria-hidden="true" className="text-white/15">
                /
              </span>
              <a
                href="tel:+529581305305"
                className="transition-colors hover:text-[#e6d4be]"
              >
                +52 958 130 5305
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
