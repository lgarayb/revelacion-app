"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  Coins,
  Copy,
  KeyRound,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Radio,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { EventStatus } from "@/models/Booking";
import type { LiveData, LiveOperation, MedicalStatus } from "@/lib/admin/live";
import { updateEventStatus } from "@/app/(admin)/admin/actions";
import { regenerateMedicalLink } from "@/app/(admin)/admin/live/actions";

const AUTO_REFRESH_MS = 30_000;

const STATUS_META: Record<EventStatus, { label: string; chip: string; bar: string }> = {
  agendado: { label: "Agendado", chip: "bg-slate-500/15 text-slate-300 border-slate-500/30", bar: "bg-slate-500" },
  confirmado: { label: "Confirmado", chip: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30", bar: "bg-cyan-400" },
  en_camino: { label: "En camino", chip: "bg-amber-500/15 text-amber-300 border-amber-500/30", bar: "bg-amber-400" },
  montando: { label: "Montando", chip: "bg-rose-500/15 text-rose-300 border-rose-500/30", bar: "bg-rose-400" },
  completado: { label: "Completado", chip: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30", bar: "bg-emerald-400" },
  cancelado: { label: "Cancelado", chip: "bg-red-500/15 text-red-300 border-red-500/30", bar: "bg-red-500" },
};

const STATUS_OPTIONS = Object.keys(STATUS_META) as EventStatus[];

// Nunca se muestra el resultado: solo si ya llegó
const MEDICAL_META: Record<MedicalStatus, { label: string; className: string }> = {
  sin_enlace: { label: "Sin enlace médico", className: "bg-red-500/10 text-red-300 border-red-500/30" },
  pendiente: { label: "Esperando al médico", className: "bg-amber-500/10 text-amber-300 border-amber-500/30" },
  registrado: { label: "Resultado recibido ✓", className: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30" },
  revelado: { label: "Consultado por cuadrilla ✓", className: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30" },
};

const timeFormatter = new Intl.DateTimeFormat("es-MX", {
  timeZone: "America/Mexico_City",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function normalizePhone(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `52${digits}`;
  return digits.length >= 11 ? digits : null;
}

function sentenceCase(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function LiveClient({
  data,
  errorMessage,
}: {
  data: LiveData | null;
  errorMessage: string | null;
}) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        startRefresh(() => router.refresh());
      }
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [router]);

  const operations = data?.operations || [];
  const active = operations.filter(
    (op) => op.eventStatus === "en_camino" || op.eventStatus === "montando"
  );
  const today = operations.filter(
    (op) => op.dayKey === data?.todayKey && !active.includes(op)
  );
  const tomorrow = operations.filter(
    (op) => op.dayKey === data?.tomorrowKey && !active.includes(op)
  );
  const missingResult = operations.filter(
    (op) => op.isPaid && (op.medicalStatus === "sin_enlace" || op.medicalStatus === "pendiente")
  ).length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <Toaster
        position="top-right"
        toastOptions={{
          style: { background: "#0a0f1e", color: "#fff", border: "1px solid #1e293b" },
        }}
      />

      <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
            <Radio className="w-7 h-7 text-emerald-400 animate-pulse" />
            Torre de Control
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {data
              ? `Actualizado ${timeFormatter.format(new Date(data.generatedAt))} hrs · se refresca cada 30 s`
              : "Sin datos"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
            {active.length} en ruta o montando
          </span>
          {missingResult > 0 && (
            <span className="px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-bold">
              {missingResult} sin resultado médico
            </span>
          )}
          <button
            type="button"
            onClick={() => startRefresh(() => router.refresh())}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0a0f1e]/80 border border-slate-800 hover:border-slate-600 text-slate-200 text-sm font-semibold disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
            Actualizar
          </button>
        </div>
      </header>

      {errorMessage && (
        <div className="flex items-start gap-3 p-5 rounded-2xl border border-red-500/40 bg-red-500/10 text-red-200">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm">{errorMessage}</p>
        </div>
      )}

      {data && (
        <>
          <Section title="En ruta o montando" accent="text-amber-400" ops={active} empty="Ninguna cuadrilla en ruta en este momento." />
          <Section title="Hoy" accent="text-cyan-400" ops={today} empty="No hay más montajes programados para hoy." />
          <Section title="Mañana" accent="text-rose-400" ops={tomorrow} empty="Sin eventos para mañana." />
        </>
      )}
    </div>
  );
}

function Section({
  title,
  accent,
  ops,
  empty,
}: {
  title: string;
  accent: string;
  ops: LiveOperation[];
  empty: string;
}) {
  return (
    <section>
      <div className="flex items-center gap-3 mb-4">
        <h2 className={`text-lg font-bold ${accent}`}>{title}</h2>
        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-bold">
          {ops.length}
        </span>
      </div>
      {ops.length === 0 ? (
        <div className="bg-[#0a0f1e]/60 border border-dashed border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-500">
          {empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {ops.map((op) => (
            <OperationCard key={op.id} op={op} />
          ))}
        </div>
      )}
    </section>
  );
}

function OperationCard({ op }: { op: LiveOperation }) {
  const [isPending, startTransition] = useTransition();
  const [linkStep, setLinkStep] = useState<"idle" | "confirm" | "loading">("idle");
  const [medicalUrl, setMedicalUrl] = useState<string | null>(null);
  const meta = STATUS_META[op.eventStatus] || STATUS_META.agendado;
  const medical = MEDICAL_META[op.medicalStatus];
  const phone = normalizePhone(op.clientPhone);
  const canRegenerate =
    op.isPaid && (op.medicalStatus === "sin_enlace" || op.medicalStatus === "pendiente");

  const changeStatus = (status: EventStatus) => {
    startTransition(async () => {
      const result = await updateEventStatus(op.id, status);
      if (result.ok) toast.success(`Estado: ${STATUS_META[status].label}`);
      else toast.error(result.error || "No se pudo actualizar");
    });
  };

  const generateLink = async () => {
    setLinkStep("loading");
    const result = await regenerateMedicalLink(op.id);
    if (result.ok && result.url) {
      setMedicalUrl(result.url);
      toast.success("Enlace médico generado");
    } else {
      toast.error(result.error || "No se pudo generar el enlace");
    }
    setLinkStep("idle");
  };

  const copyLink = async () => {
    if (!medicalUrl) return;
    try {
      await navigator.clipboard.writeText(medicalUrl);
      toast.success("Enlace copiado");
    } catch {
      toast.error("No se pudo copiar. Selecciónalo manualmente.");
    }
  };

  return (
    <article className="relative bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl overflow-hidden">
      <div className={`absolute top-0 left-0 w-1 h-full ${meta.bar}`} />
      <div className="p-5 pl-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xl font-black text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              {op.timeLabel ? `${op.timeLabel} hrs` : "Hora por confirmar"}
            </p>
            <p className="text-xs text-slate-500">{sentenceCase(op.dateLabel)}</p>
            <h3 className="text-base font-bold text-white mt-2 truncate">{op.packageName}</h3>
            <p className="text-sm text-slate-400 truncate">{op.clientName}</p>
          </div>
          <div className="flex flex-col items-end gap-2 shrink-0">
            {isPending && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
            <select
              aria-label="Estado del montaje"
              value={op.eventStatus}
              disabled={isPending}
              onChange={(e) => changeStatus(e.target.value as EventStatus)}
              className={`text-xs font-bold rounded-full border px-3 py-1.5 bg-transparent cursor-pointer focus:outline-none ${meta.chip}`}
            >
              {STATUS_OPTIONS.map((status) => (
                <option key={status} value={status} className="bg-[#0a0f1e] text-white">
                  {STATUS_META[status].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="rounded-xl bg-black/30 border border-slate-800/80 p-4 space-y-2 text-sm text-slate-300">
          <p className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            {op.address || <span className="italic text-slate-500">Dirección pendiente</span>}
          </p>
          <p className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-amber-400 shrink-0" />
            {op.crew || <span className="font-semibold text-rose-300">Sin cuadrilla asignada</span>}
          </p>
          {op.balance > 0 && (
            <p className="flex items-center gap-2 text-amber-300 font-semibold">
              <Coins className="w-4 h-4 shrink-0" /> Cobrar en sitio: {formatMoney(op.balance)}
            </p>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${medical.className}`}>
              <ShieldCheck className="inline w-3 h-3 mr-1 -mt-0.5" />
              {medical.label}
            </span>
            {!op.isPaid && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold border bg-rose-500/10 text-rose-300 border-rose-500/30">
                Anticipo pendiente
              </span>
            )}
          </div>
        </div>

        {/* Enlace médico */}
        {canRegenerate && (
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-4 space-y-3">
            {medicalUrl ? (
              <>
                <p className="text-xs text-cyan-200 font-semibold">
                  Enlace nuevo (el anterior ya no funciona):
                </p>
                <p className="text-[11px] font-mono text-slate-300 break-all bg-black/40 rounded-lg p-2">
                  {medicalUrl}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copiar
                  </button>
                  {phone ? (
                    <a
                      href={`https://wa.me/${phone}?text=${encodeURIComponent(
                        `Hola ${op.clientName.split(" ")[0]}, este es tu enlace confidencial de Revelación. Reenvíalo a tu médico o laboratorio para que registre el resultado (no lo muestra, solo lo registra): ${medicalUrl}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Enviar por WhatsApp
                    </a>
                  ) : (
                    <span className="flex items-center justify-center py-2 rounded-lg bg-slate-900 text-slate-600 text-xs font-bold">
                      Sin teléfono
                    </span>
                  )}
                </div>
              </>
            ) : linkStep === "confirm" ? (
              <div className="space-y-2">
                <p className="text-xs text-amber-300">
                  Se generará un enlace nuevo y el anterior dejará de funcionar. ¿Continuar?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLinkStep("idle")}
                    className="py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={generateLink}
                    className="py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-black"
                  >
                    Generar
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={linkStep === "loading"}
                onClick={() => setLinkStep("confirm")}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-200 text-xs font-bold disabled:opacity-60"
              >
                {linkStep === "loading" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <KeyRound className="w-4 h-4" />
                )}
                {op.medicalStatus === "sin_enlace" ? "Generar enlace médico" : "Regenerar enlace médico"}
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {op.address ? (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(op.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
            >
              <Navigation className="w-4 h-4" /> Ruta
            </a>
          ) : (
            <span className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 text-slate-600 text-xs font-bold">
              <Navigation className="w-4 h-4" /> Ruta
            </span>
          )}
          {phone ? (
            <a
              href={`https://wa.me/${phone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </a>
          ) : (
            <span className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 text-slate-600 text-xs font-bold">
              <MessageCircle className="w-4 h-4" /> WhatsApp
            </span>
          )}
          <Link
            href={`/cuadrilla/${op.id}`}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black"
          >
            Cuadrilla <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}