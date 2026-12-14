import type { Metadata } from "next";
import { CalendarDays, Clock, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import dbConnect from "@/lib/mongodb";
import Secret from "@/models/Secret";
import Booking from "@/models/Booking";
import { hashToken } from "@/lib/medical/crypto";
import { TOKEN_REGEX } from "@/lib/medical/results";
import { formatBookingDate } from "@/lib/booking-dates";
import ResultForm from "@/components/medical/ResultForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Registro confidencial | Revelación",
  robots: { index: false, follow: false, nocache: true },
  // Evita que el token viaje en el encabezado Referer a otros sitios
  referrer: "no-referrer",
};

interface SecretoPageProps {
  params: Promise<{ token: string }>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#020617] text-white pt-24 pb-20 px-4 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[36rem] h-[36rem] rounded-full bg-cyan-500/10 blur-[140px]" />
      <div className="relative max-w-xl mx-auto">{children}</div>
    </main>
  );
}

function StateCard({
  icon,
  title,
  detail,
}: {
  icon: React.ReactNode;
  title: string;
  detail: string;
}) {
  return (
    <Shell>
      <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-[2rem] p-10 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-full border border-slate-700 bg-black/30 flex items-center justify-center">
          {icon}
        </div>
        <h1 className="text-2xl font-black">{title}</h1>
        <p className="text-slate-400">{detail}</p>
      </div>
    </Shell>
  );
}

export default async function SecretoPage({ params }: SecretoPageProps) {
  const { token } = await params;

  const invalid = (
    <StateCard
      icon={<ShieldAlert className="w-8 h-8 text-rose-400" />}
      title="Enlace no válido"
      detail="Revisa que el enlace esté completo o pide uno nuevo a la familia o a Revelación."
    />
  );

  if (!TOKEN_REGEX.test(token)) return invalid;

  await dbConnect();
  const secret = await Secret.findOne(
    { tokenHash: hashToken(token) },
    { status: 1, expiresAt: 1, bookingId: 1 }
  ).lean();

  if (!secret || secret.status === "reemplazado") return invalid;

  // Ya registrado: no se muestra nada más (ni a la familia ni a nadie)
  if (secret.status !== "pendiente") {
    return (
      <StateCard
        icon={<ShieldCheck className="w-8 h-8 text-emerald-400" />}
        title="Resultado ya registrado"
        detail="Este enlace ya se utilizó y el resultado está resguardado. Por seguridad no se puede ver ni modificar desde aquí."
      />
    );
  }

  if (new Date(secret.expiresAt).getTime() < Date.now()) {
    return (
      <StateCard
        icon={<Clock className="w-8 h-8 text-amber-400" />}
        title="Este enlace venció"
        detail="El plazo para registrar el resultado terminó. Contacta a Revelación para generar uno nuevo."
      />
    );
  }

  const booking = await Booking.findById(secret.bookingId, {
    clientInfo: 1,
    eventDate: 1,
    eventTime: 1,
  }).lean();

  if (!booking) return invalid;

  const familyName =
    typeof booking.clientInfo?.name === "string" ? booking.clientInfo.name : "—";
  const { dateLabel, timeLabel } = formatBookingDate(
    booking.eventDate,
    booking.eventTime
  );

  return (
    <Shell>
      <div className="text-center mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
          <Lock size={12} /> Registro confidencial
        </div>
        <h1 className="text-3xl font-black tracking-tight">
          Resultado para la revelación
        </h1>
        <p className="text-slate-400 text-sm">
          Esta página es para el médico o laboratorio. La familia no debe estar presente al llenarla.
        </p>
      </div>

      <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-[2rem] p-6 sm:p-8 space-y-8">
        <div className="rounded-2xl bg-black/30 border border-slate-800 p-5 space-y-2 text-sm">
          <p className="text-slate-400">
            Familia: <span className="text-white font-semibold">{familyName}</span>
          </p>
          <p className="flex items-center gap-2 text-slate-400 capitalize">
            <CalendarDays className="w-4 h-4 text-cyan-400" />
            Evento: {dateLabel}
            {timeLabel ? ` · ${timeLabel} hrs` : ""}
          </p>
        </div>

        <ResultForm token={token} />
      </div>
    </Shell>
  );
}