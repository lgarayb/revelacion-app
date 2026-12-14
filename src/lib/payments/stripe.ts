import Stripe from "stripe";

/**
 * Estados de pago que significan "el anticipo ya entró".
 */
export const PAID_PAYMENT_STATUSES = ["anticipo_pagado", "pagado"];

let stripeClient: Stripe | null = null;

/**
 * Cliente de Stripe del lado del servidor.
 * Inicialización perezosa: el build no truena si falta la variable.
 * Sin apiVersion: el SDK usa la versión con la que fue publicado.
 */
export function getStripe(): Stripe {
  if (!stripeClient) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error("STRIPE_SECRET_KEY no está configurada");
    }
    stripeClient = new Stripe(secretKey);
  }
  return stripeClient;
}