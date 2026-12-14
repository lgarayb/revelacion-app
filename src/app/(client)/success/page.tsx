import type { Metadata } from "next";
import Link from "next/link";
import mongoose from "mongoose";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  MessageCircle,
  Store,
} from "lucide-react";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import { getStripe } from "@/lib/payments/stripe";
import { formatBookingDate } from "@/lib/booking-dates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Confirmación | Revelación",
  robots: { index: false, follow: false },
};

type PaymentState = "succeeded" | "oxxo_pending" | "processing" | "failed" | "unknown";

interface SuccessPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "525500000000"
).replace(/\D/g, "");

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const query = await searchParams;
  const bookingId = typeof query.booking === "string" ? query.booking : "";
  const paymentIntentId =
    typeof query.payment_intent === "string" ? query.payment_intent : "";

  let state: PaymentState = "unknown";
  let voucherUrl: string | null = null;

  // Estado real del pago consultado a Stripe (no se confía en la URL)
  if (paymentIntentId.startsWith("pi_")) {
    try {
      const pi = await getStripe().paymentIntents.retrieve(paymentIntentId);
      const belongsToBooking = !bookingId || pi.metadata?.bookingId === bookingId;

      if (belongsToBooking) {
        if (pi.status === "succeeded") state = "succeeded";
        else if (pi.next_action?.oxxo_display_details) {
          state = "oxxo_pending";
          voucherUrl = pi.next_action.oxxo_display_details.hosted_voucher_url ?? null;
        } else if (pi.status === "processing") state = "processing";
        else if (pi.status === "requires_payment_method") state = "failed";
      }
    } catch (error) {
      console.error("Success: no se pudo consultar el PaymentIntent:", error);
    }
  }

  // Datos mínimos de la reserva (sin teléfono ni dirección)
  let summary: { packageName: string; when: string; packageId: string } | null = null;
  if (mongoose.isValidObjectId(bookingId)) {
    try {
      await dbConnect();
      const booking = await Booking.findById(bookingId, {
        packageName: 1,
        packageId: 1,
        eventDate: 1,
        eventTime: 1,
        paymentStatus: 1,
      }).lean();

      if (booking) {
        const { dateLabel, timeLabel } = formatBookingDate(
          booking.eventDate,
          booking.eventTime
        );
        summary = {
          packageName: booking.packageName || "Montaje de revelación",
          when: `${dateLabel}${timeLabel ? ` · ${timeLabel} hrs` : ""}`,
          packageId: String(booking.packageId),
        };
        if (state === "unknown" && booking.paymentStatus === "anticipo_pagado") {
          state = "succeeded";
        }
      }
    } catch (error) {
      console.error("Success: no se pudo cargar la reserva:", error);
    }
  }

  const content: Record<
    PaymentState,
    { icon: React.ReactNode; tone: string; title: string; detail: string }
  > = {
    succeeded: {
      icon: <CheckCircle2 className="w-10 h-10" />,
      tone: "text-emerald-400 border-emerald-500/40 shadow-[0_0_40px_rgba(16,185,129,0.15)]",
      title: "¡Tu fecha está asegurada! 💙💗",
      detail:
        "Recibimos tu anticipo. Te enviamos la confirmación por correo y te contactaremos por WhatsApp para coordinar el montaje.",
    },
    oxxo_pending: {
      icon: <Store className="w-10 h-10" />,
      tone: "text-amber-400 border-amber-500/40 shadow-[0_0_40px_rgba(217,119,6,0.15)]",
      title: "Tu ficha de OXXO está lista",
      detail:
        "Paga en cualquier OXXO antes de que venza la ficha. Tu fecha se confirma automáticamente en cuanto se registre el pago.",
    },
    processing: {
      icon: <Clock className="w-10 h-10" />,
      tone: "text-cyan-400 border-cyan-500/40 shadow-[0_0_40px_rgba(34,211,238,0.15)]",
      title: "Estamos procesando tu pago",
      detail:
        "Puede tardar unos minutos. Te avisaremos por correo en cuanto se confirme.",
    },
    failed: {
      icon: <AlertTriangle className="w-10 h-10" />,
      tone: "text-rose-400 border-rose-500/40 shadow-[0_0_40px_rgba(244,63,94,0.15)]",
      title: "El pago no se completó",
      detail:
        "No se realizó ningún cargo. Puedes intentarlo de nuevo con otro método de pago.",
    },
    unknown: {
      icon: <CheckCircle2 className="w-10 h-10" />,
      tone: "text-slate-300 border-slate-700",
      title: "Recibimos tu solicitud",
      detail:
        "Si ya pagaste, en unos minutos recibirás la confirmación por correo. Cualquier duda, escríbenos por WhatsApp.",
    },
  };

  const view = content[state];

  return (
    <main className="min-h-screen bg-[#020617] text-white pt-28 pb-20 px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[36rem] h-[36rem] rounded-full bg-cyan-500/10 blur-[140px]" />

      <div className="relative max-w-lg mx-auto bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-[2rem] p-8 sm:p-10 text-center space-y-6">
        <div
          className={`w-20 h-20 mx-auto rounded-full border-2 bg-black/30 flex items-center justify-center ${view.tone}`}
        >
          {view.icon}
        </div>

        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{view.title}</h1>
          <p className="text-slate-400 leading-relaxed">{view.detail}</p>
        </div>

        {summary && (
          <div className="rounded-2xl bg-black/30 border border-slate-800 p-5 text-left">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
              Tu reserva
            </p>
            <p className="font-bold mt-2">{summary.packageName}</p>
            <p className="flex items-center gap-2 text-sm text-slate-400 mt-1 capitalize">
              <CalendarDays className="w-4 h-4 text-cyan-400" />
              {summary.when}
            </p>
            {bookingId && (
              <p className="text-xs text-slate-500 mt-3 font-mono">
                Folio: {bookingId.slice(-8).toUpperCase()}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col gap-3">
          {voucherUrl && (
            <a
              href={voucherUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black transition-colors"
            >
              Ver mi ficha de OXXO
            </a>
          )}

          {state === "failed" && summary && (
            <Link
              href={`/reservar/${summary.packageId}/pago?booking=${bookingId}`}
              className="w-full py-4 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-black font-black transition-colors"
            >
              Intentar de nuevo
            </Link>
          )}

          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
              `Hola, acabo de reservar${bookingId ? ` (folio ${bookingId.slice(-8).toUpperCase()})` : ""} y tengo una duda.`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-4 rounded-2xl border border-slate-700 hover:border-emerald-500/60 text-slate-200 font-bold transition-colors inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-5 h-5 text-emerald-400" />
            Escríbenos por WhatsApp
          </a>

          <Link href="/" className="text-sm text-slate-500 hover:text-slate-300">
            Volver al inicio
          </Link>
        </div>
      </div>
    </main>
  );
}