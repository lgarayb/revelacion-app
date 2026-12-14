import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import { getStripe, PAID_PAYMENT_STATUSES } from "@/lib/payments/stripe";

// Stripe exige un mínimo de $10 MXN por cobro
const MIN_AMOUNT_CENTS = 10 * 100;

// PaymentIntents que todavía se pueden reutilizar (evita duplicados al recargar)
const REUSABLE_STATUSES = new Set([
  "requires_payment_method",
  "requires_confirmation",
  "requires_action",
]);

function isValidEmail(value: unknown): value is string {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const rawId = (body as { bookingId?: unknown } | null)?.bookingId;
  const bookingId = typeof rawId === "string" ? rawId.trim() : "";

  if (!mongoose.isValidObjectId(bookingId)) {
    return NextResponse.json(
      { error: "No encontramos tu reserva. Vuelve a llenar tus datos." },
      { status: 400 }
    );
  }

  try {
    await dbConnect();
    const booking = await Booking.findById(bookingId).lean();

    if (!booking) {
      return NextResponse.json(
        { error: "No encontramos tu reserva. Vuelve a llenar tus datos." },
        { status: 404 }
      );
    }

    if (PAID_PAYMENT_STATUSES.includes(String(booking.paymentStatus))) {
      return NextResponse.json(
        { error: "Esta reserva ya está pagada.", alreadyPaid: true },
        { status: 409 }
      );
    }

    if (booking.eventStatus === "cancelado") {
      return NextResponse.json(
        { error: "Esta reserva fue cancelada." },
        { status: 409 }
      );
    }

    // El monto sale de la reserva (calculado al crearla), nunca del navegador
    const amount = Math.round((Number(booking.advanceAmount) || 0) * 100);
    if (amount < MIN_AMOUNT_CENTS) {
      return NextResponse.json(
        { error: "El anticipo de esta reserva no es válido." },
        { status: 400 }
      );
    }

    const stripe = getStripe();

    // 1) Reutilizar el PaymentIntent existente si sigue abierto
    if (booking.paymentIntentId) {
      try {
        const existing = await stripe.paymentIntents.retrieve(
          booking.paymentIntentId
        );

        if (existing.status === "succeeded") {
          return NextResponse.json(
            { error: "Esta reserva ya está pagada.", alreadyPaid: true },
            { status: 409 }
          );
        }

        if (existing.status === "processing") {
          return NextResponse.json(
            {
              error:
                "Tu pago se está procesando. Te avisaremos en cuanto se confirme.",
            },
            { status: 409 }
          );
        }

        if (
          REUSABLE_STATUSES.has(existing.status) &&
          existing.amount === amount &&
          existing.client_secret
        ) {
          return NextResponse.json({
            clientSecret: existing.client_secret,
            amount: amount / 100,
          });
        }
      } catch (error) {
        console.warn("PaymentIntent previo no recuperable, se crea uno nuevo:", error);
      }
    }

    // 2) Crear uno nuevo ligado a la reserva
    const clientEmail = booking.clientInfo?.email;
    const enableMsi = process.env.STRIPE_ENABLE_MSI === "true";

    const paymentIntent = await stripe.paymentIntents.create({
      amount,
      currency: "mxn",
      // Tarjeta, OXXO, etc. se activan en Stripe Dashboard → Payment methods
      automatic_payment_methods: { enabled: true },
      ...(enableMsi
        ? { payment_method_options: { card: { installments: { enabled: true } } } }
        : {}),
      description: `Anticipo – ${booking.packageName || "Montaje de revelación"}`.slice(
        0,
        1000
      ),
      ...(isValidEmail(clientEmail) ? { receipt_email: clientEmail } : {}),
      metadata: {
        bookingId: String(booking._id),
        packageId: String(booking.packageId),
        packageName: String(booking.packageName || "").slice(0, 450),
      },
    });

    if (!paymentIntent.client_secret) {
      throw new Error("Stripe no devolvió client_secret");
    }

    await Booking.updateOne(
      { _id: booking._id },
      { $set: { paymentIntentId: paymentIntent.id, paymentProvider: "stripe" } }
    );

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      amount: amount / 100,
    });
  } catch (error) {
    console.error("Error al crear PaymentIntent:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar el pago. Intenta de nuevo." },
      { status: 500 }
    );
  }
}