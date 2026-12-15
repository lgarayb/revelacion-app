"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  MapPin,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { EventStatus } from "@/models/Booking";
import type {
  CalendarEvent,
  CalendarMedicalStatus,
  CalendarMonthData,
} from "@/lib/admin/calendar";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const STATUS_META: Record<EventStatus, { label: string; chip: string; pill: string }> = {
  agendado: { label: "Agendado", chip: "bg-slate-500/15 text-slate-300 border-slate-500/30", pill: "bg-slate-500/20 text-slate-200 border-l-slate-400" },
  confirmado: { label: "Confirmado", chip: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30", pill: "bg-cyan-500/15 text-cyan-100 border-l-cyan-400" },
  en_camino: { label: "En camino", chip: "bg-amber-500/15 text-amber-300 border-amber-500/30", pill: "bg-amber-500/15 text-amber-100 border-l-amber-400" },
  montando: { label: "Montando", chip: "bg-rose-500/15 text-rose-300 border-rose-500/30", pill: "bg-rose-500/15 text-rose-100 border-l-rose-400" },
  completado: { label: "Completado", chip: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30", pill: "bg-emerald-500/15 text-emerald-100 border-l-emerald-400" },
  cancelado: { label: "Cancelado", chip: "bg-red-500/15 text-red-300 border-red-500/30", pill: "bg-red-500/10 text-red-300/70 border-l-red-500 line-through" },
};

const DOT_COLORS: Record<EventStatus, string> = {
  agendado: "bg-slate-400",
  confirmado: "bg-cyan-400",
  en_camino: "bg-amber-400",
  montando: "bg-rose-400",
  completado: "bg-emerald-400",
  cancelado: "bg-red-500",
};

const MEDICAL_META: Record<CalendarMedicalStatus, { label: string; className: string }> = {
  sin_enlace: { label: "Sin enlace médico", className: "text-red-300" },
  pendiente: { label: "Esperando al médico", className: "text-amber-300" },
  registrado: { label: "Resultado recibido ✓", className: "text-emerald-300" },
};

type Filter = "activos" | "todos" | "sin_pago" | "sin_cuadrilla";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "activos", label: "Activos" },
  { key: "sin_pago", label: "Sin pago" },
  { key: "sin_cuadrilla", label: "Sin cuadrilla" },
  { key: "todos", label: "Todos (incl. cancelados)" },
];

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function monthTitle(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number);
  const label = new Intl.DateTimeFormat("es-MX", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(Date.UTC(y, m - 1, 15)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function dayTitle(dayKey: string): string {
  const label = new Intl.DateTimeFormat("es-MX", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(`${dayKey}T12:00:00Z`));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function buildGrid(monthKey: string): (string | null)[] {
  const [y, m] = monthKey.split("-").map(Number);
  const firstDow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0 = domingo
  const leading = (firstDow + 6) % 7; // semana inicia en lunes
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();

  const cells: (string | null)[] = Array(leading).fill(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(`${monthKey}-${String(day).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function matchesFilter(event: CalendarEvent, filter: Filter): boolean {
  switch (filter) {
    case "todos":
      return true;
    case "sin_pago":
      return event.eventStatus !== "cancelado" && !event.isPaid;
    case "sin_cuadrilla":
      return event.eventStatus !== "cancelado" && event.isPaid && !event.crew;
    default:
      return event.eventStatus !== "cancelado";
  }
}

export default function CalendarClient({
  monthKey,
  data,
  errorMessage,
}: {
  monthKey: string;
  data: CalendarMonthData | null;
  errorMessage: string | null;
}) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [filter, setFilter] = useState<Filter>("activos");

  const todayKey = data?.todayKey || "";
  const events = useMemo(
    () => (data?.events || []).filter((e) => matchesFilter(e, filter)),
    [data, filter]
  );

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const list = map.get(event.dayKey) || [];
      list.push(event);
      map.set(event.dayKey, list);
    }
    return map;
  }, [events]);

  const initialDay =
    todayKey.startsWith(monthKey)
      ? todayKey
      : events[0]?.dayKey || `${monthKey}-01`;
  const [selectedDay, setSelectedDay] = useState<string>(initialDay);
  const selectedEvents = byDay.get(selectedDay) || [];
  const grid = useMemo(() => buildGrid(monthKey), [monthKey]);

  const allMonth = data?.events || [];
  const summary = {
    total: allMonth.filter((e) => e.eventStatus !== "cancelado").length,
    sinPago: allMonth.filter((e) => e.eventStatus !== "cancelado" && !e.isPaid).length,
    sinCuadrilla: allMonth.filter(
      (e) => e.eventStatus !== "cancelado" && e.isPaid && !e.crew
    ).length,
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* ENCABEZADO */}
      <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-3">
            <CalendarIcon className="w-7 h-7 text-cyan-400" />
            {monthTitle(monthKey)}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {summary.total} evento(s) · {summary.sinPago} sin pago · {summary.sinCuadrilla} sin cuadrilla
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/calendario?mes=${shiftMonth(monthKey, -1)}`}
            aria-label="Mes anterior"
            className="p-2.5 rounded-xl bg-[#0a0f1e]/80 border border-slate-800 hover:border-slate-600 text-slate-200"
          >
            <ChevronLeft className="w-4 h-4" />
          </Link>
          <Link
            href="/admin/calendario"
            className="px-4 py-2 rounded-xl bg-[#0a0f1e]/80 border border-slate-800 hover:border-cyan-500/50 text-slate-200 text-sm font-semibold"
          >
            Hoy
          </Link>
          <Link
            href={`/admin/calendario?mes=${shiftMonth(monthKey, 1)}`}
            aria-label="Mes siguiente"
            className="p-2.5 rounded-xl bg-[#0a0f1e]/80 border border-slate-800 hover:border-slate-600 text-slate-200"
          >
            <ChevronRight className="w-4 h-4" />
          </Link>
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

      {/* FILTROS */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              filter === item.key
                ? "bg-amber-500 text-black"
                : "bg-[#0a0f1e]/80 text-slate-400 border border-slate-800 hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6 items-start">
        {/* CUADRÍCULA DEL MES */}
        <section className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-slate-800">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="py-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {grid.map((dayKey, index) => {
              if (!dayKey) {
                return (
                  <div
                    key={`blank-${index}`}
                    className="min-h-[64px] sm:min-h-[110px] border-b border-r border-slate-800/60 bg-black/20"
                  />
                );
              }

              const dayEvents = byDay.get(dayKey) || [];
              const isToday = dayKey === todayKey;
              const isSelected = dayKey === selectedDay;
              const isPast = todayKey !== "" && dayKey < todayKey;

              return (
                <button
                  key={dayKey}
                  type="button"
                  onClick={() => setSelectedDay(dayKey)}
                  className={`min-h-[64px] sm:min-h-[110px] border-b border-r border-slate-800/60 p-1.5 sm:p-2 text-left align-top transition-colors flex flex-col gap-1 ${
                    isSelected ? "bg-cyan-500/10 ring-1 ring-inset ring-cyan-400/60" : "hover:bg-white/[0.03]"
                  } ${isPast ? "opacity-60" : ""}`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                      isToday ? "bg-amber-500 text-black" : "text-slate-300"
                    }`}
                  >
                    {Number(dayKey.slice(8))}
                  </span>

                  {/* Celular: puntos */}
                  <div className="flex flex-wrap gap-1 sm:hidden">
                    {dayEvents.slice(0, 4).map((event) => (
                      <span
                        key={event.id}
                        className={`w-1.5 h-1.5 rounded-full ${DOT_COLORS[event.eventStatus]}`}
                      />
                    ))}
                  </div>

                  {/* Escritorio: etiquetas */}
                  <div className="hidden sm:flex flex-col gap-1 w-full">
                    {dayEvents.slice(0, 3).map((event) => (
                      <span
                        key={event.id}
                        className={`block w-full truncate rounded-md border-l-2 px-1.5 py-0.5 text-[10px] font-semibold ${
                          STATUS_META[event.eventStatus].pill
                        }`}
                      >
                        {event.timeLabel ? `${event.timeLabel} ` : ""}
                        {event.clientName.split(" ")[0]}
                        {!event.isPaid && event.eventStatus !== "cancelado" ? " · $" : ""}
                      </span>
                    ))}
                    {dayEvents.length > 3 && (
                      <span className="text-[10px] text-slate-400 font-semibold">
                        +{dayEvents.length - 3} más
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* DETALLE DEL DÍA */}
        <aside className="space-y-4 xl:sticky xl:top-4">
          <h2 className="text-lg font-bold text-white">{dayTitle(selectedDay)}</h2>

          {selectedEvents.length === 0 ? (
            <div className="bg-[#0a0f1e]/60 border border-dashed border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-500">
              Sin eventos este día.
            </div>
          ) : (
            selectedEvents.map((event) => <DayEventCard key={event.id} event={event} />)
          )}

          <div className="flex flex-wrap gap-3 pt-2 text-[11px] text-slate-400">
            {(Object.keys(DOT_COLORS) as EventStatus[]).map((status) => (
              <span key={status} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${DOT_COLORS[status]}`} />
                {STATUS_META[status].label}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5">
              <span className="font-bold text-slate-300">$</span> Sin pago
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}

function DayEventCard({ event }: { event: CalendarEvent }) {
  const meta = STATUS_META[event.eventStatus];
  const medical = MEDICAL_META[event.medicalStatus];

  return (
    <article className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-lg font-black text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500" />
            {event.timeLabel ? `${event.timeLabel} hrs` : "Hora por confirmar"}
          </p>
          <h3 className="text-sm font-bold text-white mt-1 truncate">{event.packageName}</h3>
          <p className="text-xs text-slate-400 truncate">{event.clientName}</p>
        </div>
        <span className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.chip}`}>
          {meta.label}
        </span>
      </div>

      <div className="space-y-1.5 text-xs text-slate-300">
        <p className="flex items-start gap-2">
          <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
          {event.address || <span className="italic text-slate-500">Dirección pendiente</span>}
        </p>
        <p className="flex items-center gap-2">
          <Truck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          {event.crew || <span className="text-rose-300 font-semibold">Sin cuadrilla</span>}
        </p>
        <p className="flex items-center gap-2">
          <Coins className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          {event.isPaid ? (
            <>
              Total {formatMoney(event.totalAmount)}
              {event.balance > 0 && (
                <span className="text-amber-300 font-semibold">
                  · cobrar en sitio {formatMoney(event.balance)}
                </span>
              )}
            </>
          ) : (
            <span className="text-rose-300 font-semibold">Anticipo pendiente</span>
          )}
        </p>
        {event.isPaid && (
          <p className={`flex items-center gap-2 font-semibold ${medical.className}`}>
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> {medical.label}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {event.address ? (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(event.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
          >
            <Navigation className="w-3.5 h-3.5" /> Ruta
          </a>
        ) : (
          <span className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-900 text-slate-600 text-xs font-bold">
            <Navigation className="w-3.5 h-3.5" /> Ruta
          </span>
        )}
        <Link
          href={`/cuadrilla/${event.id}`}
          className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black"
        >
          Cuadrilla <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}