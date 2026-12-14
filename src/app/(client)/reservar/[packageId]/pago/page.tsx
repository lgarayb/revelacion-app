import type { Metadata } from "next";
import Link from "next/link";
import mongoose from "mongoose";
import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  Lock,
  ShieldCheck,
  Store,
} from "lucide-react";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import { PAID_PAYMENT_STATUSES } from "@/lib/payments/stripe";
import { formatBookingDate } from "@/lib/booking-dates";
import StripeCheckout from "@/components/checkout/StripeCheckout";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pago del anticipo | Revelación",
  robots: { index: false, follow: false },
};

interface PagoPageProps {
  params: Promise<{ packageId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function formatMXN(amount: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#020617] text-white pt-28 pb-20 px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-40 w-[28rem] h-[28rem] rounded-full bg-cyan-500/10 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/3 -right-40 w-[28rem] h-[28rem] rounded-full bg-rose-500/10 blur-[120px]" />
      <div className="relative max-w-5xl mx-auto">{children}</div>
    </main>
  );
}

function Notice({
  title,
  detail,
  href,
  cta,
}: {
  title: string;
  detail: string;
  href: string;
  cta: string;
}) {
  return (
    <Shell>
      <div className="max-w-lg mx-auto bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-[2rem] p-10 text-center space-y-4">
        <h1 className="text-2xl font-black">{title}</h1>
        <p className="text-slate-400">{detail}</p>
        <Link
          href={href}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold transition-colors"
        >
          {cta}
        </Link>
      </div>
    </Shell>
  );
}

export default async function PagoPage({ params, searchParams }: PagoPageProps) {
  const { packageId } = await params;
  const query = await searchParams;
  const bookingId = typeof query.booking === "string" ? query.booking : "";

  if (!mongoose.isValidObjectId(bookingId)) {
    return (
      <Notice
        title="Primero completa tus datos"
        detail="Para pagar el anticipo necesitamos los datos de tu evento."
        href={`/reservar/${packageId}`}
        cta="Ir al formulario de reserva"
      />
    );
  }

  await dbConnect();
  const booking = await Booking.findById(bookingId).lean();

  if (!booking || String(booking.packageId) !== packageId) {
    return (
      <Notice
        title="No encontramos tu reserva"
        detail="Es posible que el enlace esté incompleto. Vuelve a llenar tus datos para continuar."
        href={`/reservar/${packageId}`}
        cta="Volver a reservar"
      />
    );
  }

  if (PAID_PAYMENT_STATUSES.includes(String(booking.paymentStatus))) {
    return (
      <Notice
        title="Esta reserva ya está pagada ✨"
        detail="Tu fecha está asegurada. Revisa tu correo para ver la confirmación."
        href={`/success?booking=${bookingId}`}
        cta="Ver confirmación"
      />
    );
  }

  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "";
  const total = Number(booking.totalAmount) || 0;
  const deposit = Number(booking.advanceAmount) || 0;
  const balance = Math.max(total - deposit, 0);
  const { dateLabel, timeLabel } = formatBookingDate(
    booking.eventDate,
    booking.eventTime
  );
  const msiEnabled = process.env.STRIPE_ENABLE_MSI === "true";

  return (
    <Shell>
      <Link
        href={`/paquetes`}
        className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white mb-8"
      >
        <ArrowLeft className="w-4 h-4" /> Ver otros paquetes
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
        {/* Formulario de pago */}
        <section className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-[2rem] p-6 sm:p-8 order-2 lg:order-1">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-400">
            Paso final
          </p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-2">
            Asegura tu fecha
          </h1>
          <p className="text-slate-400 mt-2 mb-8">
            Paga el anticipo para bloquear tu fecha. El resto se liquida el día del evento.
          </p>

          {publishableKey ? (
            <StripeCheckout
              bookingId={bookingId}
              publishableKey={publishableKey}
              amountLabel={formatMXN(deposit)}
            />
          ) : (
            <p className="p-5 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-200 text-sm">
              El pago en línea no está disponible en este momento. Escríbenos por WhatsApp para apartar tu fecha.
            </p>
          )}

          <div className="flex items-center justify-center gap-2 text-slate-500 text-xs mt-8">
            <Lock className="w-3.5 h-3.5" /> Pago procesado por Stripe. No guardamos los datos de tu tarjeta.
          </div>
        </section>

        {/* Resumen (sticky en escritorio) */}
        <aside className="lg:sticky lg:top-28 space-y-4 order-1 lg:order-2">
          <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-amber-500/30 rounded-[2rem] p-6 shadow-[0_0_40px_rgba(217,119,6,0.08)]">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
              Tu reserva
            </p>
            <h2 className="text-xl font-black mt-2">
              {booking.packageName || "Montaje de revelación"}
            </h2>
            <p className="flex items-start gap-2 text-sm text-slate-300 mt-3 capitalize">
              <CalendarDays className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              {dateLabel}
              {timeLabel ? ` · ${timeLabel} hrs` : " · hora por confirmar"}
            </p>

            <dl className="mt-6 pt-6 border-t border-slate-800 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-400">Total del montaje</dt>
                <dd className="font-semibold">{formatMXN(total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Saldo el día del evento</dt>
                <dd className="font-semibold text-amber-300">{formatMXN(balance)}</dd>
              </div>
              <div className="flex justify-between items-end pt-3 border-t border-slate-800">
                <dt className="text-slate-300 font-bold">Pagas hoy</dt>
                <dd className="text-3xl font-black text-emerald-400">
                  {formatMXN(deposit)}
                </dd>
              </div>
            </dl>
          </div>

          <ul className="bg-[#0a0f1e]/60 border border-slate-800 rounded-2xl p-5 space-y-3 text-sm text-slate-300">
            <li className="flex items-center gap-3">
              <CreditCard className="w-4 h-4 text-cyan-400 shrink-0" />
              Tarjeta de crédito o débito{msiEnabled ? " · meses sin intereses" : ""}
            </li>
            <li className="flex items-center gap-3">
              <Store className="w-4 h-4 text-rose-400 shrink-0" />
              Efectivo en OXXO (si está disponible para tu monto)
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              Confirmación inmediata por correo
            </li>
          </ul>
        </aside>
      </div>
    </Shell>
  );
}