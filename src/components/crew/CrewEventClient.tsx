"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  Coins,
  EyeOff,
  Flame,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  StickyNote,
  Users,
} from "lucide-react";
import type { EventStatus } from "@/models/Booking";
import { updateEventStatus } from "@/app/(admin)/admin/actions";
import {
  revealResult,
  type RevealResult,
} from "@/app/(cuadrilla)/cuadrilla/[eventoId]/actions";

export type MedicalState = "sin_enlace" | "pendiente" | "registrado";

export interface CrewEventData {
  bookingId: string;
  packageName: string;
  highlights: string[];
  clientName: string;
  clientPhone: string | null;
  address: string | null;
  notes: string | null;
  dateLabel: string;
  timeLabel: string | null;
  eventStatus: EventStatus;
  crew: string | null;
  balance: number;
  isPaid: boolean;
  medicalState: MedicalState;
  revealedAt: string | null;
  revealOpensAt: string;
  revealClosesAt: string;
}

const AUTO_HIDE_MS = 20_000;

const STATUS_FLOW: { status: EventStatus; label: string; className: string }[] = [
  { status: "en_camino", label: "Vamos en camino", className: "bg-amber-500 hover:bg-amber-400 text-black" },
  { status: "montando", label: "Llegamos · Montando", className: "bg-rose-500 hover:bg-rose-400 text-white" },
  { status: "completado", label: "Montaje completado", className: "bg-emerald-500 hover:bg-emerald-400 text-black" },
];

const STATUS_LABELS: Record<EventStatus, string> = {
  agendado: "Agendado",
  confirmado: "Confirmado",
  en_camino: "En camino",
  montando: "Montando",
  completado: "Completado",
  cancelado: "Cancelado",
};

const COLOR_STYLES: Record<"AZUL" | "ROSA", string> = {
  AZUL: "bg-sky-500 text-white shadow-[0_0_60px_rgba(14,165,233,0.6)]",
  ROSA: "bg-pink-500 text-white shadow-[0_0_60px_rgba(236,72,153,0.6)]",
};

const timeFormatter = new Intl.DateTimeFormat("es-MX", {
  timeZone: "America/Mexico_City",
  weekday: "short",
  day: "numeric",
  month: "short",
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

export default function CrewEventClient({ data }: { data: CrewEventData }) {
  const [status, setStatus] = useState<EventStatus>(data.eventStatus);
  const [isPending, startTransition] = useTransition();
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const phone = normalizePhone(data.clientPhone);

  const changeStatus = (next: EventStatus) => {
    startTransition(async () => {
      const result = await updateEventStatus(data.bookingId, next);
      if (result.ok) {
        setStatus(next);
        toast.success(`Estado: ${STATUS_LABELS[next]}`);
      } else {
        toast.error(result.error || "No se pudo actualizar");
      }
    });
  };

  const checklist = [
    ...data.highlights,
    "Zona de seguridad delimitada",
    "Familia y fotógrafo en posición",
    ...(data.balance > 0 ? [`Saldo cobrado: ${formatMoney(data.balance)}`] : []),
  ];

  return (
    <div className="min-h-[100dvh] bg-[#020617] text-slate-200 font-sans pb-24">
      <Toaster
        position="top-center"
        toastOptions={{
          style: { background: "#0a0f1e", color: "#fff", border: "1px solid #1e293b" },
        }}
      />

      <header className="sticky top-0 z-20 bg-[#020617]/90 backdrop-blur-xl border-b border-slate-800 px-4 py-3 flex items-center justify-between">
        <h1 className="font-black text-amber-400 flex items-center gap-2 tracking-wider">
          <Flame size={20} /> CUADRILLA
        </h1>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/5 border border-slate-700 text-slate-200">
          {STATUS_LABELS[status]}
        </span>
      </header>

      <main className="p-4 space-y-5 max-w-xl mx-auto">
        {/* EVENTO */}
        <section className="bg-[#0a0f1e]/80 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
              {data.packageName}
            </p>
            <h2 className="text-2xl font-black text-white mt-1">{data.clientName}</h2>
          </div>

          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-slate-400 shrink-0" />
            <div>
              <p className="text-2xl font-black font-mono text-white">
                {data.timeLabel ? `${data.timeLabel} hrs` : "Hora por confirmar"}
              </p>
              <p className="text-sm text-slate-400 capitalize">{data.dateLabel}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <p className="text-white">{data.address || "Dirección pendiente"}</p>
          </div>

          {data.crew && (
            <p className="flex items-center gap-3 text-sm text-slate-300">
              <Users className="w-5 h-5 text-amber-400 shrink-0" /> {data.crew}
            </p>
          )}

          {data.notes && (
            <p className="flex items-start gap-3 text-sm text-slate-300 bg-black/30 border border-slate-800 rounded-xl p-3">
              <StickyNote className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" /> {data.notes}
            </p>
          )}

          {data.balance > 0 && (
            <p className="flex items-center gap-3 text-sm font-bold text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
              <Coins className="w-5 h-5 shrink-0" /> Cobrar en sitio: {formatMoney(data.balance)}
            </p>
          )}

          <div className="grid grid-cols-3 gap-2 pt-1">
            {data.address ? (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(data.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
              >
                <Navigation className="w-5 h-5" /> Ruta
              </a>
            ) : (
              <span className="flex flex-col items-center gap-1 py-3 rounded-xl bg-slate-900 text-slate-600 text-xs font-bold">
                <Navigation className="w-5 h-5" /> Ruta
              </span>
            )}
            {phone ? (
              <a
                href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hola ${data.clientName.split(" ")[0]}, somos la cuadrilla de Revelación.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                <MessageCircle className="w-5 h-5" /> WhatsApp
              </a>
            ) : (
              <span className="flex flex-col items-center gap-1 py-3 rounded-xl bg-slate-900 text-slate-600 text-xs font-bold">
                <MessageCircle className="w-5 h-5" /> WhatsApp
              </span>
            )}
            {phone ? (
              <a
                href={`tel:+${phone}`}
                className="flex flex-col items-center gap-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
              >
                <Phone className="w-5 h-5" /> Llamar
              </a>
            ) : (
              <span className="flex flex-col items-center gap-1 py-3 rounded-xl bg-slate-900 text-slate-600 text-xs font-bold">
                <Phone className="w-5 h-5" /> Llamar
              </span>
            )}
          </div>
        </section>

        {/* ESTADO */}
        {status !== "cancelado" && (
          <section className="space-y-2">
            {STATUS_FLOW.map((step) => {
              const active = status === step.status;
              return (
                <button
                  key={step.status}
                  type="button"
                  disabled={isPending || active}
                  onClick={() => changeStatus(step.status)}
                  className={`w-full py-4 rounded-2xl font-black text-sm uppercase tracking-widest transition-colors flex items-center justify-center gap-2 disabled:cursor-default ${
                    active
                      ? "bg-white/5 border border-slate-700 text-slate-400"
                      : step.className
                  }`}
                >
                  {active && <CheckCircle2 className="w-5 h-5" />}
                  {step.label}
                  {isPending && !active && <Loader2 className="w-4 h-4 animate-spin" />}
                </button>
              );
            })}
          </section>
        )}

        {/* RESULTADO */}
        <RevealSection data={data} />

        {/* CHECKLIST */}
        <section className="bg-[#0a0f1e]/80 border border-slate-800 rounded-2xl p-5">
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-amber-400" /> Checklist del montaje
          </h3>
          <ul className="space-y-2">
            {checklist.map((item) => (
              <li key={item}>
                <label className="flex items-center gap-3 p-3 rounded-xl bg-black/30 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!checked[item]}
                    onChange={(e) =>
                      setChecked((prev) => ({ ...prev, [item]: e.target.checked }))
                    }
                    className="w-5 h-5 rounded border-slate-600 bg-black/40 text-emerald-500 focus:ring-emerald-500/50"
                  />
                  <span className={`text-sm ${checked[item] ? "line-through text-slate-500" : "text-slate-200"}`}>
                    {item}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-500 mt-3">
            El checklist es de apoyo y se reinicia al recargar la página.
          </p>
        </section>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------

function RevealSection({ data }: { data: CrewEventData }) {
  const [step, setStep] = useState<"hidden" | "confirm" | "loading" | "shown">("hidden");
  const [result, setResult] = useState<RevealResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hideTimer = useRef<number | null>(null);

  const now = Date.now();
  const opensAt = new Date(data.revealOpensAt);
  const windowOpen = now >= opensAt.getTime() && now <= new Date(data.revealClosesAt).getTime();

  const hide = () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    hideTimer.current = null;
    setResult(null); // el resultado no se queda en memoria
    setStep("hidden");
  };

  useEffect(() => {
    return () => {
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    };
  }, []);

  const reveal = async () => {
    setStep("loading");
    setError(null);
    const response = await revealResult(data.bookingId);
    if (!response.ok) {
      setError(response.error || "No se pudo obtener el resultado");
      setStep("hidden");
      return;
    }
    setResult(response);
    setStep("shown");
    hideTimer.current = window.setTimeout(hide, AUTO_HIDE_MS);
  };

  return (
    <section className="bg-[#0a0f1e]/80 border border-slate-800 rounded-2xl p-5 text-center space-y-4">
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-[0.25em] flex items-center justify-center gap-2">
        <Lock className="w-4 h-4" /> Color a cargar
      </h3>

      {data.medicalState !== "registrado" ? (
        <div className="flex items-start gap-3 text-left p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-200">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="text-sm">
            {data.medicalState === "sin_enlace"
              ? "Este evento no tiene enlace médico. Avisa al administrador antes de salir."
              : "El médico todavía no registra el resultado. Avisa al administrador antes de salir."}
          </p>
        </div>
      ) : !windowOpen ? (
        <div className="p-5 rounded-xl bg-black/30 border border-slate-800 space-y-2">
          <ShieldCheck className="w-8 h-8 text-emerald-400 mx-auto" />
          <p className="text-sm text-slate-300 font-semibold">Resultado recibido y resguardado</p>
          <p className="text-xs text-slate-500 capitalize">
            Disponible desde: {timeFormatter.format(opensAt)} hrs
          </p>
        </div>
      ) : step === "shown" && result?.colors ? (
        <div className="space-y-3">
          <div className={`grid gap-3 ${result.colors.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {result.colors.map((color, index) => (
              <div
                key={`${color}-${index}`}
                className={`py-10 rounded-2xl text-4xl font-black tracking-widest ${COLOR_STYLES[color]}`}
              >
                {color}
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-300">{result.label}</p>
          <button
            type="button"
            onClick={hide}
            className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center gap-2"
          >
            <EyeOff className="w-4 h-4" /> Ocultar ahora
          </button>
          <p className="text-[11px] text-slate-500">Se oculta solo en 20 segundos.</p>
        </div>
      ) : step === "confirm" ? (
        <div className="space-y-3">
          <p className="text-sm text-amber-300 font-semibold">
            Asegúrate de que nadie de la familia pueda ver tu pantalla.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setStep("hidden")}
              className="py-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={reveal}
              className="py-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black"
            >
              Revelar
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={step === "loading"}
          onClick={() => setStep("confirm")}
          className="w-full py-8 bg-black/40 border border-slate-700 rounded-2xl flex flex-col items-center justify-center gap-3 hover:bg-black/60 transition-colors disabled:opacity-60"
        >
          {step === "loading" ? (
            <Loader2 className="w-8 h-8 text-slate-400 animate-spin" />
          ) : (
            <EyeOff className="w-8 h-8 text-slate-500" />
          )}
          <span className="text-slate-300 font-semibold">Tocar para ver el color</span>
          <span className="text-xs text-rose-400 px-6">
            Ábrelo solo cuando estés cargando el equipo, lejos de la familia.
          </span>
        </button>
      )}

      {error && <p className="text-sm text-rose-300">{error}</p>}
      {data.revealedAt && (
        <p className="text-[11px] text-slate-500">
          Consultado por primera vez: {timeFormatter.format(new Date(data.revealedAt))} hrs
        </p>
      )}
    </section>
  );
}