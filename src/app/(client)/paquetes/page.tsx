import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck, PlayCircle, Sparkles } from "lucide-react";
import dbConnect from "@/lib/mongodb";
import Package from "@/models/Package";
import { getCoverMedia, type MediaLike } from "@/lib/cloudinary";

// ISR: se regenera cada 5 min y al instante al crear un paquete
export const revalidate = 300;

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://revelacion-app.vercel.app"
).replace(/\/$/, "");

export const metadata: Metadata = {
  title: "Paquetes y Montajes de Revelación de Género | Revelación",
  description:
    "Explora nuestros paquetes de revelación de género: pirotecnia fría, humo de colores y polvo holi, con reserva en línea y montaje a domicilio en CDMX y EdoMéx.",
  alternates: {
    canonical: `${SITE_URL}/paquetes`,
  },
  openGraph: {
    title: "Paquetes y Montajes | Revelación",
    description:
      "Montajes listos para tu evento con precios transparentes y reserva inmediata.",
    url: `${SITE_URL}/paquetes`,
    locale: "es_MX",
    type: "website",
  },
};

interface CatalogPackage {
  _id: string;
  name: string;
  slug: string;
  category?: string;
  basePrice: number;
  depositPrice?: number;
  description?: string;
  shortDescription?: string;
  featured?: boolean;
  media?: MediaLike[];
  seo?: {
    h1?: string;
    h2?: string;
    metaDescription?: string;
  };
}

function formatMXN(amount: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function toJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

async function getCatalogo(): Promise<CatalogPackage[]> {
  try {
    await dbConnect();
    const docs = await Package.find({ isActive: true })
      .sort({ featured: -1, createdAt: -1 })
      .lean();
    return JSON.parse(JSON.stringify(docs)) as CatalogPackage[];
  } catch (error) {
    console.error("[Catálogo] No se pudieron cargar los paquetes:", error);
    return [];
  }
}

export default async function PaquetesCatalogoPage() {
  const paquetes = await getCatalogo();

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Catálogo de Paquetes de Revelación de Género",
    url: `${SITE_URL}/paquetes`,
    numberOfItems: paquetes.length,
    itemListElement: paquetes.map((pkg, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: pkg.seo?.h1 || pkg.name,
      url: `${SITE_URL}/paquetes/${pkg.slug}`,
    })),
  };

  return (
    <main className="min-h-screen bg-[#020617] text-white py-14 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(itemListJsonLd) }}
      />

      <div className="pointer-events-none absolute -top-40 -left-40 w-[28rem] h-[28rem] rounded-full bg-rose-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/3 -right-40 w-[28rem] h-[28rem] rounded-full bg-cyan-500/10 blur-[120px]" />

      <div className="relative max-w-6xl mx-auto space-y-10">
        <header className="max-w-3xl space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            Catálogo Oficial
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Paquetes y Montajes para tu Revelación
          </h1>
          <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
            Elige el montaje ideal para tu evento, revisa los detalles del
            paquete y aparta tu fecha en minutos.
          </p>
        </header>

        {paquetes.length === 0 ? (
          <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-10 text-center space-y-3">
            <p className="text-lg font-semibold text-white">
              Próximamente nuevos paquetes disponibles
            </p>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Estamos preparando nuestro catálogo actualizado de montajes y
              efectos especiales.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paquetes.map((pkg, index) => {
              const cover = getCoverMedia(pkg.media);
              const subtitle =
                pkg.seo?.h2 ||
                pkg.shortDescription ||
                pkg.description ||
                "Montaje profesional con entrega y logística coordinada.";

              return (
                <article
                  key={pkg._id}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#0a0f1e]/80 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 ${
                    pkg.featured
                      ? "border-cyan-400/50 shadow-[0_0_40px_rgba(34,211,238,0.15)]"
                      : "border-slate-800 hover:border-amber-500/50"
                  }`}
                >
                  <div>
                    <div className="aspect-[16/10] bg-slate-950 border-b border-slate-800/80 relative overflow-hidden flex items-center justify-center">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cover.src}
                          alt={cover.alt || pkg.seo?.h1 || pkg.name}
                          width={800}
                          height={500}
                          loading={index < 3 ? "eager" : "lazy"}
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="px-6 text-center space-y-1">
                          <p className="text-xs uppercase tracking-widest text-amber-400/80 font-semibold">
                            {pkg.category || "Revelación"}
                          </p>
                          <p className="text-lg font-bold text-slate-200">
                            {pkg.name}
                          </p>
                        </div>
                      )}

                      {pkg.featured && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold bg-cyan-400 text-black shadow-[0_0_20px_rgba(34,211,238,0.5)]">
                          Más elegido
                        </span>
                      )}

                      {cover?.isVideo && (
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold bg-black/70 backdrop-blur-sm text-white border border-white/20">
                          <PlayCircle className="w-3.5 h-3.5" /> Video
                        </span>
                      )}
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="text-xl font-bold text-white">
                          {pkg.name}
                        </h2>
                        <span className="text-lg font-extrabold text-amber-400 shrink-0">
                          {formatMXN(pkg.basePrice)}
                        </span>
                      </div>

                      {typeof pkg.depositPrice === "number" &&
                        pkg.depositPrice > 0 && (
                          <p className="text-xs text-emerald-400 font-medium">
                            Aparta desde {formatMXN(pkg.depositPrice)} MXN
                          </p>
                        )}

                      <p className="text-sm text-slate-400 line-clamp-3 leading-relaxed">
                        {subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-3 border-t border-slate-800/70 flex items-center justify-between gap-3">
                    <Link
                      href={`/paquetes/${pkg.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                    >
                      Ver detalles
                      <ArrowRight className="w-4 h-4" />
                    </Link>

                    <Link
                      href={`/reservar/${pkg._id}`}
                      className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                        pkg.featured
                          ? "bg-cyan-400 hover:bg-cyan-300 text-black"
                          : "bg-amber-600 hover:bg-amber-500 text-white"
                      }`}
                    >
                      <CalendarCheck className="w-4 h-4" />
                      Reservar
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}