import Link from 'next/link';
import { 
  Sparkles, 
  CalendarCheck, 
  ShieldCheck, 
  ArrowRight,
  PlayCircle
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#020617] font-sans selection:bg-amber-500/30 text-slate-50">
      
      {/* 1. HERO SECTION (Cinematográfico con Video) */}
      <section className="relative min-h-[95vh] flex items-center justify-center overflow-hidden">
        {/* Capas de overlay para asegurar que el texto sea legible y se funda con la siguiente sección */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#020617]/40 via-[#020617]/60 to-[#020617] z-10"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 z-10 mix-blend-overlay"></div>
        
        {/* Video de Fondo */}
        <video 
          autoPlay 
          loop 
          muted 
          playsInline
          className="absolute inset-0 w-full h-full object-cover z-0 scale-105"
        >
          <source src="https://res.cloudinary.com/tu-nube/video/upload/q_auto,f_auto/v1/hero-revelacion" type="video/mp4" />
        </video>

        <div className="relative z-20 text-center px-4 max-w-5xl mx-auto mt-16">
          <div className="inline-flex items-center gap-2 py-1.5 px-4 rounded-full bg-white/5 border border-white/10 backdrop-blur-md mb-8 animate-fade-in-up">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            <span className="text-amber-400/90 font-semibold tracking-[0.2em] text-xs">EL EVENTO MÁS IMPORTANTE</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-400 mb-8 tracking-tighter drop-shadow-2xl">
            La Sorpresa Perfecta, <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-rose-400">Sin Estrés.</span>
          </h1>
          
          <p className="text-lg md:text-2xl text-slate-300/90 mb-12 font-light max-w-3xl mx-auto leading-relaxed backdrop-blur-sm">
            Montajes de pirotecnia fría, humo denso y explosiones de color a domicilio en CDMX. <strong className="text-white font-medium">Nosotros nos encargamos de todo.</strong>
          </p>
          
          <div className="flex flex-col sm:flex-row gap-5 justify-center items-center">
            <Link 
              href="/paquetes" 
              className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 bg-white text-[#020617] font-bold text-lg rounded-2xl transition-all duration-300 hover:scale-105 hover:shadow-[0_0_40px_-10px_rgba(255,255,255,0.5)] overflow-hidden w-full sm:w-auto"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-amber-100 to-rose-100 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              <span className="relative z-10">Ver Paquetes y Precios</span>
              <ArrowRight size={20} className="relative z-10 group-hover:translate-x-1 transition-transform" />
            </Link>
            
            <button className="inline-flex items-center gap-2 px-8 py-4 text-white font-medium rounded-2xl hover:bg-white/5 transition-colors border border-transparent hover:border-white/10 w-full sm:w-auto justify-center">
              <PlayCircle size={24} className="text-slate-400" />
              Ver video demo
            </button>
          </div>
        </div>
      </section>

      {/* 2. PROPUESTA DE VALOR (Tarjetas Flotantes Glassmorphism) */}
      <section className="py-32 relative z-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-20 space-y-4">
            <h2 className="text-4xl md:text-5xl font-bold text-white tracking-tight">¿Cómo funciona la magia?</h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Nuestro sistema blindado garantiza que la sorpresa sea 100% real hasta el momento de la explosión. Cero riesgos, cero spoilers.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-12 relative">
            {/* Línea conectora de fondo (solo visible en desktop) */}
            <div className="hidden md:block absolute top-12 left-[20%] right-[20%] h-[1px] bg-gradient-to-r from-transparent via-slate-700 to-transparent z-0"></div>

            {/* Tarjeta 1 */}
            <div className="relative z-10 group">
              <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-10 rounded-[2rem] text-center hover:-translate-y-2 transition-all duration-300 hover:shadow-[0_10px_40px_-15px_rgba(59,130,246,0.3)] hover:border-blue-500/30 h-full">
                <div className="w-20 h-20 mx-auto bg-blue-500/10 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-blue-500/20 transition-all duration-300 transform rotate-3 group-hover:rotate-6">
                  <CalendarCheck size={36} className="text-blue-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">1. Reserva tu Fecha</h3>
                <p className="text-slate-400 leading-relaxed">
                  Elige tu paquete, selecciona la fecha y aparta con el 50%. Manejamos opciones a <strong className="text-slate-300">Meses Sin Intereses</strong>.
                </p>
              </div>
            </div>

            {/* Tarjeta 2 */}
            <div className="relative z-10 group">
              <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-10 rounded-[2rem] text-center hover:-translate-y-2 transition-all duration-300 hover:shadow-[0_10px_40px_-15px_rgba(168,85,247,0.3)] hover:border-purple-500/30 h-full">
                <div className="w-20 h-20 mx-auto bg-purple-500/10 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-purple-500/20 transition-all duration-300 transform -rotate-3 group-hover:-rotate-6">
                  <ShieldCheck size={36} className="text-purple-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4">2. Enlace Confidencial</h3>
                <p className="text-slate-400 leading-relaxed">
                  Te daremos un link encriptado para que tu médico suba el ultrasonido directo a nuestro sistema. <strong className="text-slate-300">Cero spoilers.</strong>
                </p>
              </div>
            </div>

            {/* Tarjeta 3 */}
            <div className="relative z-10 group">
              <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-10 rounded-[2rem] text-center hover:-translate-y-2 transition-all duration-300 hover:shadow-[0_10px_40px_-15px_rgba(245,158,11,0.3)] hover:border-amber-500/30 h-full relative overflow-hidden">
                {/* Destello de fondo en la tarjeta final */}
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl group-hover:bg-amber-500/20 transition-colors"></div>
                
                <div className="w-20 h-20 mx-auto bg-amber-500/10 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-amber-500/20 transition-all duration-300 transform rotate-3 group-hover:rotate-6 relative z-10">
                  <Sparkles size={36} className="text-amber-400" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4 relative z-10">3. El Gran Día</h3>
                <p className="text-slate-400 leading-relaxed relative z-10">
                  Nuestra cuadrilla llega, monta la pirotecnia y configura el color secreto. Tú solo dedícate a abrazar a los tuyos.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}