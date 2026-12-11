import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import dbConnect from "@/lib/mongodb";
import Package from "@/models/Package";
import { 
  ArrowLeft, CalendarCheck, CheckCircle2, Sparkles, 
  ShieldCheck, Clock, Users, ArrowRight 
} from "lucide-react";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://revelacion-app.vercel.app";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// ... (Tu interfaz de TS se queda igual)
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
  media?: Array<{ url?: string; alt?: string }>;
  seo?: {
    h1?: string;
    h2?: string;
    metaDescription?: string;
  };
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

async function getPackageBySlug(slug: string): Promise<PackageDetail | null> {
  await dbConnect();
  const doc = await Package.findOne({ slug, isActive: true }).lean();
  if (!doc) return null;
  return JSON.parse(JSON.stringify(doc));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  // ... (Tu lógica de metadata SEO intacta)
  const { slug } = await params;
  const pkg = await getPackageBySlug(slug);

  if (!pkg) {
    return {
      title: "Paquete no encontrado | Revelación",
      description: "El paquete solicitado no está disponible actualmente.",
    };
  }

  const title = pkg.seo?.h1 || pkg.seoTitle || `${pkg.name} | Revelación CDMX`;
  const description = pkg.seo?.metaDescription || pkg.seoDescription || pkg.shortDescription || pkg.description || `Conoce los detalles y reserva ${pkg.name} para tu evento.`;
  const canonicalUrl = `${SITE_URL}/paquetes/${pkg.slug}`;
  const imageUrl = pkg.media?.[0]?.url;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: "website",
      ...(imageUrl ? { images: [{ url: imageUrl, alt: pkg.media?.[0]?.alt || title }] } : {}),
    },
  };
}

export default async function PaqueteDetallePage({ params }: PageProps) {
  const { slug } = await params;
  const pkg = await getPackageBySlug(slug);

  if (!pkg) notFound();

  const h1Text = pkg.seo?.h1 || pkg.name;
  const h2Text = pkg.seo?.h2 || `Montaje VIP de ${pkg.category || "Revelación"}`;
  // Si no hay imagen, ponemos una de stock premium de humo
  const coverImage = pkg.media?.[0]?.url || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=2000&auto=format&fit=crop";
  const pageUrl = `${SITE_URL}/paquetes/${pkg.slug}`;

  // ... (Tu JSON-LD para SEO se queda igual)
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: h1Text,
    description: pkg.seo?.metaDescription || pkg.description || `Paquete ${pkg.name} disponible para reserva.`,
    image: [coverImage],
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
    <main className="min-h-screen bg-[#020617] text-slate-50 relative pb-24">
      {/* Scripts SEO */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      {/* 🔮 RUIDO DE FONDO (Igual que el home) */}
      <div className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-20 mix-blend-overlay bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
      
      {/* IMAGEN HERO ARRIBA (Blur Efecto Cinematográfico) */}
      <div className="relative w-full h-[50vh] md:h-[60vh] z-10 overflow-hidden bg-[#020617]">
        <img src={coverImage} alt={h1Text} className="absolute inset-0 w-full h-full object-cover object-center filter contrast-125 opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#020617]/60 to-[#020617]"></div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-20 -mt-32 md:-mt-48">
        
        {/* BOTÓN REGRESAR */}
        <Link href="/#coleccion-estrella" className="inline-flex items-center gap-2 text-xs uppercase tracking-widest font-bold text-slate-400 hover:text-cyan-400 transition-colors mb-8 backdrop-blur-md bg-[#020617]/50 py-2 px-4 rounded-full border border-white/5">
          <ArrowLeft size={16} /> Volver a Colección
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 md:gap-16 items-start">
          
          {/* COLUMNA IZQUIERDA: CONTENIDO */}
          <div className="lg:col-span-7 space-y-10">
            
            {/* Títulos y Badges */}
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                <Sparkles size={14} /> {h2Text}
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter text-white leading-tight">
                {h1Text}
              </h1>
              <p className="text-lg md:text-xl text-slate-300 font-light leading-relaxed">
                {pkg.shortDescription || "La experiencia definitiva para revelar el sexo de tu bebé de manera segura y espectacular."}
              </p>
            </div>

            {/* Ficha Técnica (Duración, Invitados) */}
            <div className="flex flex-wrap gap-4 pt-2">
              {pkg.durationHours && (
                <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl p-4 flex-1 min-w-[140px]">
                  <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400"><Clock size={20}/></div>
                  <div><p className="text-[10px] uppercase text-slate-500 font-bold">Duración</p><p className="text-sm font-semibold">{pkg.durationHours} hrs de montaje</p></div>
                </div>
              )}
              {pkg.maxGuests && (
                <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl p-4 flex-1 min-w-[140px]">
                  <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400"><Users size={20}/></div>
                  <div><p className="text-[10px] uppercase text-slate-500 font-bold">Recomendado</p><p className="text-sm font-semibold">Hasta {pkg.maxGuests} personas</p></div>
                </div>
              )}
            </div>

            {/* Detalles Extendidos */}
            <div className="prose prose-invert max-w-none text-slate-300 font-light leading-relaxed whitespace-pre-line text-base">
              {pkg.description}
            </div>

            {/* Lo que incluye (Highlights) */}
            {Array.isArray(pkg.highlights) && pkg.highlights.length > 0 && (
              <div className="bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-3xl p-8 space-y-6">
                <h3 className="text-xl font-bold text-white flex items-center gap-3">
                  ¿Qué incluye exactamente?
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {pkg.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 bg-black/40 p-4 rounded-2xl border border-white/5">
                      <CheckCircle2 size={20} className="text-amber-500 shrink-0 mt-0.5" />
                      <span className="text-sm text-slate-300 leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* COLUMNA DERECHA: TARJETA DE CHECKOUT STICKY */}
          <aside className="lg:col-span-5 relative">
            <div className="sticky top-24 bg-[#0a0f1e]/80 backdrop-blur-2xl border border-slate-700 rounded-[2.5rem] p-8 shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden">
              
              {/* Brillo decorativo */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 blur-[80px] rounded-full pointer-events-none"></div>

              <div className="relative z-10 space-y-8">
                {/* Cabecera Precio */}
                <div>
                  <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Inversión Total</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black text-white">{formatMXN(pkg.basePrice)}</span>
                    <span className="text-lg font-normal text-slate-500">MXN</span>
                  </div>
                </div>

                <hr className="border-slate-800" />

                {/* Info de Anticipo */}
                <div className="space-y-4">
                  {typeof pkg.depositPrice === "number" && pkg.depositPrice > 0 ? (
                    <div className="flex gap-4 p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/20">
                      <ShieldCheck className="text-cyan-400 shrink-0" size={24} />
                      <div>
                        <p className="text-sm font-bold text-cyan-100">Aparta con solo {formatMXN(pkg.depositPrice)}</p>
                        <p className="text-xs text-cyan-500/70 mt-1 leading-relaxed">El resto se liquida 3 días antes de tu evento. Asegura tu fecha hoy mismo.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-4 p-4 rounded-2xl bg-slate-800/50 border border-slate-700">
                      <ShieldCheck className="text-slate-400 shrink-0" size={24} />
                      <p className="text-xs text-slate-400 leading-relaxed">Reserva 100% segura. Coordina la fecha directamente en el calendario.</p>
                    </div>
                  )}
                </div>

                {/* MEGA BOTÓN DE RESERVA */}
                <Link
                  href={`/reservar/${pkg._id}`}
                  className="group relative w-full flex items-center justify-center gap-3 py-5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-black text-sm uppercase tracking-widest overflow-hidden hover:scale-[1.02] transition-transform shadow-[0_10px_30px_rgba(217,119,6,0.3)]"
                >
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                  <CalendarCheck size={20} className="relative z-10" />
                  <span className="relative z-10">Reservar mi Fecha</span>
                  <ArrowRight size={18} className="relative z-10 group-hover:translate-x-1 transition-transform" />
                </Link>

                <p className="text-center text-[10px] uppercase tracking-widest text-slate-600 font-bold">
                  Pagos cifrados con Stripe & MercadoPago
                </p>
              </div>
            </div>
          </aside>

        </div>
      </div>
    </main>
  );
}