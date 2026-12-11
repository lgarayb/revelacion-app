"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { 
  Calendar as CalendarIcon, MapPin, User, Phone, Mail, 
  ArrowRight, ShieldCheck, Sparkles, Clock 
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

interface BookingFormData {
  name: string;
  phone: string;
  email: string;
  eventAddress: string;
  eventDate: string;
}

export default function AgendarPage({ params }: { params: { packageId: string } }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<BookingFormData>();

  const onSubmit = async (data: BookingFormData) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageId: params.packageId,
          clientInfo: {
            name: data.name,
            phone: data.phone,
            email: data.email,
            eventAddress: data.eventAddress,
          },
          eventDate: data.eventDate
        }),
      });

      const result = await response.json();

      if (response.ok) {
        // Redirigimos a la página de pago
        router.push(`/reservar/${params.packageId}/pago?bookingId=${result.bookingId}`);
      } else {
        toast.error(`Error: ${result.error}`);
        setIsLoading(false);
      }
    } catch (error) {
      toast.error("Error de conexión. Intenta de nuevo.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] pt-32 pb-24 px-4 sm:px-6 relative flex flex-col items-center justify-center font-sans text-slate-50 selection:bg-amber-500/30">
      
      {/* 🔮 RUIDO Y LUCES DE FONDO */}
      <div className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-20 mix-blend-overlay bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-600/10 blur-[120px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-rose-600/10 blur-[120px] rounded-full pointer-events-none"></div>

      <Toaster 
        position="top-center" 
        toastOptions={{
          style: { background: '#0a0f1e', color: '#fff', border: '1px solid #1e293b' },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }} 
      />

      {/* HEADER DEL FORMULARIO */}
      <div className="relative z-10 text-center mb-10 space-y-4 max-w-xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-400 border border-amber-500/30 shadow-[0_0_20px_rgba(217,119,6,0.2)]">
          <Sparkles size={14} /> Reserva VIP
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tighter uppercase">
          Coordenadas del <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-rose-400 italic font-serif font-light">Evento</span>
        </h1>
        <p className="text-slate-400 text-sm font-light">
          Paso 1 de 2: Compártenos los detalles de logística para asegurar la fecha de tu montaje.
        </p>
      </div>

      {/* TARJETA DEL FORMULARIO (Glassmorphism) */}
      <div className="relative z-10 w-full max-w-2xl bg-[#0a0f1e]/80 backdrop-blur-2xl border border-slate-800 rounded-[2.5rem] shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden">
        
        {/* Banner Superior de Seguridad */}
        <div className="bg-slate-900/50 border-b border-slate-800 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-emerald-400" size={24} />
            <div>
              <p className="text-xs font-bold text-white uppercase tracking-widest">Información Encriptada</p>
              <p className="text-[10px] text-slate-400">Tus datos están protegidos.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-black/40 px-4 py-2 rounded-xl border border-white/5">
            <Clock size={14} className="text-amber-500" />
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Demanda Alta</span>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 md:p-10 space-y-8">
          
          {/* SECCIÓN 1: DATOS PERSONALES */}
          <div className="space-y-5">
            <h3 className="text-xs font-black text-cyan-500 uppercase tracking-[0.2em] flex items-center gap-3">
              1. Datos del Contacto <div className="h-px flex-1 bg-gradient-to-r from-cyan-500/30 to-transparent"></div>
            </h3>
            
            <div className="relative group">
              <User className="absolute top-4 left-4 text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={20} />
              <input 
                {...register("name", { required: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-2xl pl-12 p-4 text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 focus:outline-none transition-all"
                placeholder="Nombre Completo"
              />
              {errors.name && <span className="absolute -bottom-5 left-4 text-[10px] text-rose-500">Este campo es obligatorio</span>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="relative group">
                <Phone className="absolute top-4 left-4 text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={20} />
                <input 
                  type="tel"
                  {...register("phone", { required: true })}
                  className="w-full bg-black/40 border border-slate-700 rounded-2xl pl-12 p-4 text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 focus:outline-none transition-all"
                  placeholder="WhatsApp"
                />
              </div>
              <div className="relative group">
                <Mail className="absolute top-4 left-4 text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={20} />
                <input 
                  type="email"
                  {...register("email", { required: true })}
                  className="w-full bg-black/40 border border-slate-700 rounded-2xl pl-12 p-4 text-white placeholder:text-slate-600 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 focus:outline-none transition-all"
                  placeholder="Correo Electrónico"
                />
              </div>
            </div>
          </div>

          {/* SECCIÓN 2: LOGÍSTICA DEL EVENTO */}
          <div className="space-y-5 pt-4">
            <h3 className="text-xs font-black text-rose-400 uppercase tracking-[0.2em] flex items-center gap-3">
              2. Lugar y Fecha <div className="h-px flex-1 bg-gradient-to-r from-rose-400/30 to-transparent"></div>
            </h3>
            
            <div className="relative group">
              <MapPin className="absolute top-4 left-4 text-slate-500 group-focus-within:text-rose-400 transition-colors" size={20} />
              <input 
                {...register("eventAddress", { required: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-2xl pl-12 p-4 text-white placeholder:text-slate-600 focus:border-rose-400 focus:ring-1 focus:ring-rose-400 focus:outline-none transition-all"
                placeholder="Dirección del Evento (Salón, Jardín o Casa)"
              />
            </div>

            <div className="relative group">
              <CalendarIcon className="absolute top-4 left-4 text-slate-500 group-focus-within:text-rose-400 transition-colors z-10" size={20} />
              <input 
                type="datetime-local"
                {...register("eventDate", { required: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-2xl pl-12 p-4 text-white placeholder:text-slate-600 focus:border-rose-400 focus:ring-1 focus:ring-rose-400 focus:outline-none transition-all [color-scheme:dark]" // Truco CSS para que el calendario nativo salga oscuro
              />
            </div>
          </div>

          {/* BOTÓN DE ACCIÓN */}
          <button 
            type="submit" 
            disabled={isLoading}
            className="group relative w-full flex items-center justify-center gap-3 py-5 mt-6 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-black text-sm uppercase tracking-widest overflow-hidden hover:scale-[1.02] transition-transform shadow-[0_10px_30px_rgba(217,119,6,0.3)] disabled:opacity-50 disabled:hover:scale-100"
          >
            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
            <span className="relative z-10">
              {isLoading ? 'Asegurando Fecha...' : 'Continuar al Pago'}
            </span>
            {!isLoading && <ArrowRight size={18} className="relative z-10 group-hover:translate-x-1 transition-transform" />}
          </button>
        </form>

      </div>
    </div>
  );
}