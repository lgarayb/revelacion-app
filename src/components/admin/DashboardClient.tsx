"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coins,
  Loader2,
  MapPin,
  MessageCircle,
  Navigation,
  Package as PackageIcon,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import type {
  DashboardAlert,
  DashboardData,
  DashboardEvent,
} from "@/lib/admin/dashboard";
import type { EventStatus } from "@/models/Booking";
import { assignCrew, updateEventStatus } from "@/app/(admin)/admin/actions";

const AUTO_REFRESH_MS = 60_000;

const STATUS_META: Record<
  EventStatus,
  { label: string; chip: string; bar: string }
> = {
  agendado: {
    label: "Agendado",
    chip: "bg-slate-500/15 text-slate-300 border-slate-500/30",
    bar: "bg-slate-500",
  },
  confirmado: {
    label: "Confirmado",
    chip: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    bar: "bg-cyan-400",
  },
  en_camino: {
    label: "En camino",
    chip: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    bar: "bg-amber-400",
  },
  montando: {
    label: "Montando",
    chip: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    bar: "bg-rose-400",
  },
  completado: {
    label: "Completado",
    chip: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    bar: "bg-emerald-400",
  },
  cancelado: {
    label: "Cancelado",
    chip: "bg-red-500/15 text-red-300 border-red-500/30",
    bar: "bg-red-500",
  },
};

const STATUS_OPTIONS = Object.keys(STATUS_META) as EventStatus[];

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
  if (digits.length === 10) return `52${digits}`; // celular MX sin lada país
  return digits.length >= 11 ? digits : null;
}

function whatsappMessage(event: DashboardEvent): string {
  const firstName = event.clientName.split(" ")[0];
  const when = `${event.dateLabel}${event.timeLabel ? ` a las ${event.timeLabel}` : ""}`;

  switch (event.eventStatus) {
    case "en_camino":
      return `Hola ${firstName}, te escribimos de Revelación: nuestra cuadrilla ya va en camino a tu evento 🚐✨`;
    case "montando":
      return `Hola ${firstName}, ya estamos montando todo para tu revelación ✨ En cuanto esté listo te avisamos.`;
    case "completado":
      return `Hola ${firstName}, ¡gracias por confiar en Revelación! 💙💗 Nos encantaría ver tus fotos y videos del momento.`;
    default:
      return `Hola ${firstName}, te escribimos de Revelación para confirmar tu montaje "${event.packageName}" el ${when}.`;
  }
}

function mapsDirectionsUrl(address: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

// ---------------------------------------------------------------------------

interface DashboardClientProps {
  data: DashboardData | null;
  errorMessage: string | null;
  adminName: string | null;
}

export default function DashboardClient({
  data,
  errorMessage,
  adminName,
}: DashboardClientProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();

  const refresh = () => {
    startRefresh(() => router.refresh());
  };

  // Refresco automático solo con la pestaña visible
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        startRefresh(() => router.refresh());
      }
    }, AUTO_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [router]);

  const firstName = adminName?.split(" ")[0];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#0a0f1e",
            color: "#fff",
            border: "1px solid #1e293b",
          },
        }}
      />

      {/* ENCABEZADO */}
      <header className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-400/90">
            {data ? data.todayLabel : "Panel de control"}
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
            {firstName ? `Hola, ${firstName}` : "Dashboard"}
          </h1>
          <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {data
              ? `Actualizado ${timeFormatter.format(new Date(data.generatedAt))} hrs · se refresca cada minuto`
              : "Sin datos"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={refresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0a0f1e]/80 border border-slate-800 hover:border-slate-600 text-slate-200 text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Actualizar
          </button>
          <Link
            href="/admin/calendario"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0a0f1e]/80 border border-slate-800 hover:border-cyan-500/50 text-slate-200 text-sm font-semibold transition-colors"
          >
            <CalendarDays className="w-4 h-4 text-cyan-400" />
            Calendario
          </Link>
          <Link
            href="/admin/paquetes/nuevo"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black text-sm font-black transition-colors shadow-[0_0_25px_rgba(217,119,6,0.25)]"
          >
            <Plus className="w-4 h-4" />
            Nuevo montaje
          </Link>
        </div>
      </header>

      {errorMessage && (
        <div className="flex items-start gap-3 p-5 rounded-2xl border border-red-500/40 bg-red-500/10 text-red-200">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold">Error al cargar el dashboard</p>
            <p className="text-sm text-red-200/80 mt-1">{errorMessage}</p>
          </div>
          <button
            type="button"
            onClick={refresh}
            className="text-sm font-bold underline underline-offset-4"
          >
            Reintentar
          </button>
        </div>
      )}

      {data && (
        <>
          <KpiGrid data={data} />

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
            <div className="xl:col-span-2 space-y-8">
              <TodaySection events={data.today} />
              <UpcomingSection events={data.upcoming} />
            </div>
            <div className="space-y-8">
              <AlertsSection alerts={data.alerts} />
              <CatalogSection catalog={data.catalog} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// KPIs

function KpiGrid({ data }: { data: DashboardData }) {
  const { kpis } = data;
  const delta =
    kpis.prevMonthRevenue > 0
      ? Math.round(
          ((kpis.monthRevenue - kpis.prevMonthRevenue) / kpis.prevMonthRevenue) *
            100
        )
      : null;

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      <KpiCard
        icon={<Wallet className="w-5 h-5" />}
        accent="emerald"
        label="Anticipos cobrados hoy"
        value={formatMoney(kpis.depositsToday)}
        hint={
          kpis.depositsTodayCount > 0
            ? `${kpis.depositsTodayCount} pago(s) recibido(s)`
            : "Aún sin pagos hoy"
        }
      />
      <KpiCard
        icon={<TrendingUp className="w-5 h-5" />}
        accent="cyan"
        label="Ingresos del mes"
        value={formatMoney(kpis.monthRevenue)}
        hint={
          delta === null ? (
            "Sin datos del mes anterior"
          ) : (
            <span
              className={`inline-flex items-center gap-1 font-bold ${
                delta >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {delta >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {delta >= 0 ? "+" : ""}
              {delta}% vs mes anterior
            </span>
          )
        }
      />
      <KpiCard
        icon={<CalendarDays className="w-5 h-5" />}
        accent="amber"
        label="Eventos hoy + 7 días"
        value={String(kpis.upcomingCount)}
        hint={
          kpis.avgTicket
            ? `Ticket promedio del mes: ${formatMoney(kpis.avgTicket)}`
            : "Sin ventas este mes"
        }
      />
      <KpiCard
        icon={<Coins className="w-5 h-5" />}
        accent="rose"
        label="Saldo por cobrar"
        value={formatMoney(kpis.pendingBalance)}
        hint="De eventos de hoy en adelante"
      />
    </section>
  );
}

const ACCENTS = {
  emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  cyan: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20",
  amber: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  rose: "bg-rose-500/10 text-rose-400 border-rose-500/20",
} as const;

function KpiCard({
  icon,
  accent,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  accent: keyof typeof ACCENTS;
  label: string;
  value: string;
  hint: React.ReactNode;
}) {
  return (
    <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <span
          className={`w-9 h-9 rounded-xl border flex items-center justify-center ${ACCENTS[accent]}`}
        >
          {icon}
        </span>
      </div>
      <p className="text-2xl sm:text-3xl font-black text-white tracking-tight">
        {value}
      </p>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Agenda de hoy

function SectionTitle({
  icon,
  title,
  count,
}: {
  icon: React.ReactNode;
  title: string;
  count?: number;
}) {
  return (
    <div className="flex items-center gap-3 mb-4">
      {icon}
      <h2 className="text-lg font-bold text-white">{title}</h2>
      {typeof count === "number" && (
        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-xs font-bold">
          {count}
        </span>
      )}
    </div>
  );
}

function TodaySection({ events }: { events: DashboardEvent[] }) {
  return (
    <section>
      <SectionTitle
        icon={<Clock className="w-5 h-5 text-amber-400" />}
        title="Agenda de hoy"
        count={events.length}
      />

      {events.length === 0 ? (
        <EmptyState
          title="No hay montajes programados para hoy"
          detail="Cuando un cliente reserve para hoy aparecerá aquí con su ruta y contacto."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </section>
  );
}

function EventCard({ event }: { event: DashboardEvent }) {
  const [isPending, startTransition] = useTransition();
  const [editingCrew, setEditingCrew] = useState(false);
  const [crewDraft, setCrewDraft] = useState(event.crew || "");
  const meta = STATUS_META[event.eventStatus] || STATUS_META.agendado;
  const phone = normalizePhone(event.clientPhone);

  const changeStatus = (status: EventStatus) => {
    startTransition(async () => {
      const result = await updateEventStatus(event.id, status);
      if (result.ok) toast.success(`Estado: ${STATUS_META[status].label}`);
      else toast.error(result.error || "No se pudo actualizar");
    });
  };

  const saveCrew = () => {
    startTransition(async () => {
      const result = await assignCrew(event.id, crewDraft);
      if (result.ok) {
        toast.success(crewDraft.trim() ? "Cuadrilla asignada" : "Cuadrilla removida");
        setEditingCrew(false);
      } else {
        toast.error(result.error || "No se pudo asignar");
      }
    });
  };

  return (
    <article className="relative bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl overflow-hidden">
      <div className={`absolute top-0 left-0 w-1 h-full ${meta.bar}`} />

      <div className="p-5 pl-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-xl font-black text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              {event.timeLabel ? `${event.timeLabel} hrs` : "Hora por confirmar"}
            </p>
            <h3 className="text-base font-bold text-white mt-1 truncate">
              {event.packageName}
            </h3>
            <p className="text-sm text-slate-400 truncate">{event.clientName}</p>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            {isPending && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
            <select
              aria-label="Estado del montaje"
              value={event.eventStatus}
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

        <div className="rounded-xl bg-black/30 border border-slate-800/80 p-4 space-y-2.5 text-sm">
          <p className="flex items-start gap-2 text-slate-300">
            <MapPin className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            {event.address || (
              <span className="text-slate-500 italic">Dirección pendiente</span>
            )}
          </p>

          <div className="flex items-center gap-2 text-slate-300">
            <Users className="w-4 h-4 text-amber-400 shrink-0" />
            {editingCrew ? (
              <div className="flex items-center gap-2 flex-1">
                <input
                  value={crewDraft}
                  onChange={(e) => setCrewDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveCrew();
                    if (e.key === "Escape") setEditingCrew(false);
                  }}
                  maxLength={120}
                  autoFocus
                  placeholder="Ej. Equipo Alfa · Camioneta 1"
                  className="flex-1 min-w-0 bg-black/40 border border-slate-700 rounded-lg px-2.5 py-1.5 text-sm text-white focus:border-amber-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={saveCrew}
                  disabled={isPending}
                  className="text-xs font-bold text-amber-400 hover:text-amber-300"
                >
                  Guardar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingCrew(true)}
                className="flex items-center gap-2 text-left hover:text-white"
              >
                {event.crew || (
                  <span className="text-rose-300 font-semibold">Asignar cuadrilla</span>
                )}
                <Pencil className="w-3 h-3 text-slate-500" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                event.isPaid
                  ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                  : "bg-rose-500/10 text-rose-300 border-rose-500/30"
              }`}
            >
              {event.isPaid ? "Anticipo pagado" : "Anticipo pendiente"}
            </span>
            {event.balance > 0 && (
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold border bg-amber-500/10 text-amber-300 border-amber-500/30">
                Cobrar en sitio: {formatMoney(event.balance)}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <ActionLink
            href={event.address ? mapsDirectionsUrl(event.address) : undefined}
            icon={<Navigation className="w-4 h-4" />}
            label="Cómo llegar"
            className="bg-slate-800 hover:bg-slate-700 text-white"
          />
          <ActionLink
            href={
              phone
                ? `https://wa.me/${phone}?text=${encodeURIComponent(whatsappMessage(event))}`
                : undefined
            }
            icon={<MessageCircle className="w-4 h-4" />}
            label="WhatsApp"
            className="bg-emerald-600 hover:bg-emerald-500 text-white"
          />
          <ActionLink
            href={phone ? `tel:+${phone}` : undefined}
            icon={<Phone className="w-4 h-4" />}
            label="Llamar"
            className="bg-slate-800 hover:bg-slate-700 text-white"
            sameTab
          />
        </div>
      </div>
    </article>
  );
}

function ActionLink({
  href,
  icon,
  label,
  className,
  sameTab = false,
}: {
  href?: string;
  icon: React.ReactNode;
  label: string;
  className: string;
  sameTab?: boolean;
}) {
  if (!href) {
    return (
      <span
        title="Dato faltante en la reserva"
        className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-600 cursor-not-allowed"
      >
        {icon}
        {label}
      </span>
    );
  }

  return (
    <a
      href={href}
      {...(sameTab ? {} : { target: "_blank", rel: "noopener noreferrer" })}
      className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-colors ${className}`}
    >
      {icon}
      {label}
    </a>
  );
}

// ---------------------------------------------------------------------------
// Próximos 7 días

function UpcomingSection({ events }: { events: DashboardEvent[] }) {
  return (
    <section>
      <SectionTitle
        icon={<CalendarDays className="w-5 h-5 text-cyan-400" />}
        title="Próximos 7 días"
        count={events.length}
      />

      {events.length === 0 ? (
        <EmptyState
          title="Sin eventos en la próxima semana"
          detail="Buen momento para empujar campañas en redes o WhatsApp."
        />
      ) : (
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl divide-y divide-slate-800/80 overflow-hidden">
          {events.map((event) => {
            const meta = STATUS_META[event.eventStatus] || STATUS_META.agendado;
            return (
              <div
                key={event.id}
                className="grid grid-cols-1 sm:grid-cols-[120px_1fr_auto] gap-2 sm:gap-4 items-center px-5 py-4"
              >
                <div>
                  <p className="text-sm font-bold text-white capitalize">
                    {event.dateLabel}
                  </p>
                  <p className="text-xs font-mono text-slate-500">
                    {event.timeLabel ? `${event.timeLabel} hrs` : "Hora por confirmar"}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-200 truncate">
                    {event.packageName} · {event.clientName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {event.crew ? event.crew : "Sin cuadrilla"} ·{" "}
                    {event.address || "Dirección pendiente"}
                  </p>
                </div>
                <div className="flex items-center gap-2 sm:justify-end">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.chip}`}
                  >
                    {meta.label}
                  </span>
                  {!event.isPaid && (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold border bg-rose-500/10 text-rose-300 border-rose-500/30">
                      Sin pago
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Alertas

function AlertsSection({ alerts }: { alerts: DashboardAlert[] }) {
  return (
    <section>
      <SectionTitle
        icon={<AlertTriangle className="w-5 h-5 text-rose-400" />}
        title="Requiere atención"
        count={alerts.length}
      />

      {alerts.length === 0 ? (
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-emerald-500/20 rounded-2xl p-5 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <p className="text-sm text-slate-300">Todo en orden. No hay pendientes.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className={`bg-[#0a0f1e]/80 backdrop-blur-xl border rounded-2xl p-4 ${
                alert.type === "pago_pendiente"
                  ? "border-rose-500/30"
                  : "border-amber-500/30"
              }`}
            >
              <p
                className={`text-sm font-bold ${
                  alert.type === "pago_pendiente" ? "text-rose-300" : "text-amber-300"
                }`}
              >
                {alert.title}
              </p>
              <p className="text-xs text-slate-400 mt-1 capitalize">{alert.detail}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Catálogo

function CatalogSection({ catalog }: { catalog: DashboardData["catalog"] }) {
  return (
    <section>
      <SectionTitle
        icon={<PackageIcon className="w-5 h-5 text-purple-400" />}
        title="Catálogo"
      />
      <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-2xl p-5 space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-black/30 border border-slate-800 p-4">
            <p className="text-2xl font-black text-emerald-400">{catalog.active}</p>
            <p className="text-xs text-slate-400 mt-1">Paquetes activos</p>
          </div>
          <div className="rounded-xl bg-black/30 border border-slate-800 p-4">
            <p className="text-2xl font-black text-slate-400">{catalog.inactive}</p>
            <p className="text-xs text-slate-400 mt-1">Inactivos</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Más vendido del mes
          </p>
          <p className="text-sm font-bold text-white mt-1">
            {catalog.topPackageName
              ? `${catalog.topPackageName} · ${catalog.topPackageCount} venta(s)`
              : "Aún sin ventas este mes"}
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            href="/admin/paquetes"
            className="flex-1 text-center py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors"
          >
            Ver catálogo
          </Link>
          <Link
            href="/admin/paquetes/nuevo"
            className="flex-1 text-center py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition-colors"
          >
            Nuevo paquete
          </Link>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="bg-[#0a0f1e]/60 border border-dashed border-slate-800 rounded-2xl p-8 text-center">
      <p className="text-sm font-bold text-slate-300">{title}</p>
      <p className="text-xs text-slate-500 mt-1">{detail}</p>
    </div>
  );
}