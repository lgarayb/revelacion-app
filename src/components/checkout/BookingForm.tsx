"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import toast, { Toaster } from "react-hot-toast";
import {
  ArrowRight,
  Calendar as CalendarIcon,
  Clock,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";

interface BookingFormData {
  name: string;
  phone: string;
  email: string;
  address: string;
  eventDate: string; // YYYY-MM-DD
  eventTime: string; // HH:mm
  notes: string;
  privacyAccepted: boolean;
}

// Fecha de hoy en CDMX (YYYY-MM-DD)
function todayInCdmx(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

const inputBase =
  "w-full bg-black/40 border rounded-2xl pl-12 p-4 text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 transition-all";

function fieldClass(hasError: boolean, accent: "cyan" | "rose") {
  if (hasError) return `${inputBase} border-rose-500 focus:ring-rose-500`;
  return accent === "cyan"
    ? `${inputBase} border-slate-700 focus:border-cyan-500 focus:ring-cyan-500`
    : `${inputBase} border-slate-700 focus:border-rose-400 focus:ring-rose-400`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-rose-400 mt-1.5 ml-4">{message}</p>;
}

export default function BookingForm({ packageId }: { packageId: string }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const minDate = todayInCdmx();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingFormData>({
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      address: "",
      eventDate: "",
      eventTime: "",
      notes: "",
      privacyAccepted: false,
    },
  });

  const onSubmit = async (data: BookingFormData) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          // Fecha y hora por separado: evita desfases de zona horaria
          eventDate: data.eventDate,
          eventTime: data.eventTime,
          address: data.address.trim(),
          clientInfo: {
            name: data.name.trim(),
            phone: data.phone.trim(),
            email: data.email.trim().toLowerCase(),
            notes: data.notes.trim() || undefined,
            privacyAcceptedAt: new Date().toISOString(),
          },
        }),
      });

      const result = (await response.json().catch(() => ({}))) as {
        bookingId?: string;
        error?: string;
      };

      if (!response.ok || !result.bookingId) {
        toast.error(result.error || "No se pudo crear la reserva. Intenta de nuevo.");
        setIsSubmitting(false);
        return;
      }

      // Se mantiene el estado de carga mientras navega al pago
      router.push(`/reservar/${packageId}/pago?booking=${result.bookingId}`);
    } catch {
      toast.error("Error de conexión. Intenta de nuevo.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#0a0f1e]/80 backdrop-blur-2xl border border-slate-800 rounded-[2.5rem] overflow-hidden">
      <Toaster
        position="top-center"
        toastOptions={{
          style: { background: "#0a0f1e", color: "#fff", border: "1px solid #1e293b" },
        }}
      />

      <div className="bg-slate-900/50 border-b border-slate-800 px-6 py-4 flex items-center gap-3">
        <ShieldCheck className="text-emerald-400 shrink-0" size={22} />
        <p className="text-xs text-slate-300">
          Tus datos solo se usan para coordinar tu evento. Nunca los compartimos.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="p-6 md:p-10 space-y-8" noValidate>
        {/* 1. CONTACTO */}
        <div className="space-y-5">
          <h3 className="text-xs font-black text-cyan-500 uppercase tracking-[0.2em] flex items-center gap-3">
            1. Datos de contacto
            <span className="h-px flex-1 bg-gradient-to-r from-cyan-500/30 to-transparent" />
          </h3>

          <div>
            <div className="relative group">
              <User className="absolute top-4 left-4 text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={20} />
              <input
                {...register("name", {
                  required: "Escribe tu nombre completo",
                  minLength: { value: 3, message: "Escribe tu nombre completo" },
                  maxLength: { value: 120, message: "Máximo 120 caracteres" },
                })}
                autoComplete="name"
                className={fieldClass(!!errors.name, "cyan")}
                placeholder="Nombre completo"
              />
            </div>
            <FieldError message={errors.name?.message} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="relative group">
                <Phone className="absolute top-4 left-4 text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={20} />
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  {...register("phone", {
                    required: "Necesitamos tu WhatsApp",
                    validate: (value) => {
                      const digits = value.replace(/\D/g, "");
                      return (
                        (digits.length >= 10 && digits.length <= 13) ||
                        "Escribe un número de 10 dígitos"
                      );
                    },
                  })}
                  className={fieldClass(!!errors.phone, "cyan")}
                  placeholder="WhatsApp (10 dígitos)"
                />
              </div>
              <FieldError message={errors.phone?.message} />
            </div>

            <div>
              <div className="relative group">
                <Mail className="absolute top-4 left-4 text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={20} />
                <input
                  type="email"
                  autoComplete="email"
                  {...register("email", {
                    required: "Necesitamos tu correo para enviarte la confirmación",
                    pattern: {
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                      message: "Correo no válido",
                    },
                  })}
                  className={fieldClass(!!errors.email, "cyan")}
                  placeholder="Correo electrónico"
                />
              </div>
              <FieldError message={errors.email?.message} />
            </div>
          </div>
        </div>

        {/* 2. LOGÍSTICA */}
        <div className="space-y-5">
          <h3 className="text-xs font-black text-rose-400 uppercase tracking-[0.2em] flex items-center gap-3">
            2. Lugar, fecha y hora
            <span className="h-px flex-1 bg-gradient-to-r from-rose-400/30 to-transparent" />
          </h3>

          <div>
            <div className="relative group">
              <MapPin className="absolute top-4 left-4 text-slate-500 group-focus-within:text-rose-400 transition-colors" size={20} />
              <input
                {...register("address", {
                  required: "Escribe la dirección del evento",
                  minLength: { value: 10, message: "Incluye calle, número y colonia o municipio" },
                  maxLength: { value: 400, message: "Máximo 400 caracteres" },
                })}
                autoComplete="street-address"
                className={fieldClass(!!errors.address, "rose")}
                placeholder="Dirección del evento (calle, número, colonia, alcaldía o municipio)"
              />
            </div>
            <FieldError message={errors.address?.message} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="relative group">
                <CalendarIcon className="absolute top-4 left-4 text-slate-500 group-focus-within:text-rose-400 transition-colors z-10" size={20} />
                <input
                  type="date"
                  min={minDate}
                  {...register("eventDate", {
                    required: "Elige la fecha del evento",
                    validate: (value) =>
                      value >= minDate || "La fecha no puede ser anterior a hoy",
                  })}
                  className={`${fieldClass(!!errors.eventDate, "rose")} [color-scheme:dark]`}
                />
              </div>
              <FieldError message={errors.eventDate?.message} />
            </div>

            <div>
              <div className="relative group">
                <Clock className="absolute top-4 left-4 text-slate-500 group-focus-within:text-rose-400 transition-colors z-10" size={20} />
                <input
                  type="time"
                  step={900}
                  {...register("eventTime", {
                    required: "Elige la hora de la revelación",
                    pattern: {
                      value: /^([01]\d|2[0-3]):[0-5]\d$/,
                      message: "Hora no válida",
                    },
                  })}
                  className={`${fieldClass(!!errors.eventTime, "rose")} [color-scheme:dark]`}
                />
              </div>
              <FieldError message={errors.eventTime?.message} />
            </div>
          </div>

          <div className="relative group">
            <MessageSquare className="absolute top-4 left-4 text-slate-500 group-focus-within:text-rose-400 transition-colors" size={20} />
            <textarea
              {...register("notes", {
                maxLength: { value: 500, message: "Máximo 500 caracteres" },
              })}
              rows={3}
              className={`${fieldClass(!!errors.notes, "rose")} resize-none`}
              placeholder="Referencias del lugar, acceso, estacionamiento… (opcional)"
            />
            <FieldError message={errors.notes?.message} />
          </div>
        </div>

        {/* AVISO DE PRIVACIDAD */}
        <div>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              {...register("privacyAccepted", {
                required: "Debes aceptar el aviso de privacidad para continuar",
              })}
              className="mt-1 w-5 h-5 rounded border-slate-700 bg-black/40 text-cyan-500 focus:ring-cyan-500/50"
            />
            <span className="text-sm text-slate-400">
              Acepto el{" "}
              <Link href="/legal" target="_blank" className="text-cyan-400 underline underline-offset-2">
                aviso de privacidad
              </Link>{" "}
              y el uso de mis datos para coordinar mi evento.
            </span>
          </label>
          <FieldError message={errors.privacyAccepted?.message} />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="group relative w-full flex items-center justify-center gap-3 py-5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-black text-sm uppercase tracking-widest overflow-hidden hover:scale-[1.01] transition-transform shadow-[0_10px_30px_rgba(217,119,6,0.3)] disabled:opacity-60 disabled:hover:scale-100"
        >
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Guardando tu reserva…
            </>
          ) : (
            <>
              Continuar al pago
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}