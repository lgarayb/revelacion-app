import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Images,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import dbConnect from "@/lib/mongodb";
import Package from "@/models/Package";
import {
  cldTransform,
  cldVideoPoster,
  getCoverMedia,
  isVideoMedia,
  type MediaLike,
} from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://revelacion-app.vercel.app"
).replace(/\/$/, "");

// Debe coincidir con /api/bookings y /api/stripe/create-intent
const DEFAULT_DEPOSIT_RATE = 0.5;
// Política de saldo: un solo texto para toda la página
const BALANCE_POLICY = "El resto se liquida el día del evento.";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=2000&auto=format&fit=crop";

interface PageProps {
  params: Promise<{ slug: string }>;
}

interface PackageDetail {
  _id: string;
  name: string;
  slug: string;
  category?: string;
  basePrice: number;
  depositPrice?: number;
  durationHours?: number;
  maxGuests?: number;
  shortDescription?: string;
  description?: string;
  highlights?: string[];
  featured?: boolean;
  media?: MediaLike[];
  seo?: { h1?: string; h2?: string; metaDescription?: string };
  seoTitle?: string;
  seoDescription?: string;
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

function getDeposit(pkg: PackageDetail): number {
  const total = Number(pkg.basePrice) || 0;
  const configured = Number(pkg.depositPrice) || 0;
  return configured > 0 && configured <= total
    ? configured
    : Math.round(total * DEFAULT_DEPOSIT_RATE);
}

// cache(): metadata y página comparten una sola consulta a Mongo
const getPackageBySlug = cache(async (slug: string): Promise<PackageDetail | null> => {
  await dbConnect();
  const doc = await Package.findOne({ slug, isActive: true }).lean();
  return doc ? (JSON.parse(JSON.stringify(doc)) as PackageDetail) : null;
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPackageBySlug(slug);

  if (!pkg) {
    return {
      title: "Paquete no encontrado | Revelación",
      description: "El paquete solicitado no está disponible actualmente.",
      robots: { index: false },
    };
  }

  const title = pkg.seoTitle || pkg.seo?.h1 || `${pkg.name} | Revelación CDMX`;
  const description =
    pkg.seoDescription ||
    pkg.seo?.metaDescription ||
    pkg.shortDescription ||
    pkg.description?.slice(0, 160) ||
    `Conoce los detalles y reserva ${pkg.name} para tu evento.`;
  const canonicalUrl = `${SITE_URL}/paquetes/${pkg.slug}`;
  const ogImage = getCoverMedia(pkg.media, { width: 1200, height: 630 });

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
      locale: "es_MX",
      ...(ogImage
        ? { images: [{ url: ogImage.src, width: 1200, height: 630, alt: ogImage.alt || title }] }
        : {}),
    },
  };
}

export default async function PaqueteDetallePage({ params }: PageProps) {
  const { slug } = await params;
  const pkg = await getPackageBySlug(slug);
  if (!pkg) notFound();

  const h1Text = pkg.seo?.h1 || pkg.name;
  const badgeText = pkg.category || "Montaje de revelación";
  const subtitle =
    pkg.seo?.h2 ||
    pkg.shortDescription ||
    "La experiencia definitiva para revelar el sexo de tu bebé de manera segura y espectacular.";
  const deposit = getDeposit(pkg);
  const reserveHref = `/reservar/${pkg._id}`;
  const pageUrl = `${SITE_URL}/paquetes/${pkg.slug}`;

  const media = (pkg.media || []).filter(
    (m): m is MediaLike & { url: string } => typeof m?.url === "string" && m.url.length > 0
  );
  const cover = getCoverMedia(media, { width: 1920, height: 1080 });
  const heroImage = cover?.src || FALLBACK_IMAGE;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: h1Text,
    description:
      pkg.seoDescription ||
      pkg.seo?.metaDescription ||
      pkg.description ||
      `Paquete ${pkg.name} disponible para reserva.`,
    image: media.length
      ? media.slice(0, 5).map((m) =>
          isVideoMedia(m)
            ? cldVideoPoster(m.url, "so_1,q_auto,c_fill,w_1200,h_630")
            : cldTransform(m.url, "f_auto,q_auto,c_fill,w_1200,h_630")
        )
      : [heroImage],
    category: pkg.category || "Eventos de Revelación",
    brand: { "@type": "Brand", name: "Revelación CDMX" },
    offers: {
      "@type": "Offer",
      url: pageUrl,
      priceCurrency: "MXN",
      price: pkg.basePrice || 0,
      availability: "https://schema.org/InStock",
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Paquetes", item: `${SITE_URL}/paquetes` },
      { "@type": "ListItem", position: 3, name: pkg.name, item: pageUrl },
    ],
  };

  return (
    <main className="min-h-screen bg-[#020617] text-slate-50 relative pb-32 lg:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(breadcrumbJsonLd) }}
      />

      {/* HERO con la portada elegida en el admin */}
      <div className="relative w-full h-[50vh] md:h-[60vh] overflow-hidden bg-[#020617]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={heroImage}
          alt={cover?.alt || h1Text}
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#020617]/20 via-[#020617]/40 to-[#020617]" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10 -mt-32 md:-mt-48">
        <Link
          href="/paquetes"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-bold text-slate-300 hover:text-cyan-400 transition-colors mb-8 backdrop-blur-md bg-[#020617]/60 py-2 px-4 rounded-full border border-white/10"
        >
          <ArrowLeft size={16} /> Ver todos los paquetes
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 md:gap-16 items-start">
          {/* CONTENIDO */}
          <div className="lg:col-span-7 space-y-10">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                <Sparkles size={14} /> {badgeText}
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter text-white leading-tight">
                {h1Text}
              </h1>
              <h2 className="text-lg md:text-xl text-slate-300 font-light leading-relaxed">
                {subtitle}
              </h2>
            </div>

            {(pkg.durationHours || pkg.maxGuests) && (
              <div className="flex flex-wrap gap-4">
                {pkg.durationHours ? (
                  <div className="flex items-center gap-3 bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-4 flex-1 min-w-[160px]">
                    <div className="w-10 h-10 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                      <Clock size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-500 font-bold">Duración</p>
                      <p className="text-sm font-semibold">{pkg.durationHours} hrs de montaje</p>
                    </div>
                  </div>
                ) : null}
                {pkg.maxGuests ? (
                  <div className="flex items-center gap-3 bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-4 flex-1 min-w-[160px]">
                    <div className="w-10 h-10 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400">
                      <Users size={20} />
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-slate-500 font-bold">Recomendado</p>
                      <p className="text-sm font-semibold">Hasta {pkg.maxGuests} invitados</p>
                    </div>
                  </div>
                ) : null}
              </div>
            )}

            {pkg.description && (
              <p className="text-slate-300 font-light leading-relaxed whitespace-pre-line text-base">
                {pkg.description}
              </p>
            )}

            {/* GALERÍA */}
            {media.length > 0 && (
              <section className="space-y-4">
                <h3 className="text-xl font-bold text-white flex items-center gap-3">
                  <Images className="w-5 h-5 text-rose-400" /> Galería del montaje
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {media.map((item, index) =>
                    isVideoMedia(item) ? (
                      <video
                        key={`${item.url}-${index}`}
                        src={cldTransform(item.url, "q_auto")}
                        poster={cldVideoPoster(item.url, "so_1,q_auto,c_fill,w_800,h_800")}
                        controls
                        playsInline
                        preload="none"
                        className={`w-full rounded-2xl border border-slate-800 bg-black object-cover ${
                          index === 0 ? "col-span-2 aspect-video" : "aspect-square"
                        }`}
                      />
                    ) : (
                      <a
                        key={`${item.url}-${index}`}
                        href={cldTransform(item.url, "f_auto,q_auto,w_2000")}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group block overflow-hidden rounded-2xl border border-slate-800 bg-black ${
                          index === 0 ? "col-span-2 aspect-video" : "aspect-square"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={cldTransform(
                            item.url,
                            index === 0
                              ? "f_auto,q_auto,c_fill,g_auto,w_1200,h_675"
                              : "f_auto,q_auto,c_fill,g_auto,w_600,h_600"
                          )}
                          alt={item.alt || `${pkg.name} – foto ${index + 1}`}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </a>
                    )
                  )}
                </div>
              </section>
            )}

            {Array.isArray(pkg.highlights) && pkg.highlights.length > 0 && (
              <section className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
                <h3 className="text-xl font-bold text-white">¿Qué incluye exactamente?</h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {pkg.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 bg-black/40 p-4 rounded-2xl border border-white/5"
                    >
                      <CheckCircle2 size={20} className="text-amber-500 shrink-0 mt-0.5" />
                      <span className="text-sm text-slate-300 leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* TARJETA DE RESERVA (sticky en escritorio) */}
          <aside className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 bg-[#0a0f1e]/80 backdrop-blur-2xl border border-slate-700 rounded-[2.5rem] p-8 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 blur-[80px] rounded-full pointer-events-none" />

              <div className="relative space-y-7">
                <div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-3">
                    Inversión total
                  </p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black text-white">
                      {formatMXN(pkg.basePrice)}
                    </span>
                    <span className="text-lg text-slate-500">MXN</span>
                  </div>
                </div>

                <div className="flex gap-4 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
                  <ShieldCheck className="text-emerald-400 shrink-0" size={24} />
                  <div>
                    <p className="text-sm font-bold text-emerald-100">
                      Aparta tu fecha con {formatMXN(deposit)}
                    </p>
                    <p className="text-xs text-emerald-200/70 mt-1 leading-relaxed">
                      {BALANCE_POLICY}
                    </p>
                  </div>
                </div>

                <Link
                  href={reserveHref}
                  className="group relative w-full flex items-center justify-center gap-3 py-5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-600 text-black font-black text-sm uppercase tracking-widest overflow-hidden hover:scale-[1.02] transition-transform shadow-[0_10px_30px_rgba(217,119,6,0.35)]"
                >
                  <span className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                  <CalendarCheck size={20} className="relative" />
                  <span className="relative">Reservar mi fecha</span>
                  <ArrowRight size={18} className="relative group-hover:translate-x-1 transition-transform" />
                </Link>

                <ul className="space-y-2 text-xs text-slate-400">
                  <li className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-cyan-400" /> Pago seguro con Stripe: tarjeta u OXXO
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Resultado médico confidencial
                  </li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* BARRA FIJA DE RESERVA EN CELULAR */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#020617]/90 backdrop-blur-xl border-t border-slate-800 px-4 py-3 flex items-center justify-between gap-4">
        <div>
          <p className="text-lg font-black text-white leading-none">{formatMXN(pkg.basePrice)}</p>
          <p className="text-[11px] text-emerald-400 mt-1">Aparta con {formatMXN(deposit)}</p>
        </div>
        <Link
          href={reserveHref}
          className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-amber-600 text-black font-black text-xs uppercase tracking-widest"
        >
          Reservar <ArrowRight size={16} />
        </Link>
      </div>
    </main>
  );
}