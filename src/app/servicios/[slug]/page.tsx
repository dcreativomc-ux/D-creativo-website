import { notFound } from "next/navigation";
import { SERVICES, getServiceBySlug } from "@/data/services";
import ServiceDetailClient from "./ServiceDetailClient";

export function generateStaticParams() {
  return SERVICES.map((service) => ({ slug: service.slug }));
}

export default async function ServicioDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const service = getServiceBySlug(slug);

  if (!service) {
    notFound();
  }

  const currentIdx = SERVICES.findIndex((s) => s.slug === slug);
  const nextService = SERVICES[(currentIdx + 1) % SERVICES.length];

  return <ServiceDetailClient service={service} nextService={nextService} />;
}
