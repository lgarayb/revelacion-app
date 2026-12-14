"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { loadStripe, type Appearance, type Stripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { AlertTriangle, Loader2, Lock } from "lucide-react";

const appearance: Appearance = {
  theme: "night",
  variables: {
    colorPrimary: "#22d3ee",
    colorBackground: "#0a0f1e",
    colorText: "#f8fafc",
    colorTextSecondary: "#94a3b8",
    colorDanger: "#fb7185",
    borderRadius: "12px",
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
    spacingUnit: "4px",
  },
  rules: {
    ".Input": { border: "1px solid #334155", boxShadow: "none" },
    ".Input:focus": { border: "1px solid #22d3ee" },
    ".Tab": { border: "1px solid #334155" },
    ".Tab--selected": { border: "1px solid #22d3ee" },
  },
};

// Una sola instancia de Stripe.js por llave pública
const stripePromises = new Map<string, Promise<Stripe | null>>();
function getStripePromise(publishableKey: string) {
  if (!stripePromises.has(publishableKey)) {
    stripePromises.set(publishableKey, loadStripe(publishableKey));
  }
  return stripePromises.get(publishableKey)!;
}

interface StripeCheckoutProps {
  bookingId: string;
  publishableKey: string;
  amountLabel: string;
}

export default function StripeCheckout({
  bookingId,
  publishableKey,
  amountLabel,
}: StripeCheckoutProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requested = useRef(false);

  useEffect(() => {
    // Evita doble llamada (React Strict Mode en desarrollo)
    if (requested.current) return;
    requested.current = true;

    (async () => {
      try {
        const res = await fetch("/api/stripe/create-intent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingId }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          clientSecret?: string;
          error?: string;
          alreadyPaid?: boolean;
        };

        if (data.alreadyPaid) {
          window.location.href = `/success?booking=${encodeURIComponent(bookingId)}`;
          return;
        }
        if (!res.ok || !data.clientSecret) {
          throw new Error(data.error || "No se pudo iniciar el pago.");
        }
        setClientSecret(data.clientSecret);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo iniciar el pago.");
      }
    })();
  }, [bookingId]);

  if (error) {
    return (
      <div className="flex items-start gap-3 p-5 rounded-2xl border border-rose-500/40 bg-rose-500/10 text-rose-200">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">No pudimos preparar el pago</p>
          <p className="text-sm text-rose-200/80 mt-1">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 text-sm font-bold underline underline-offset-4"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="flex items-center justify-center gap-3 py-16 text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin" />
        Preparando pago seguro…
      </div>
    );
  }

  return (
    <Elements
      stripe={getStripePromise(publishableKey)}
      options={{ clientSecret, appearance, locale: "es-419" }}
    >
      <PaymentForm bookingId={bookingId} amountLabel={amountLabel} />
    </Elements>
  );
}

function PaymentForm({
  bookingId,
  amountLabel,
}: {
  bookingId: string;
  amountLabel: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    setMessage(null);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/success?booking=${encodeURIComponent(bookingId)}`,
      },
    });

    // Solo llega aquí si hubo error; si no, Stripe redirige a return_url
    if (error) {
      setMessage(
        error.type === "card_error" || error.type === "validation_error"
          ? error.message || "Revisa los datos de pago."
          : "Ocurrió un error inesperado. Intenta de nuevo."
      );
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement
        options={{ layout: "tabs" }}
        onReady={() => setReady(true)}
      />

      {message && (
        <p className="flex items-start gap-2 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl p-3">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={!stripe || !ready || submitting}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-black font-black text-base uppercase tracking-widest transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_10px_30px_rgba(34,211,238,0.25)] flex items-center justify-center gap-3"
      >
        {submitting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" /> Procesando…
          </>
        ) : (
          <>
            <Lock className="w-5 h-5" /> Pagar anticipo {amountLabel}
          </>
        )}
      </button>
    </form>
  );
}