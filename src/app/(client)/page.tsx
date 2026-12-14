import type { Metadata } from "next";
import dbConnect from "@/lib/mongodb";
import Package from "@/models/Package";
import LandingClient from "@/components/client/LandingClient";
import { getCoverMedia } from "@/lib/cloudinary";

// ISR: la home se regenera cada 5 min y al instante cuando el admin crea un paquete
export const revalidate = 300;

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://revelacion-app.vercel.app"
).replace(/\/$/, "");

const BUSINESS_NAME = "Revelación de Género CDMX";
const BUSINESS_PHONE = process.env.NEXT_PUBLIC_BUSINESS_PHONE;

export const metadata: Metadata = {
  title: {
    absolute:
      "Revelación de Género en CDMX y EdoMéx | Pirotecnia Fría, Humo y Holi",
  },
  description:
    "Montajes de revelación de género a domicilio en CDMX y Estado de México: pirotecnia fría, humo de colores y polvo holi, con coordinación confidencial con tu médico.",
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    title: "Revelación de Género en CDMX y EdoMéx",
    description:
      "El secreto mejor guardado, hasta el último segundo. Reserva tu montaje en línea.",
    url: `${SITE_URL}/`,
    siteName: BUSINESS_NAME,
    locale: "es_MX",
    type: "website",
  },
};

function toJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

async function getPaquetesActivos() {
  try {
    await dbConnect();
    const docs = await Package.find({ isActive: true })
      .sort({ featured: -1, createdAt: -1 })
      .lean();
    return JSON.parse(JSON.stringify(docs));
  } catch (error) {
    console.error("[Home] No se pudieron cargar los paquetes:", error);
    return [];
  }
}

export default async function HomePage() {
  const paquetes = await getPaquetesActivos();
  const heroCover = getCoverMedia(paquetes[0]?.media, {
    width: 1200,
    height: 630,
  });

  const businessJsonLd = {
    "@context": "https://schema.org",
    "@type": "EntertainmentBusiness",
    "@id": `${SITE_URL}/#negocio`,
    name: BUSINESS_NAME,
    description:
      "Montajes de pirotecnia fría, polvo holi y humo de colores para fiestas de revelación de género a domicilio en CDMX y Estado de México.",
    url: SITE_URL,
    ...(heroCover ? { image: heroCover.src } : {}),
    ...(BUSINESS_PHONE ? { telephone: BUSINESS_PHONE } : {}),
    priceRange: "$$",
    areaServed: [
      { "@type": "City", name: "Ciudad de México" },
      { "@type": "State", name: "Estado de México" },
    ],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Ciudad de México",
      addressRegion: "CDMX",
      addressCountry: "MX",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(businessJsonLd) }}
      />
      <LandingClient paquetes={paquetes} />
    </>
  );
}