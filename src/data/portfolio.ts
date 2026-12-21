import { SERVICES } from "@/data/services";
import { getLocalizedService } from "@/data/services-i18n";

export interface PortfolioProject {
  id: string;
  number: string;
  client: string;
  logo: string;
  year: string;
  serviceSlug: string;
  serviceTitle: string;
  serviceShort: string;
  image: string;
  headline: string;
  description: string;
  deliverables: string[];
  slides: {
    image: string;
    title: string;
    caption: string;
  }[];
}

const BRAND_PROFILES = [
  {
    serviceSlug: "produccion-audiovisual",
    client: "BARCELÓ HOTEL GROUP",
    logo: "/barcelo.svg",
    year: "2025",
    headlineEs: "Campaña visual y cinematografía de hospitalidad",
    headlineEn: "Hospitality visual campaign & cinematography",
    descEs:
      "Producción audiovisual integral y dirección de fotografía comercial diseñada para elevar la experiencia sensorial de marca en campañas digitales y medios de alto impacto.",
    descEn:
      "End-to-end audiovisual production and commercial photography direction crafted to elevate brand perception across digital campaigns and flagship touchpoints.",
  },
  {
    serviceSlug: "marketing-y-comunicacion",
    client: "CEMEX",
    logo: "/cemex.svg",
    year: "2025",
    headlineEs: "Estrategia de comunicación corporativa y contenido",
    headlineEn: "Corporate communication strategy & content",
    descEs:
      "Arquitectura de narrativa, dirección editorial y despliegue de campañas segmentadas orientadas a fortalecer autoridad de marca y conexión con audiencias B2B.",
    descEn:
      "Narrative architecture, editorial direction, and targeted multi-channel campaigns built to strengthen brand authority and B2B engagement.",
  },
  {
    serviceSlug: "desarrollo-web",
    client: "HONDA",
    logo: "/honda.svg",
    year: "2025",
    headlineEs: "Experiencia digital interactiva de lanzamiento",
    headlineEn: "Interactive digital launch experience",
    descEs:
      "Diseño UI/UX a medida y desarrollo web de alto rendimiento enfocado en velocidad, microinteracciones fluidas y conversión medible en escritorio y móvil.",
    descEn:
      "Custom UI/UX design and high-performance web engineering focused on speed, fluid micro-interactions, and measurable conversion across devices.",
  },
  {
    serviceSlug: "soluciones-impresas",
    client: "CIRCA",
    logo: "/circa.svg",
    year: "2024",
    headlineEs: "Sistema editorial, empaque y gran formato",
    headlineEn: "Editorial system, packaging & large format",
    descEs:
      "Conceptualización gráfica, selección de materiales y producción impresa de precisión para puntos de venta, catálogos táctiles y activaciones presenciales.",
    descEn:
      "Graphic direction, tactile material selection, and precision print production for retail touchpoints, editorial catalogs, and live activations.",
  },
  {
    serviceSlug: "propiedad-intelectual-y-marcas",
    client: "GURRION",
    logo: "/gurrion-com.svg",
    year: "2024",
    headlineEs: "Blindaje legal y arquitectura de marca",
    headlineEn: "Trademark protection & brand architecture",
    descEs:
      "Auditoría de distintividad, estrategia de registro ante el IMPI y acompañamiento jurídico para consolidar el patrimonio intelectual y la expansión comercial.",
    descEn:
      "Distinctiveness audit, trademark filing strategy, and legal guidance to safeguard intellectual property and support commercial expansion.",
  },
];

export function getPortfolioProjects(lang: "es" | "en"): PortfolioProject[] {
  return BRAND_PROFILES.map((profile, idx) => {
    const baseService =
      SERVICES.find((s) => s.slug === profile.serviceSlug) ?? SERVICES[idx % SERVICES.length];
    const loc = getLocalizedService(baseService, lang);

    return {
      id: `${profile.serviceSlug}-${idx}`,
      number: String(idx + 1).padStart(2, "0"),
      client: profile.client,
      logo: profile.logo,
      year: profile.year,
      serviceSlug: baseService.slug,
      serviceTitle: loc.title,
      serviceShort: loc.tags[0] ?? loc.title,
      image: baseService.image,
      headline: lang === "es" ? profile.headlineEs : profile.headlineEn,
      description: lang === "es" ? profile.descEs : profile.descEn,
      deliverables: loc.deliverables,
      slides: loc.gallery.map((g) => ({
        image: g.image,
        title: g.title,
        caption: `${profile.client} — ${g.subtitle}`,
      })),
    };
  });
}
