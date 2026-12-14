import { NextResponse } from "next/server";
import Stripe from "stripe";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Package from "@/models/Package";

// Si el paquete no tiene anticipo configurado, se cobra este porcentaje
const DEFAULT_DEPOSIT_RATE = 0.5;
// Stripe exige un mínimo de $10 MXN por cobro
const MIN_AMOUNT_MXN = 10;

let stripeClient: Stripe | null = null;

// Inicialización perezosa: el build no truena si falta la variable
function getStripe(): Stripe {
  if (!stripeClient) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error("STRIPE_SECRET_KEY no está configurada");
    }
    // Sin apiVersion: el SDK usa la versión con la que fue publicado
    stripeClient = new Stripe(secretKey);
  }
  return stripeClient;
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const rawId = (body as { packageId?: unknown } | null)?.packageId;
  const packageId = typeof rawId === "string" ? rawId.trim() : "";

  if (!mongoose.isValidObjectId(packageId)) {
    return NextResponse.json(
      { error: "Identificador de paquete inválido" },
      { status: 400 }
    );
  }

  try {
    await dbConnect();
    const pkg = await Package.findOne({ _id: packageId, isActive: true }).lean();

    if (!pkg) {
      return NextResponse.json(
        { error: "Paquete no encontrado" },
        { status: 404 }
      );
    }

    const basePrice = Number(pkg.basePrice) || 0;
    const configuredDeposit = Number(pkg.depositPrice) || 0;

    // Usa el anticipo del admin; si no hay, el 50% del precio base
    const depositMXN =
      configuredDeposit > 0 && configuredDeposit <= basePrice
        ? configuredDeposit
        : basePrice * DEFAULT_DEPOSIT_RATE;

    const amount = Math.round(depositMXN * 100); // Stripe trabaja en centavos

    if (amount < MIN_AMOUNT_MXN * 100) {
      return NextResponse.json(
        { error: "El anticipo de este paquete es menor al mínimo permitido" },
        { status: 400 }
      );
    }

    const paymentIntent = await getStripe().paymentIntents.create({
      amount,
      currency: "mxn",
      // Los métodos (tarjeta, OXXO, etc.) se activan en Stripe Dashboard
      automatic_payment_methods: { enabled: true },
      description: `Anticipo – ${pkg.name}`.slice(0, 1000),
      metadata: {
        packageId: String(pkg._id),
        packageSlug: String(pkg.slug || ""),
        packageName: String(pkg.name || "").slice(0, 450),
        basePrice: String(basePrice),
        depositAmount: String(depositMXN),
      },
    });

    if (!paymentIntent.client_secret) {
      throw new Error("Stripe no devolvió client_secret");
    }

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: depositMXN,
      currency: "mxn",
    });
  } catch (error) {
    console.error("Error al crear PaymentIntent:", error);
    return NextResponse.json(
      { error: "No se pudo iniciar el pago. Intenta de nuevo." },
      { status: 500 }
    );
  }
}