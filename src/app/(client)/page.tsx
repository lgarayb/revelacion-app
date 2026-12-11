"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";
import { 
  Sparkles, CalendarCheck, ShieldCheck, ArrowRight, PlayCircle, MapPin, 
  CheckCircle2, Star, Camera, PhoneForwarded
} from "lucide-react";

export default function LandingPage() {
  // 🖱️ LÓGICA DE TABLAS: Posición del mouse y Scroll
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const videoRef = useRef<HTMLVideoElement>(null);
  
  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, { stiffness: 100, damping: 30, restDelta: 0.001 });
  const yBackground = useTransform(smoothScrollY, [0, 1000], [0, 250]);
  const opacityHeroText = useTransform(scrollY, [0, 500], [1, 0]);
  const yText = useTransform(smoothScrollY, [0, 600], [0, 100]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => console.log("Autoplay bloqueado"));
    }
    const updateMousePosition = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", updateMousePosition);
    return () => window.removeEventListener("mousemove", updateMousePosition);
  }, []);

  // 👇 SCHEMA SEO (Heredado de Tablas, adaptado a Revelación)
  const businessSchema = {
    "@context": "https://schema.org",
    "@type": "EntertainmentBusiness",
    "name": "Revelación de Género CDMX",
    "description": "Especialistas en montajes de pirotecnia fría, polvo holi y humo de colores para fiestas de revelación de sexo a domicilio en CDMX.",
    "url": "https://revelacion-app.vercel.app",
    "telephone": "+525500000000",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Ciudad de México",
      "addressRegion": "CDMX",
      "addressCountry": "MX"
    }
  };

  const whatsappNumber = "525500000000"; // Pon tu número aquí

  return (
    <div className="bg-[#020617] text-slate-50 selection:bg-amber-500/30 selection:text-amber-200 font-sans min-h-screen relative overflow-hidden">
      {/* Script SEO */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessSchema) }} />

      {/* 🔮 EFECTO SPOTLIGHT (De Tablas Divinas) */}
      <div className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-30 mix-blend-overlay bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
      <div 
        className="pointer-events-none fixed inset-0 z-50 transition-opacity duration-300 hidden lg:block" 
        style={{ background: `radial-gradient(800px circle at ${mousePosition.x}px ${mousePosition.y}px, rgba(217, 119, 6, 0.05), transparent 40%)` }} 
      />

      {/* 🚀 1. HERO SECTION CON PARALLAX */}
      <section className="relative w-full h-[100svh] flex flex-col justify-center items-center overflow-hidden">
        <motion.div className="absolute inset-0 z-0 will-change-transform scale-105" style={{ y: yBackground }}>
          {/* Video de Fondo */}
          <video 
            ref={videoRef} autoPlay loop muted playsInline 
            className="absolute inset-0 w-full h-full object-cover object-center opacity-60"
          >
            <source src="https://res.cloudinary.com/dc4wcpvlw/video/upload/q_auto,f_auto/v1/hero-revelacion" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-b from-[#020617]/40 via-[#020617]/70 to-[#020617]"></div>
        </motion.div>

        <motion.div 
          className="relative z-10 w-full max-w-5xl mx-auto px-4 text-center mt-16 will-change-transform"
          style={{ opacity: opacityHeroText, y: yText }}
        >
          {/* Badge heredado de Tablas */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8 }} className="mb-6">
            <div className="inline-flex items-center gap-3 bg-white/5 backdrop-blur-2xl border border-amber-500/30 px-6 py-2.5 rounded-full shadow-[0_0_30px_rgba(217,119,6,0.15)] relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
                <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span></span>
                <span className="text-amber-400 text-[10px] sm:text-xs font-black uppercase tracking-[0.25em]">Agenda Abierta | CDMX & EdoMéx</span>
            </div>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-400 mb-6 tracking-tighter drop-shadow-2xl leading-tight">
            Paquetes de Revelación de Género: <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-400">
              La Sorpresa Perfecta, Sin Estrés.
            </span>
          </motion.h1>
          
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 1.5 }} className="text-lg md:text-xl text-slate-300/90 mb-10 font-light max-w-3xl mx-auto leading-relaxed">
            Efectos especiales, humo de colores y pirotecnia fría a domicilio. Nos coordinamos en secreto con tu médico; <strong className="text-white font-medium">nosotros armamos toda la magia.</strong>
          </motion.p>
          
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.8 }} className="flex flex-col sm:flex-row gap-5 justify-center items-center">
            <Link href="#paquetes" className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 bg-white text-[#020617] font-bold text-lg rounded-full transition-all duration-300 hover:scale-105 hover:shadow-[0_0_40px_-10px_rgba(255,255,255,0.5)] overflow-hidden w-full sm:w-auto">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-100 to-rose-100 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <span className="relative z-10">Ver Colección Insignia</span>
              <ArrowRight size={20} className="relative z-10 group-hover:translate-x-1 transition-transform" />
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* 🌟 2. BANDA MAGNÉTICA (Heredada y adaptada) */}
      <div className="w-full bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-slate-400 py-4 overflow-hidden flex items-center relative z-20 font-black uppercase tracking-[0.2em] text-[10px] md:text-[11px] border-y border-white/5">
        <motion.div animate={{ x: ["0%", "-50%"] }} transition={{ repeat: Infinity, ease: "linear", duration: 30 }} className="flex whitespace-nowrap items-center will-change-transform">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center gap-16 px-8">
              <span>Pirotecnia Fría (No Quema)</span><span className="text-slate-600">✦</span>
              <span className="text-rose-400">Polvo Holi Biodegradable</span><span className="text-slate-600">✦</span>
              <span>100% Sorpresa Garantizada</span><span className="text-slate-600">✦</span>
              <span className="text-cyan-400">Montaje en CDMX</span><span className="text-slate-600">✦</span>
            </div>
          ))}
        </motion.div>
      </div>

      {/* 📖 3. CÓMO FUNCIONA (Con Glassmorphism) */}
      <section className="py-24 relative z-20 bg-[#020617]">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-20 space-y-4">
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
              ¿Cómo organizamos tu <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-rose-400">revelación secreta</span>?
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              A diferencia de comprar un globo genérico, nuestro sistema a domicilio garantiza que el secreto esté 100% blindado.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-12 left-[20%] right-[20%] h-[1px] bg-gradient-to-r from-transparent via-slate-700 to-transparent z-0"></div>

            {[
              { icon: CalendarCheck, color: "text-blue-400", bg: "bg-blue-500/10", border: "hover:border-blue-500/30", title: "1. Reserva tu Paquete", desc: "Selecciona la fecha y aparta tu montaje. Manejamos pagos a Meses Sin Intereses con tarjetas de crédito." },
              { icon: ShieldCheck, color: "text-purple-400", bg: "bg-purple-500/10", border: "hover:border-purple-500/30", title: "2. Link Confidencial", desc: "Tu doctor sube el ultrasonido a nuestro sistema encriptado. Nadie de tu familia verá el resultado." },
              { icon: Sparkles, color: "text-amber-400", bg: "bg-amber-500/10", border: "hover:border-amber-500/30", title: "3. El Gran Montaje", desc: "Llegamos a tu evento en CDMX, montamos los efectos y tú solo te dedicas a disfrutar la explosión de color." }
            ].map((step, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.2 }} className="relative z-10 group">
                <div className={`bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-10 rounded-[2rem] text-center hover:-translate-y-2 transition-all duration-300 ${step.border} h-full`}>
                  <div className={`w-20 h-20 mx-auto ${step.bg} rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 transition-all duration-300 transform rotate-3 group-hover:rotate-6`}>
                    <step.icon size={36} className={step.color} />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-4">{step.title}</h3>
                  <p className="text-slate-400 leading-relaxed text-sm">{step.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 👑 4. LA TRILOGÍA ESTRELLA (Lógica de Ventas de Tablas) */}
      <section id="paquetes" className="bg-[#050b24] py-24 md:py-32 relative border-t border-slate-800 scroll-mt-20">
        <div className="absolute right-0 top-0 w-[600px] h-[600px] bg-rose-600/5 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="absolute left-0 bottom-0 w-[600px] h-[600px] bg-cyan-600/5 blur-[120px] rounded-full pointer-events-none"></div>
        
        <div className="container mx-auto px-6 max-w-7xl relative z-10">
          <div className="flex flex-col items-center text-center mb-16 md:mb-24">
            <span className="text-amber-500 font-black tracking-[0.4em] uppercase text-[10px] mb-4 flex items-center gap-2">
              <Star className="text-amber-500 w-4 h-4" /> Colección Insignia
            </span>
            <div className="text-4xl md:text-6xl font-black text-white leading-[1.1] tracking-tighter uppercase drop-shadow-lg">
              Los Montajes Más <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-amber-600 italic font-serif font-light">Deseados</span>
            </div>
            <p className="text-slate-400 font-light mt-6 max-w-xl mx-auto">
              Nuestros 3 paquetes estrella en CDMX. Efectos visuales de impacto diseñados para fotos perfectas, desde reuniones íntimas hasta jardines gigantes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 md:gap-14">
            {/* Aquí iría el renderizado de tus tarjetas de paquetes (ej: <PaqueteCard paquete={paquete} />) */}
            <div className="h-[400px] rounded-3xl border border-slate-700 border-dashed flex items-center justify-center text-slate-500 bg-slate-900/30">
              [Componente de Paquete Ancla]
            </div>
            <div className="h-[400px] rounded-3xl border-2 border-amber-500/50 flex items-center justify-center text-amber-500 bg-amber-500/5 shadow-[0_0_30px_rgba(217,119,6,0.1)] relative">
              <span className="absolute -top-3 bg-amber-500 text-black px-4 py-1 text-xs font-bold uppercase rounded-full tracking-wider">Best Seller</span>
              [Componente de Paquete Gancho]
            </div>
            <div className="h-[400px] rounded-3xl border border-slate-700 border-dashed flex items-center justify-center text-slate-500 bg-slate-900/30">
              [Componente de Paquete Premium]
            </div>
          </div>
        </div>
      </section>

      {/* 📱 BOTÓN WHATSAPP FLOTANTE (Con Tooltip Oculto de Tablas) */}
      <motion.a 
        href={`https://wa.me/${whatsappNumber}?text=Hola,%20quiero%20cotizar%20un%20montaje%20de%20revelación%20de%20género%20✨`}
        target="_blank" rel="noreferrer" aria-label="Contactar por WhatsApp"
        whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
        className="fixed bottom-6 right-6 md:bottom-10 md:right-10 bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white p-4 md:p-5 rounded-full shadow-[0_10px_40px_rgba(37,211,102,0.5)] z-50 flex items-center justify-center group overflow-hidden border border-white/20"
      >
        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
        <PhoneForwarded className="w-6 h-6 md:w-8 md:h-8 relative z-10" />
        <span className="absolute right-full mr-6 bg-[#020617] border border-slate-700 text-white text-[10px] font-black uppercase tracking-[0.2em] px-5 py-3 rounded-xl opacity-0 group-hover:opacity-100 translate-x-8 group-hover:translate-x-0 transition-all duration-500 pointer-events-none whitespace-nowrap shadow-2xl backdrop-blur-md">
          Chat Directo
        </span>
      </motion.a>

      <style jsx global>{`
        @keyframes shimmer { 100% { transform: translateX(100%); } }
      `}</style>
    </div>
  );
}