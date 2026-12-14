import { NextResponse } from "next/server";
import type Stripe from "stripe";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Booking from "@/models/Booking";
import Package from "@/models/Package";
import { getStripe, PAID_PAYMENT_STATUSES } from "@/lib/payments/stripe";
import { sendEmail } from "@/lib/brevo";
import { createCalendarEvent } from "@/lib/gcal";
import { bookingConfirmedEmail } from "@/lib/emails/booking-confirmed";
import { formatBookingDate, getEventStart } from "@/lib/booking-dates";
import { createMedicalLink } from "@/lib/medical/links";

const DEFAULT_EVENT_HOURS = 2;

/** Localiza la reserva por metadata.bookingId o, si no hay, por paymentIntentId */
function bookingFilter(paymentIntent: Stripe.PaymentIntent) {
  const bookingId = paymentIntent.metadata?.bookingId;
  if (bookingId && mongoose.isValidObjectId(bookingId)) {
    return { _id: new mongoose.Types.ObjectId(bookingId) };
  }
  return { paymentIntentId: paymentIntent.id };
}

async function handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  await dbConnect();
  const filter = bookingFilter(paymentIntent);
  const amountPaid = (paymentIntent.amount_received || paymentIntent.amount) / 100;

  // Idempotente: solo actualiza (y notifica) la primera vez
  const booking = await Booking.findOneAndUpdate(
    { ...filter, paymentStatus: { $nin: PAID_PAYMENT_STATUSES } },
    {
      $set: {
        paymentStatus: "anticipo_pagado",
        paymentProvider: "stripe",
        paymentIntentId: paymentIntent.id,
        amountPaid,
        paidAt: new Date(),
      },
    },
    { new: true }
  ).lean();

  if (!booking) {
    console.log(`Webhook: ${paymentIntent.id} ya procesado o sin reserva.`);
    return;
  }

  await Booking.updateOne(
    { _id: booking._id, eventStatus: "agendado" },
    { $set: { eventStatus: "confirmado" } }
  );

  console.log(`✅ Anticipo pagado · reserva ${booking._id}`);

  const client = (booking.clientInfo || {}) as Record<string, unknown>;
  const clientName = typeof client.name === "string" ? client.name : "Cliente";
  const clientEmail = typeof client.email === "string" ? client.email : "";
  const clientPhone = typeof client.phone === "string" ? client.phone : "";
  const packageName = booking.packageName || "Montaje de revelación";
  const balance = Math.max((Number(booking.totalAmount) || 0) - amountPaid, 0);
  const { dateLabel, timeLabel } = formatBookingDate(
    booking.eventDate,
    booking.eventTime
  );

  // 1) Enlace médico confidencial (si falla, se puede generar después)
  const { start: eventStart } = getEventStart(booking.eventDate, booking.eventTime);
  let medicalLinkUrl: string | null = null;
  try {
    medicalLinkUrl = await createMedicalLink(booking._id, eventStart);
  } catch (error) {
    console.error(
      "Webhook: no se pudo crear el enlace médico:",
      error instanceof Error ? error.message : error
    );
  }

  // 2) Correo de confirmación con el enlace (si falla, no bloquea el webhook)
  if (clientEmail) {
    try {
      const email = bookingConfirmedEmail({
        clientName,
        packageName,
        dateLabel,
        timeLabel,
        amountPaid,
        balance,
        bookingId: String(booking._id),
        medicalLinkUrl,
      });
      await sendEmail({
        toEmail: clientEmail,
        toName: clientName,
        subject: email.subject,
        htmlContent: email.html,
      });
    } catch (error) {
      console.error("Webhook: no se pudo enviar el correo:", error);
    }
  }

  // 3) Evento en Google Calendar (si falla, no bloquea el webhook)
  try {
    const pkg = mongoose.isValidObjectId(booking.packageId)
      ? await Package.findById(booking.packageId, { durationHours: 1 }).lean()
      : null;
    const hours = Number(pkg?.durationHours) > 0 ? Number(pkg?.durationHours) : DEFAULT_EVENT_HOURS;
    const { hasTime } = getEventStart(booking.eventDate, booking.eventTime);
    const start = eventStart;
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);

    await createCalendarEvent({
      title: `${hasTime ? "" : "[Hora por confirmar] "}${packageName} · ${clientName}`,
      location: typeof booking.address === "string" ? booking.address : "Por confirmar",
      startTime: start,
      endTime: end,
      description: [
        `Cliente: ${clientName}`,
        clientPhone ? `Teléfono: ${clientPhone}` : null,
        `Anticipo pagado: $${amountPaid.toLocaleString("es-MX")} MXN`,
        `Saldo a cobrar en sitio: $${balance.toLocaleString("es-MX")} MXN`,
        `Reserva: ${booking._id}`,
      ]
        .filter(Boolean)
        .join("\n"),
    });
  } catch (error) {
    console.error("Webhook: no se pudo crear el evento en Calendar:", error);
  }
}

async function markPaymentStatus(
  paymentIntent: Stripe.PaymentIntent,
  status: "procesando" | "pendiente"
) {
  await dbConnect();
  await Booking.updateOne(
    {
      ...bookingFilter(paymentIntent),
      paymentStatus: { $nin: PAID_PAYMENT_STATUSES },
    },
    {
      $set: {
        paymentStatus: status,
        paymentProvider: "stripe",
        paymentIntentId: paymentIntent.id,
      },
    }
  );
}

export async function POST(req: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET no está configurada");
    return NextResponse.json({ error: "Webhook no configurado" }, { status: 500 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Falta la firma" }, { status: 400 });
  }

  const payload = await req.text();
  let event: Stripe.Event;

  try {
    event = getStripe().webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error) {
    console.error("Firma de webhook inválida:", error);
    return NextResponse.json({ error: "Firma inválida" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        await handlePaymentSucceeded(event.data.object);
        break;
      case "payment_intent.processing":
        // Ej. OXXO: ficha generada, esperando el pago en tienda
        await markPaymentStatus(event.data.object, "procesando");
        break;
      case "payment_intent.payment_failed":
        await markPaymentStatus(event.data.object, "pendiente");
        break;
      default:
        break;
    }
  } catch (error) {
    // 500 → Stripe reintenta automáticamente
    console.error(`Error procesando ${event.type}:`, error);
    return NextResponse.json({ error: "Error procesando el evento" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}