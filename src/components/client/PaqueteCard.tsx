import Link from "next/link";
import { ArrowRight, CheckCircle2, PlayCircle, Sparkles } from "lucide-react";
import { getCoverMedia, type MediaLike } from "@/lib/cloudinary";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop";

const DEFAULT_FEATURES = [
  "Montaje a domicilio",
  "Pirotecnia fría 100% segura",
  "Coordinación médica confidencial",
];

export interface PaqueteCardData {
  _id: string;
  slug: string;
  name?: string;
  category?: string;
  basePrice?: number;
  depositPrice?: number;
  shortDescription?: string;
  description?: string;
  highlights?: string[];
  media?: MediaLike[];
  featured?: boolean;
  seo?: {
    h1?: string;
    h2?: string;
    metaDescription?: string;
  };
  // Campos legacy (paquetes creados con el esquema anterior en español)
  nombre?: string;
  precio?: number;
  descripcionCorta?: string;
  descripcion?: string;
  imagenUrl?: string;
  features?: string[];
}

interface PaqueteCardProps {
  paquete: PaqueteCardData;
  featured?: boolean; // Destaca la tarjeta (efecto señuelo)
}

function formatMXN(amount: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function PaqueteCard({ paquete, featured = false }: PaqueteCardProps) {
  const nombre = paquete.name || paquete.nombre || "Montaje de revelación";
  const precio = Number(paquete.basePrice ?? paquete.precio ?? 0);
  const anticipo = Number(paquete.depositPrice ?? 0);

  const descripcion =
    paquete.seo?.h2 ||
    paquete.shortDescription ||
    paquete.descripcionCorta ||
    paquete.description ||
    paquete.descripcion ||
    "El montaje perfecto para tu evento de revelación.";

  const cover = getCoverMedia(paquete.media, { width: 800, height: 512 });
  const imagen = cover?.src || paquete.imagenUrl || FALLBACK_IMAGE;
  const alt = cover?.alt || `${nombre} – revelación de género en CDMX`;

  const caracteristicas = (
    paquete.highlights && paquete.highlights.length > 0
      ? paquete.highlights
      : paquete.features && paquete.features.length > 0
        ? paquete.features
        : DEFAULT_FEATURES
  ).slice(0, 3);

  const href = `/paquetes/${paquete.slug}`;

  return (
    <article
      className={`relative h-full flex flex-col bg-[#0a0f1e]/80 backdrop-blur-xl border rounded-[2rem] overflow-hidden group transition-all duration-500 hover:-translate-y-2 ${
        featured
          ? "border-amber-500/50 shadow-[0_0_40px_rgba(217,119,6,0.15)]"
          : "border-slate-800 hover:border-cyan-500/30 shadow-2xl"
      }`}
    >
      {/* Etiqueta "Más Solicitado" (efecto señuelo) */}
      {featured && (
        <div className="absolute top-5 left-5 z-20">
          <span className="bg-gradient-to-r from-amber-500 to-amber-600 text-black text-[10px] font-black uppercase tracking-widest py-2 px-4 rounded-full flex items-center gap-2 shadow-lg">
            <Sparkles size={14} /> Más Solicitado
          </span>
        </div>
      )}

      {/* Imagen superior con zoom animado */}
      <div className="relative h-64 overflow-hidden bg-[#020617]">
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f1e] via-transparent to-transparent z-10"></div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imagen}
          alt={alt}
          width={800}
          height={512}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-90 contrast-125"
        />
        {cover?.isVideo && (
          <span className="absolute top-5 right-5 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/70 backdrop-blur-sm text-white border border-white/20">
            <PlayCircle size={12} /> Video
          </span>
        )}
      </div>

      {/* Contenido inferior */}
      <div className="relative z-20 flex-1 flex flex-col p-6 lg:p-8 -mt-6">
        <h3 className="text-2xl font-bold text-white mb-3 tracking-tight">
          {/* Enlace "estirado": toda la tarjeta es clicable */}
          <Link
            href={href}
            className="after:absolute after:inset-0 after:z-30 focus:outline-none focus-visible:underline"
          >
            {nombre}
          </Link>
        </h3>

        <p className="text-slate-400 text-sm mb-6 flex-1 leading-relaxed line-clamp-3">
          {descripcion}
        </p>

        {/* Viñetas de beneficios */}
        <ul className="space-y-3 mb-8">
          {caracteristicas.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-3 text-xs text-slate-300"
            >
              <CheckCircle2
                size={16}
                className={
                  featured ? "text-amber-500 shrink-0" : "text-cyan-500 shrink-0"
                }
              />
              <span className="mt-0.5 leading-tight">{feature}</span>
            </li>
          ))}
        </ul>

        {/* Precio + acción */}
        <div className="pt-6 border-t border-slate-800/80 flex items-end justify-between gap-4 mt-auto">
          <div>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">
              Inversión
            </p>
            <p className="text-3xl font-black text-white">
              {precio > 0 ? formatMXN(precio) : "Cotizar"}
            </p>
            {anticipo > 0 && (
              <p className="text-[11px] text-emerald-400 font-semibold mt-1">
                Aparta desde {formatMXN(anticipo)}
              </p>
            )}
          </div>

          <span
            aria-hidden="true"
            className={`w-14 h-14 shrink-0 rounded-full flex items-center justify-center transition-all duration-300 ${
              featured
                ? "bg-gradient-to-br from-amber-400 to-amber-600 text-black group-hover:scale-110 shadow-[0_0_20px_rgba(217,119,6,0.4)]"
                : "bg-white/5 border border-white/10 text-white group-hover:bg-cyan-500 group-hover:border-cyan-500 group-hover:text-black group-hover:scale-110"
            }`}
          >
            <ArrowRight
              size={24}
              className={featured ? "" : "group-hover:translate-x-1 transition-transform"}
            />
          </span>
        </div>
      </div>
    </article>
  );
}