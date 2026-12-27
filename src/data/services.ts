import type { GalleryItem } from "@/components/ui/perspective-gallery";

export interface ServiceProcessStep {
  step: string;
  title: string;
  detail: string;
}

export interface ServiceItem {
  slug: string;
  number: string;
  chapter: string;
  title: string;
  image: string;
  summary: string;
  description: string;
  tags: string[];
  deliverables: string[];
  process: ServiceProcessStep[];
  gallery: GalleryItem[];
}

export const SERVICES: ServiceItem[] = [
  {
    slug: "produccion-audiovisual",
    number: "01",
    chapter: "CAPÍTULO AUDIOVISUAL",
    title: "PRODUCCIÓN AUDIOVISUAL",
    image: "/projects/3.webp",
    summary:
      "Producción audiovisual cinematográfica y fotografía comercial que eleva la percepción de marca en cada punto de contacto.",
    description:
      "Planificamos, dirigimos y producimos piezas visuales pensadas para detener el scroll y comunicar el valor real de tu marca en campañas, sitios web y redes sociales.",
    tags: [
      "FOTOGRAFÍA COMERCIAL",
      "FOTOGRAFÍA SOCIAL",
      "VIDEO PROMOCIONAL",
      "PRODUCCIÓN CREATIVA",
    ],
    deliverables: [
      "Fotografía de producto, retrato y arquitectura",
      "Cobertura documental y eventos corporativos",
      "Reels, cápsulas sociales y comerciales",
      "Dirección de arte, edición y color grading",
    ],
    process: [
      {
        step: "01",
        title: "Concepto y guion",
        detail: "Definimos narrativa visual, referencias, locaciones y shot list.",
      },
      {
        step: "02",
        title: "Producción en set",
        detail: "Iluminación, cámara y dirección de arte cuidando cada encuadre.",
      },
      {
        step: "03",
        title: "Edición y color",
        detail: "Montaje rítmico, diseño sonoro y etalonaje consistente con tu marca.",
      },
      {
        step: "04",
        title: "Entrega multi-formato",
        detail: "Piezas optimizadas para web, pauta, reels y pantallas de gran formato.",
      },
    ],
    gallery: [
      { title: "Sesión Comercial", subtitle: "Fotografía de producto", image: "/projects/3.webp", tag: "FOTO" },
      { title: "Cobertura Editorial", subtitle: "Dirección visual", image: "/projects/1.webp", tag: "SET" },
      { title: "Campaña de Marca", subtitle: "Video promocional", image: "/projects/2.webp", tag: "VIDEO" },
      { title: "Retrato Corporativo", subtitle: "Iluminación de estudio", image: "/projects/4.webp", tag: "RETRATO" },
      { title: "Arquitectura", subtitle: "Interiores y espacio", image: "/projects/5.webp", tag: "ESPACIO" },
    ],
  },
  {
    slug: "marketing-y-comunicacion",
    number: "02",
    chapter: "CAPÍTULO ESTRATEGIA",
    title: "MARKETING Y COMUNICACIÓN",
    image: "/projects/1.webp",
    summary:
      "Estrategia, dirección creativa y gestión continua de marca y redes sociales orientada a construir comunidad, autoridad y conversión medible.",
    description:
      "Unimos identidad, contenido y pauta digital bajo una misma estrategia para que cada publicación, campaña y correo refuerce tu posicionamiento y genere resultados.",
    tags: [
      "ESTRATEGIA DE MARCA",
      "CONTENIDO DIGITAL",
      "GESTIÓN DE CAMPAÑAS",
      "EMAIL Y CRM",
    ],
    deliverables: [
      "Posicionamiento, narrativa y plan de comunicación",
      "Calendario editorial y dirección de arte mensual",
      "Pauta segmentada en Meta Ads, TikTok y Google",
      "Analítica, reportes ejecutivos y optimización de ROI",
    ],
    process: [
      {
        step: "01",
        title: "Auditoría y diagnóstico",
        detail: "Analizamos marca, competencia, audiencia y canales activos.",
      },
      {
        step: "02",
        title: "Estrategia y voz",
        detail: "Definimos pilares de contenido, tono editorial y objetivos medibles.",
      },
      {
        step: "03",
        title: "Ejecución creativa",
        detail: "Diseño, copy, calendario mensual y activación de campañas.",
      },
      {
        step: "04",
        title: "Medición y ajuste",
        detail: "Lectura de KPIs y optimización continua basada en datos reales.",
      },
    ],
    gallery: [
      { title: "Identidad en Acción", subtitle: "Estrategia de marca", image: "/projects/1.webp", tag: "BRANDING" },
      { title: "Sistema Visual", subtitle: "Guía de comunicación", image: "/projects/2.webp", tag: "SISTEMA" },
      { title: "Campaña Digital", subtitle: "Meta Ads y reels", image: "/projects/5.webp", tag: "ADS" },
      { title: "Editorial Social", subtitle: "Dirección de arte", image: "/projects/3.webp", tag: "CONTENIDO" },
      { title: "Performance", subtitle: "Analítica y CRM", image: "/projects/4.webp", tag: "ROI" },
    ],
  },
  {
    slug: "desarrollo-web",
    number: "03",
    chapter: "CAPÍTULO TECNOLÓGICO",
    title: "DESARROLLO WEB",
    image: "/projects/4.webp",
    summary:
      "Experiencias digitales a medida rápidas, escalables y con diseño de alto impacto que transforman visitantes en clientes.",
    description:
      "Diseñamos y programamos sitios web enfocados en velocidad, estética editorial y conversión, listos para crecer con integraciones, comercio electrónico y SEO técnico.",
    tags: [
      "DISEÑO WEB",
      "OPTIMIZACIÓN WEB",
      "TIENDA EN LÍNEA",
      "MANTENIMIENTO WEB",
    ],
    deliverables: [
      "Sitios corporativos y landing pages interactivas",
      "Comercio electrónico con pasarelas de pago",
      "Optimización de rendimiento y SEO técnico",
      "Chatbots, asistentes virtuales y soporte continuo",
    ],
    process: [
      {
        step: "01",
        title: "Arquitectura UX",
        detail: "Mapa de sitio, jerarquía de información y flujos de conversión.",
      },
      {
        step: "02",
        title: "Diseño UI editorial",
        detail: "Sistema visual, tipografía, estados interactivos y responsive.",
      },
      {
        step: "03",
        title: "Desarrollo 60fps",
        detail: "Código limpio en Next.js, animaciones GPU y optimización Core Web Vitals.",
      },
      {
        step: "04",
        title: "Lanzamiento y soporte",
        detail: "QA en móvil/tablet/desktop, analítica y acompañamiento continuo.",
      },
    ],
    gallery: [
      { title: "Arquitectura Digital", subtitle: "Diseño y desarrollo", image: "/projects/4.webp", tag: "WEB" },
      { title: "E-Commerce", subtitle: "Catálogo y checkout", image: "/projects/1.webp", tag: "TIENDA" },
      { title: "Performance", subtitle: "Velocidad y SEO", image: "/projects/3.webp", tag: "SEO" },
      { title: "Portafolio Editorial", subtitle: "Narrativa visual", image: "/projects/2.webp", tag: "CMS" },
      { title: "Integraciones", subtitle: "CRM y automatización", image: "/projects/5.webp", tag: "API" },
    ],
  },
  {
    slug: "soluciones-impresas",
    number: "04",
    chapter: "CAPÍTULO EDITORIAL",
    title: "SOLUCIONES IMPRESAS",
    image: "/projects/2.webp",
    summary:
      "Piezas gráficas y editoriales diseñadas con precisión tipográfica y acabados especiales pensados para impresión de alto nivel.",
    description:
      "Llevamos tu marca del entorno digital al papel y al espacio físico con materiales, tintas, papeles y acabados que se sienten memorables al tacto.",
    tags: [
      "DISEÑO EDITORIAL",
      "CATÁLOGOS Y FOLLETOS",
      "PACKAGING",
      "GRAN FORMATO",
    ],
    deliverables: [
      "Catálogos corporativos, folletos y dossiers",
      "Packaging estructural y etiquetas de producto",
      "Papelería ejecutiva y señalética comercial",
      "Material para punto de venta y acabados especiales",
    ],
    process: [
      {
        step: "01",
        title: "Definición de formato",
        detail: "Escala, uso físico, tiraje y selección de sustratos y acabados.",
      },
      {
        step: "02",
        title: "Maquetación y diseño",
        detail: "Retícula editorial, jerarquía tipográfica y dirección fotográfica.",
      },
      {
        step: "03",
        title: "Preprensa rigurosa",
        detail: "Perfiles de color, rebase, troqueles y pruebas físicas de control.",
      },
      {
        step: "04",
        title: "Producción y entrega",
        detail: "Supervisión de impresión para garantizar fidelidad en cada pieza.",
      },
    ],
    gallery: [
      { title: "Catálogo Editorial", subtitle: "Diseño y maquetación", image: "/projects/2.webp", tag: "IMPRESO" },
      { title: "Packaging", subtitle: "Empaque estructural", image: "/projects/1.webp", tag: "EMPAQUE" },
      { title: "Señalética", subtitle: "Espacio comercial", image: "/projects/3.webp", tag: "ESPACIO" },
      { title: "Dossier Ejecutivo", subtitle: "Papelería corporativa", image: "/projects/4.webp", tag: "DOSSIER" },
      { title: "Punto de Venta", subtitle: "Material promocional", image: "/projects/5.webp", tag: "POS" },
    ],
  },
  {
    slug: "consultoria-legal-de-marca",
    number: "05",
    chapter: "CAPÍTULO LEGAL",
    title: "CONSULTORÍA LEGAL DE MARCA",
    image: "/projects/5.webp",
    summary:
      "Acompañamiento integral para proteger tus activos intangibles, registros ante el IMPI y contratos de uso comercial.",
    description:
      "Blindamos jurídicamente el nombre, logotipo y activos digitales de tu marca para que puedas invertir en posicionamiento y expansión con total certeza.",
    tags: [
      "REGISTRO DE MARCA",
      "DISPONIBILIDAD",
      "CLASIFICACIÓN DE NIZA",
      "CONTRATOS Y LICENCIAS",
    ],
    deliverables: [
      "Búsqueda de disponibilidad y antecedentes fonéticos",
      "Registro de marca y avisos comerciales",
      "Renovación, vigilancia y defensa de marca",
      "Licencias, cesiones y protección de dominios",
    ],
    process: [
      {
        step: "01",
        title: "Estudio de viabilidad",
        detail: "Revisión de antecedentes fonéticos y gráficos en clases clave.",
      },
      {
        step: "02",
        title: "Clasificación de Niza",
        detail: "Definimos el alcance exacto de protección para tu modelo de negocio.",
      },
      {
        step: "03",
        title: "Gestión de registro",
        detail: "Presentación y seguimiento puntual ante la autoridad competente.",
      },
      {
        step: "04",
        title: "Vigilancia y contratos",
        detail: "Monitoreo preventivo, renovaciones y acuerdos de uso o cesión.",
      },
    ],
    gallery: [
      { title: "Protección de Marca", subtitle: "Registro ante el IMPI", image: "/projects/5.webp", tag: "IMPI" },
      { title: "Activos Digitales", subtitle: "Dominios y redes", image: "/projects/4.webp", tag: "DOMINIOS" },
      { title: "Identidad Protegida", subtitle: "Avisos comerciales", image: "/projects/1.webp", tag: "MARCA" },
      { title: "Contratos", subtitle: "Licencias y cesiones", image: "/projects/2.webp", tag: "LEGAL" },
      { title: "Vigilancia", subtitle: "Renovaciones y defensa", image: "/projects/3.webp", tag: "DEFENSA" },
    ],
  },
];

export function getServiceBySlug(slug: string): ServiceItem | undefined {
  return SERVICES.find((s) => s.slug === slug);
}
