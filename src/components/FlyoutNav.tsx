"use client";

import React, { useEffect, useState } from "react";
import { X, ArrowUpRight } from "lucide-react";
import { usePreloader } from "@/context/PreloaderContext";

interface FlyoutNavProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function FlyoutNav({ isOpen, onClose }: FlyoutNavProps) {
  const { triggerPageTransition } = usePreloader();
  const [timeStr, setTimeStr] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const navItems = [
    { num: "01", label: "INICIO", tag: "ÍNDICE" },
    { num: "02", label: "PROYECTOS", tag: "PORTAFOLIO" },
    { num: "03", label: "ESTUDIO", tag: "SOBRE NOSOTROS" },
    { num: "04", label: "ARCHIVO", tag: "LAB / EXPERIMENTOS" },
    { num: "05", label: "CONTACTO", tag: "INICIAR UN PROYECTO" },
  ];

  const handleLinkClick = () => {
    onClose();
    triggerPageTransition();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9000] bg-[#141314] text-[#eeeeee]"
      style={{
        clipPath: isOpen
          ? "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)"
          : "polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)",
      }}
    >
      {/* Background grid */}
      <div className="absolute inset-0 bg-grid-pattern opacity-40 pointer-events-none" />

      {/* Nav Header */}
      <div className="relative z-10 flex items-center justify-between px-6 md:px-12 py-8 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="grid grid-cols-2 gap-1 w-4 h-4">
            <span className="w-1.5 h-1.5 bg-[#e6d4be]" />
            <span className="w-1.5 h-1.5 bg-white" />
            <span className="w-1.5 h-1.5 bg-white" />
            <span className="w-1.5 h-1.5 bg-[#e6d4be]" />
          </div>
          <span className="font-mono text-xs tracking-widest text-white/70">
            DIRECTORIO DE NAVEGACIÓN
          </span>
        </div>

        <button
          onClick={onClose}
          className="flex items-center gap-2 px-4 py-2 rounded-full border border-white/20 hover:border-[#e6d4be] hover:bg-[#e6d4be]/10 transition-all font-mono text-xs text-white"
        >
          <span>CERRAR</span>
          <X className="w-4 h-4 text-[#e6d4be]" />
        </button>
      </div>

      {/* Main Links Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 py-12 md:py-20 grid grid-cols-1 md:grid-cols-12 gap-12 items-center h-[calc(100vh-140px)]">
        <div className="md:col-span-8 flex flex-col justify-center gap-2">
          {navItems.map((item, idx) => (
            <button
              key={item.num}
              onClick={handleLinkClick}
              className="group flex items-baseline justify-between py-3 border-b border-white/5 hover:border-[#e6d4be]/40 text-left transition-all duration-300"
              style={{
                transform: isOpen ? "translateY(0)" : "translateY(40px)",
                opacity: isOpen ? 1 : 0,
                transition: `transform 0.6s cubic-bezier(0.33,1,0.68,1) ${
                  idx * 70 + 200
                }ms, opacity 0.6s ease ${idx * 70 + 200}ms`,
              }}
            >
              <div className="flex items-baseline gap-4 md:gap-8">
                <span className="font-mono text-xs md:text-sm text-[#e6d4be]">
                  {item.num}
                </span>
                <span className="text-3xl md:text-6xl font-normal tracking-tight group-hover:translate-x-3 group-hover:text-[#e6d4be] transition-all duration-300">
                  {item.label}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-block font-mono text-xs text-white/40 group-hover:text-white/80 transition-colors">
                  {item.tag}
                </span>
                <ArrowUpRight className="w-5 h-5 text-white/30 group-hover:text-[#e6d4be] group-hover:rotate-45 transition-all" />
              </div>
            </button>
          ))}
        </div>

        {/* Sidebar Info */}
        <div className="md:col-span-4 flex flex-col justify-between gap-8 md:border-l md:border-white/10 md:pl-10">
          <div className="flex flex-col gap-4">
            <span className="font-mono text-[11px] text-white/40 tracking-wider">
              DISPONIBILIDAD DEL ESTUDIO
            </span>
            <div className="flex items-center gap-2 text-xs font-mono text-white/80">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>ACEPTANDO ENCARGOS T3/T4</span>
            </div>
            <p className="text-xs text-white/50 leading-relaxed font-sans mt-1">
              Creando experiencias digitales interactivas de vanguardia, identidades de marca y diseño computacional.
            </p>
          </div>

          <div className="flex flex-col gap-3 font-mono text-xs text-white/70">
            <span className="text-[11px] text-white/40 tracking-wider">CONTACTO</span>
            <a
              href="mailto:hello@good-fella.studio"
              className="hover:text-[#e6d4be] transition-colors"
            >
              hello@good-fella.studio
            </a>
            <span className="text-white/40">SEDE GLOBAL // UTC-6: {timeStr}</span>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono text-white/50">
            <span className="hover:text-[#e6d4be] cursor-pointer">TWITTER / X</span>
            <span>•</span>
            <span className="hover:text-[#e6d4be] cursor-pointer">INSTAGRAM</span>
            <span>•</span>
            <span className="hover:text-[#e6d4be] cursor-pointer">ARE.NA</span>
          </div>
        </div>
      </div>
    </div>
  );
}
