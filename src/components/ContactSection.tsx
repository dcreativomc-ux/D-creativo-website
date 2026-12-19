"use client";

import Image from "next/image";
import React, { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

export default function ContactSection() {
  const { lang } = useLanguage();
  const [formData, setFormData] = useState({
    nombre: "",
    apellido: "",
    email: "",
    empresa: "",
    servicio: "",
    mensaje: "",
  });

  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedbackMessage, setFeedbackMessage] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setFeedbackMessage("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ocurrió un error al enviar tu mensaje.");
      }

      setStatus("success");
      setFeedbackMessage(
        lang === "es"
          ? "¡Mensaje recibido! Nos pondremos en contacto contigo a la brevedad."
          : "Message received! We'll get back to you shortly."
      );
      setFormData({
        nombre: "",
        apellido: "",
        email: "",
        empresa: "",
        servicio: "",
        mensaje: "",
      });
    } catch (err: unknown) {
      console.error(err);
      setStatus("error");
      const msg = err instanceof Error ? err.message : "Error al enviar el mensaje. Inténtalo de nuevo.";
      setFeedbackMessage(msg);
    }
  };

  return (
    <section
      className="min-h-[100svh] bg-[#e6d4be] px-5 pb-10 pt-24 text-[#141314] sm:px-7 sm:pt-28 lg:px-8"
      style={{ paddingTop: "124px" }}
    >
      <div className="grid gap-10 xl:min-h-[calc(100svh-164px)] xl:grid-cols-[minmax(320px,0.7fr)_1.3fr] xl:gap-16">
        <div className="relative min-h-[360px] overflow-hidden sm:min-h-[500px] xl:min-h-0">
          <Image
            src="/contact.png"
            alt="Retrato del equipo D-CREATIVO"
            fill
            priority
            sizes="(min-width: 1024px) 35vw, 100vw"
            className="object-cover object-center"
          />
        </div>

        <div className="grid content-start gap-x-10 gap-y-14 lg:grid-cols-[0.8fr_1.2fr] lg:grid-rows-[auto_1fr] lg:gap-x-16">
          <h1 className="font-[family-name:var(--font-dm-serif-display)] text-6xl leading-[0.88] tracking-[-0.06em] sm:text-7xl lg:text-[76px]">
            {lang === "es" ? "Hablemos." : "Let's talk."}
          </h1>

          <div className="max-w-xl">
            <p className="font-[family-name:var(--font-dm-serif-display)] text-3xl leading-[1.08] tracking-[-0.035em] sm:text-4xl">
              {lang === "es"
                ? "Cuéntanos sobre tu proyecto. Completa el formulario y nos pondremos en contacto contigo."
                : "Tell us about your project. Fill out the form and we'll be in touch."}
            </p>
          </div>

          <aside className="self-end font-sans text-base leading-6 text-[#141314]/70">
            <p>
              Email:{" "}
              <a
                className="underline underline-offset-4 hover:text-[#141314] transition-colors"
                href="mailto:contact@dcreativo.mx"
              >
                contact@dcreativo.mx
              </a>
            </p>
            <p>
              Tel:{" "}
              <a
                className="underline underline-offset-4 hover:text-[#141314] transition-colors"
                href="tel:+529581305305"
              >
                +52 958 130 5305
              </a>
            </p>
            <p>
              {lang === "es"
                ? "Proyectos, colaboraciones e ideas que merecen existir."
                : "Projects, collaborations, and ideas worth building."}
            </p>
          </aside>

          <form className="w-full" onSubmit={handleSubmit}>
            <h2 className="text-4xl tracking-[-0.045em] sm:text-5xl">
              {lang === "es" ? "Envía un mensaje" : "Send a message"}
            </h2>

            <div className="mt-9 grid gap-x-7 gap-y-8 sm:grid-cols-2">
              <input
                required
                name="nombre"
                value={formData.nombre}
                onChange={handleChange}
                placeholder={lang === "es" ? "Nombre*" : "First name*"}
                disabled={status === "loading"}
                className="border-b border-[#141314]/35 bg-transparent pb-2.5 text-base outline-none placeholder:text-[#141314]/55 focus:border-[#141314] disabled:opacity-60"
              />
              <input
                required
                name="apellido"
                value={formData.apellido}
                onChange={handleChange}
                placeholder={lang === "es" ? "Apellido*" : "Last name*"}
                disabled={status === "loading"}
                className="border-b border-[#141314]/35 bg-transparent pb-2.5 text-base outline-none placeholder:text-[#141314]/55 focus:border-[#141314] disabled:opacity-60"
              />
              <input
                required
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Email*"
                disabled={status === "loading"}
                className="border-b border-[#141314]/35 bg-transparent pb-2.5 text-base outline-none placeholder:text-[#141314]/55 focus:border-[#141314] disabled:opacity-60"
              />
              <input
                name="empresa"
                value={formData.empresa}
                onChange={handleChange}
                placeholder={lang === "es" ? "Empresa" : "Company"}
                disabled={status === "loading"}
                className="border-b border-[#141314]/35 bg-transparent pb-2.5 text-base outline-none placeholder:text-[#141314]/55 focus:border-[#141314] disabled:opacity-60"
              />
              <select
                required
                name="servicio"
                value={formData.servicio}
                onChange={handleChange}
                disabled={status === "loading"}
                className="col-span-full border-b border-[#141314]/35 bg-transparent pb-2.5 text-base text-[#141314] outline-none focus:border-[#141314] disabled:opacity-60"
              >
                <option value="" disabled className="text-[#141314]/55">
                  {lang === "es" ? "Selecciona un servicio*" : "Select a service*"}
                </option>
                <option value="produccion-audiovisual">
                  {lang === "es" ? "Producción audiovisual" : "Audiovisual production"}
                </option>
                <option value="marketing-comunicacion">
                  {lang === "es" ? "Marketing y comunicación" : "Marketing & communication"}
                </option>
                <option value="desarrollo-web">
                  {lang === "es" ? "Desarrollo web" : "Web development"}
                </option>
                <option value="soluciones-impresas">
                  {lang === "es" ? "Soluciones impresas" : "Print solutions"}
                </option>
                <option value="consultoria-legal">
                  {lang === "es" ? "Consultoría legal de marca" : "Trademark & brand law"}
                </option>
                <option value="otro">{lang === "es" ? "Otro proyecto" : "Other project"}</option>
              </select>
              <textarea
                required
                name="mensaje"
                value={formData.mensaje}
                onChange={handleChange}
                placeholder={
                  lang === "es"
                    ? "Cuéntanos más sobre lo que necesitas*"
                    : "Tell us more about what you need*"
                }
                rows={4}
                disabled={status === "loading"}
                className="col-span-full resize-none border-b border-[#141314]/35 bg-transparent pb-2.5 text-base outline-none placeholder:text-[#141314]/55 focus:border-[#141314] disabled:opacity-60"
              />
            </div>

            {/* Feedback alert banner */}
            {status === "success" && (
              <div className="mt-6 border border-[#141314] bg-[#141314] p-4 text-sm font-sans text-[#e6d4be] shadow-md animate-fade-in">
                <p className="font-semibold">{feedbackMessage}</p>
                <p className="text-xs text-[#ffffff]/80 mt-1">Revisa tu bandeja de entrada o spam para cualquier seguimiento.</p>
              </div>
            )}

            {status === "error" && (
              <div className="mt-6 border border-red-800 bg-red-950/20 p-4 text-sm font-sans text-red-900 shadow-md">
                <p className="font-semibold">{feedbackMessage}</p>
                <p className="text-xs text-[#141314]/70 mt-1">
                  También puedes escribirnos directamente a{" "}
                  <a href="mailto:contact@dcreativo.mx" className="underline font-bold">
                    contact@dcreativo.mx
                  </a>
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={status === "loading"}
              className="mt-10 flex w-full items-center justify-center gap-4 bg-[#141314] px-5 py-3 font-mono text-sm font-bold tracking-[0.08em] text-[#ffffff] transition-all hover:bg-[#ffffff] hover:text-[#141314] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === "loading" ? (
                <>
                  {lang === "es" ? "ENVIANDO..." : "SENDING..."}
                  <span className="inline-block animate-spin text-base">⚹</span>
                </>
              ) : status === "success" ? (
                <>
                  {lang === "es" ? "ENVIAR OTRO MENSAJE" : "SEND ANOTHER MESSAGE"}{" "}
                  <span className="text-lg leading-none">+</span>
                </>
              ) : (
                <>
                  {lang === "es" ? "ENVIAR MENSAJE" : "SEND MESSAGE"}{" "}
                  <span className="text-lg leading-none">+</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
