import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import mongoose from "mongoose";
import { ArrowLeft, CheckCircle2, Sparkles } from "lucide-react";
import dbConnect from "@/lib/mongodb";
import Package from "@/models/Package";
import { getCoverMedia } from "@/lib/cloudinary";
import BookingForm from "@/components/checkout/BookingForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reserva tu fecha | Revelación",
  robots: { index: false, follow: false },
};

// Debe coincidir con /api/bookings y /api/stripe/create-intent
const DEFAULT_DEPOSIT_RATE = 0.5;

interface ReservarPageProps {
  params: Promise<{ packageId: string }>;
}

function formatMXN(amount: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export default async function ReservarPage({ params }: ReservarPageProps) {
  const { packageId } = await params;

  if (!mongoose.isValidObjectId(packageId)) notFound();

  await dbConnect();
  const pkg = await Package.findOne({ _id: packageId, isActive: true }).lean();
  if (!pkg) notFound();

  const total = Number(pkg.basePrice) || 0;
  const configuredDeposit = Number(pkg.depositPrice) || 0;
  const deposit =
    configuredDeposit > 0 && configuredDeposit <= total
      ? configuredDeposit
      : Math.round(total * DEFAULT_DEPOSIT_RATE);
  const cover = getCoverMedia(pkg.media, { width: 640, height: 400 });
  const highlights = (pkg.highlights || []).slice(0, 4);

  return (
    <main className="min-h-screen bg-[#020617] text-slate-50 pt-28 pb-24 px-4 sm:px-6 relative overflow-hidden">
      <div className="pointer-events-none absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-600/10 blur-[120px] rounded-full" />
      <div className="pointer-events-none absolute bottom-0 left-0 w-[600px] h-[600px] bg-rose-600/10 blur-[120px] rounded-full" />

      <div className="relative max-w-6xl mx-auto">
        <Link
          href={`/paquetes/${pkg.slug}`}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Volver al paquete
        </Link>

        <header className="text-center mb-10 space-y-4 max-w-xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <Sparkles size={14} /> Paso 1 de 2
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tighter uppercase">
            Datos del{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-rose-400 italic font-serif font-light">
              Evento
            </span>
          </h1>
          <p className="text-slate-400 text-sm">
            Compártenos los detalles para asegurar tu fecha. En el siguiente paso pagas el anticipo.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 items-start">
          <BookingForm packageId={packageId} />

          {/* Resumen del paquete */}
          <aside className="lg:sticky lg:top-28 bg-[#0a0f1e]/80 backdrop-blur-xl border border-amber-500/30 rounded-[2rem] overflow-hidden order-first lg:order-last">
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cover.src}
                alt={cover.alt || pkg.name}
                width={640}
                height={400}
                className="w-full aspect-[16/10] object-cover"
              />
            )}
            <div className="p-6 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
                  Tu montaje
                </p>
                <h2 className="text-xl font-black mt-1">{pkg.name}</h2>
              </div>

              {highlights.length > 0 && (
                <ul className="space-y-2">
                  {highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}

              <dl className="pt-5 border-t border-slate-800 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Total</dt>
                  <dd className="font-semibold">{formatMXN(total)}</dd>
                </div>
                <div className="flex justify-between items-end">
                  <dt className="text-slate-300 font-bold">Anticipo para apartar</dt>
                  <dd className="text-2xl font-black text-emerald-400">
                    {formatMXN(deposit)}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}