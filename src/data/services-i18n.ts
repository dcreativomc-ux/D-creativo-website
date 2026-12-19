import type { ServiceItem } from "@/data/services";
import type { Lang } from "@/context/LanguageContext";

type ServiceTranslation = Omit<ServiceItem, "slug" | "number" | "image" | "gallery"> & {
  gallery: { title: string; subtitle: string; tag?: string }[];
};

const SERVICES_EN: Record<string, ServiceTranslation> = {
  "produccion-audiovisual": {
    chapter: "AUDIOVISUAL CHAPTER",
    title: "AUDIOVISUAL PRODUCTION",
    summary:
      "Cinematic video production and commercial photography that elevate brand perception across every touchpoint.",
    description:
      "We plan, direct, and produce visual assets crafted to stop the scroll and communicate the real value of your brand across campaigns, websites, and social media.",
    tags: [
      "COMMERCIAL PHOTOGRAPHY",
      "SOCIAL PHOTOGRAPHY",
      "PROMO VIDEO",
      "CREATIVE PRODUCTION",
    ],
    deliverables: [
      "Product, portrait, and architecture photography",
      "Documentary coverage and corporate events",
      "Reels, social cuts, and brand commercials",
      "Art direction, editing, and color grading",
    ],
    process: [
      {
        step: "01",
        title: "Concept & script",
        detail: "We define visual narrative, references, locations, and shot list.",
      },
      {
        step: "02",
        title: "On-set production",
        detail: "Lighting, camera, and art direction focused on every frame.",
      },
      {
        step: "03",
        title: "Edit & color grade",
        detail: "Rhythmic pacing, sound design, and grading tailored to your brand.",
      },
      {
        step: "04",
        title: "Multi-format delivery",
        detail: "Assets optimized for web, paid ads, reels, and large displays.",
      },
    ],
    gallery: [
      { title: "Commercial Shoot", subtitle: "Product photography", tag: "PHOTO" },
      { title: "Editorial Coverage", subtitle: "Visual direction", tag: "SET" },
      { title: "Brand Campaign", subtitle: "Promo video", tag: "VIDEO" },
      { title: "Executive Portrait", subtitle: "Studio lighting", tag: "PORTRAIT" },
      { title: "Architecture", subtitle: "Interiors & space", tag: "SPACE" },
    ],
  },
  "marketing-y-comunicacion": {
    chapter: "STRATEGY CHAPTER",
    title: "MARKETING & COMMUNICATION",
    summary:
      "Brand strategy, creative direction, and ongoing social management built to drive authority, community, and measurable growth.",
    description:
      "We unite identity, content, and paid media under a single strategy so every post, campaign, and email strengthens your positioning and drives results.",
    tags: [
      "BRAND STRATEGY",
      "DIGITAL CONTENT",
      "CAMPAIGN MANAGEMENT",
      "EMAIL & CRM",
    ],
    deliverables: [
      "Positioning, brand narrative, and communication plan",
      "Monthly editorial calendar and art direction",
      "Targeted paid ads on Meta, TikTok, and Google",
      "Analytics, executive reporting, and ROI optimization",
    ],
    process: [
      {
        step: "01",
        title: "Audit & discovery",
        detail: "We analyze your brand, competitors, audience, and active channels.",
      },
      {
        step: "02",
        title: "Strategy & voice",
        detail: "We define content pillars, editorial tone, and measurable goals.",
      },
      {
        step: "03",
        title: "Creative execution",
        detail: "Design, copywriting, monthly scheduling, and campaign launch.",
      },
      {
        step: "04",
        title: "Measurement & iteration",
        detail: "KPI tracking and continuous optimization grounded in real data.",
      },
    ],
    gallery: [
      { title: "Identity in Action", subtitle: "Brand strategy", tag: "BRANDING" },
      { title: "Visual System", subtitle: "Communication guide", tag: "SYSTEM" },
      { title: "Digital Campaign", subtitle: "Meta Ads & reels", tag: "ADS" },
      { title: "Social Editorial", subtitle: "Art direction", tag: "CONTENT" },
      { title: "Performance", subtitle: "Analytics & CRM", tag: "ROI" },
    ],
  },
  "desarrollo-web": {
    chapter: "TECH CHAPTER",
    title: "WEB DEVELOPMENT",
    summary:
      "Custom, fast, and scalable digital experiences designed to turn visitors into customers.",
    description:
      "We design and engineer websites focused on speed, editorial craft, and conversion—ready to grow with integrations, e-commerce, and technical SEO.",
    tags: [
      "WEB DESIGN",
      "PERFORMANCE",
      "E-COMMERCE",
      "WEB MAINTENANCE",
    ],
    deliverables: [
      "Corporate websites and interactive landing pages",
      "Online stores with integrated payment gateways",
      "Performance tuning and technical SEO",
      "Chatbots, virtual assistants, and ongoing support",
    ],
    process: [
      {
        step: "01",
        title: "UX architecture",
        detail: "Sitemap, information hierarchy, and conversion flows.",
      },
      {
        step: "02",
        title: "Editorial UI design",
        detail: "Visual system, typography, interactive states, and responsive polish.",
      },
      {
        step: "03",
        title: "60fps engineering",
        detail: "Clean Next.js code, GPU animations, and Core Web Vitals optimization.",
      },
      {
        step: "04",
        title: "Launch & support",
        detail: "Mobile/tablet/desktop QA, analytics, and ongoing care.",
      },
    ],
    gallery: [
      { title: "Digital Architecture", subtitle: "Design & engineering", tag: "WEB" },
      { title: "E-Commerce", subtitle: "Catalog & checkout", tag: "STORE" },
      { title: "Performance", subtitle: "Speed & SEO", tag: "SEO" },
      { title: "Editorial Portfolio", subtitle: "Visual storytelling", tag: "CMS" },
      { title: "Integrations", subtitle: "CRM & automation", tag: "API" },
    ],
  },
  "soluciones-impresas": {
    chapter: "EDITORIAL CHAPTER",
    title: "PRINT SOLUTIONS",
    summary:
      "Editorial and graphic pieces crafted with typographic precision and specialty finishes for high-end print production.",
    description:
      "We bring your brand from the digital screen onto paper and physical spaces using papers, inks, and finishes that feel unforgettable to the touch.",
    tags: [
      "EDITORIAL DESIGN",
      "CATALOGS & BROCHURES",
      "PACKAGING",
      "LARGE FORMAT",
    ],
    deliverables: [
      "Corporate catalogs, brochures, and brand dossiers",
      "Structural packaging and product labeling",
      "Executive stationery and commercial signage",
      "Point-of-sale collateral and specialty finishes",
    ],
    process: [
      {
        step: "01",
        title: "Format definition",
        detail: "Scale, physical use, print run, paper stock, and finishes.",
      },
      {
        step: "02",
        title: "Layout & design",
        detail: "Editorial grid, typographic hierarchy, and photo direction.",
      },
      {
        step: "03",
        title: "Rigorous prepress",
        detail: "Color profiles, bleeds, die-lines, and physical press proofs.",
      },
      {
        step: "04",
        title: "Production & delivery",
        detail: "On-press supervision to ensure consistent quality on every piece.",
      },
    ],
    gallery: [
      { title: "Editorial Catalog", subtitle: "Design & layout", tag: "PRINT" },
      { title: "Packaging", subtitle: "Structural box design", tag: "PACK" },
      { title: "Signage", subtitle: "Commercial space", tag: "SPACE" },
      { title: "Executive Dossier", subtitle: "Corporate stationery", tag: "DOSSIER" },
      { title: "Point of Sale", subtitle: "Promo collateral", tag: "POS" },
    ],
  },
  "consultoria-legal-de-marca": {
    chapter: "LEGAL CHAPTER",
    title: "TRADEMARK & BRAND LAW",
    summary:
      "End-to-end legal guidance to protect your brand name, trademarks, and commercial usage agreements.",
    description:
      "We legally safeguard your brand name, logo, and digital assets so you can invest in visibility and expansion with complete peace of mind.",
    tags: [
      "TRADEMARK FILING",
      "AVAILABILITY SEARCH",
      "NICE CLASSIFICATION",
      "CONTRACTS & LICENSES",
    ],
    deliverables: [
      "Availability and phonetic clearance searches",
      "Trademark and commercial slogan registrations",
      "Monitoring, renewals, and office-action responses",
      "Licensing, assignment, and brand-use agreements",
    ],
    process: [
      {
        step: "01",
        title: "Clearance search",
        detail: "We check viability and potential conflicts before filing.",
      },
      {
        step: "02",
        title: "Filing strategy",
        detail: "We select the right Nice classes and commercial scope.",
      },
      {
        step: "03",
        title: "Filing & tracking",
        detail: "End-to-end handling until your trademark certificate is granted.",
      },
      {
        step: "04",
        title: "Ongoing protection",
        detail: "Watch services, renewals, and domain/social defense.",
      },
    ],
    gallery: [
      { title: "Trademark Filing", subtitle: "Legal protection", tag: "LEGAL" },
      { title: "Clearance Search", subtitle: "Brand viability", tag: "AUDIT" },
      { title: "Brand Licensing", subtitle: "Usage agreements", tag: "CONTRACTS" },
      { title: "Watch Services", subtitle: "Renewal tracking", tag: "MONITOR" },
      { title: "Digital Assets", subtitle: "Domains & handles", tag: "DIGITAL" },
    ],
  },
};

export function getLocalizedService(service: ServiceItem, lang: Lang): ServiceItem {
  if (lang === "es") return service;
  const en = SERVICES_EN[service.slug];
  if (!en) return service;

  return {
    ...service,
    ...en,
    gallery: service.gallery.map((item, idx) => ({
      ...item,
      ...(en.gallery[idx] ?? {}),
    })),
  };
}
