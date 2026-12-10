import Link from 'next/link';
import { 
  Sparkles, 
  CalendarCheck, 
  ShieldCheck, 
  ArrowRight,
  PlayCircle,
  MapPin
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#020617] font-sans selection:bg-amber-500/30 text-slate-50">
      
      {/* 1. HERO SECTION (Cinematográfico con H1 SEO) */}
      <section className="relative min-h-[95vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#020617]/40 via-[#020617]/70 to-[#020617] z-10"></div>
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
          <div className="inline-flex items-center gap-2 py-1.5 px-4 rounded-full bg-white/5 border border-white/10 backdrop-blur-md mb-6 animate-fade-in-up">
            <MapPin size={14} className="text-amber-400" />
            <span className="text-amber-400/90 font-semibold tracking-[0.2em] text-xs uppercase">
              Servicio a domicilio en CDMX y EdoMéx
            </span>
          </div>
          
          {/* H1 MAESTRO PARA SEO: Combina la keyword pesada con el copy emocional */}
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-100 to-slate-400 mb-6 tracking-tighter drop-shadow-2xl leading-tight">
            Paquetes de Revelación de Género: <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-rose-400">
              La Sorpresa Perfecta, Sin Estrés.
            </span>
          </h1>
          
          <p className="text-lg md:text-xl text-slate-300/90 mb-10 font-light max-w-3xl mx-auto leading-relaxed backdrop-blur-sm">
            Organizamos tu evento con extintores de polvo holi, humo de colores y pirotecnia fría. 
            Nos coordinamos con tu médico; <strong className="text-white font-medium">nosotros nos encargamos de toda la magia.</strong>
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
              Ver montajes en vivo
            </button>
          </div>
        </div>
      </section>

      {/* 2. H2 INFORMATIVO Y LÓGICA DE SERVICIO */}
      <section className="py-24 relative z-20">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16 space-y-4">
            {/* H2 SEO Informativo */}
            <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
              ¿Cómo organizamos tu <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-rose-400">revelación de sexo</span> sorpresa?
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              A diferencia de comprar productos sueltos, nuestro servicio a domicilio garantiza que el secreto (niño o niña) esté 100% blindado.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            <div className="hidden md:block absolute top-12 left-[20%] right-[20%] h-[1px] bg-gradient-to-r from-transparent via-slate-700 to-transparent z-0"></div>

            <div className="relative z-10 group">
              <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-10 rounded-[2rem] text-center hover:-translate-y-2 transition-all duration-300 hover:border-blue-500/30 h-full">
                <div className="w-20 h-20 mx-auto bg-blue-500/10 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-blue-500/20 transition-all duration-300 transform rotate-3 group-hover:rotate-6">
                  <CalendarCheck size={36} className="text-blue-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-4">1. Reserva tu Paquete</h3>
                <p className="text-slate-400 leading-relaxed text-sm">
                  Selecciona la fecha y aparta tu montaje con extintores o pirotecnia. Manejamos pagos a Meses Sin Intereses.
                </p>
              </div>
            </div>

            <div className="relative z-10 group">
              <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-10 rounded-[2rem] text-center hover:-translate-y-2 transition-all duration-300 hover:border-purple-500/30 h-full">
                <div className="w-20 h-20 mx-auto bg-purple-500/10 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-purple-500/20 transition-all duration-300 transform -rotate-3 group-hover:-rotate-6">
                  <ShieldCheck size={36} className="text-purple-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-4">2. Enlace Médico Confidencial</h3>
                <p className="text-slate-400 leading-relaxed text-sm">
                  Tu doctor sube el ultrasonido a nuestro sistema encriptado. Nadie de tu familia verá el resultado antes de tiempo.
                </p>
              </div>
            </div>

            <div className="relative z-10 group">
              <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-10 rounded-[2rem] text-center hover:-translate-y-2 transition-all duration-300 hover:border-amber-500/30 h-full relative overflow-hidden">
                <div className="absolute -top-20 -right-20 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl group-hover:bg-amber-500/20 transition-colors"></div>
                <div className="w-20 h-20 mx-auto bg-amber-500/10 rounded-2xl flex items-center justify-center mb-8 group-hover:scale-110 group-hover:bg-amber-500/20 transition-all duration-300 transform rotate-3 group-hover:rotate-6 relative z-10">
                  <Sparkles size={36} className="text-amber-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-4 relative z-10">3. El Gran Montaje</h3>
                <p className="text-slate-400 leading-relaxed text-sm relative z-10">
                  Llegamos a tu evento en Ciudad de México, montamos los efectos especiales de colores y tú solo disfrutas la explosión.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. H2 PALABRAS CLAVE LONG-TAIL Y H3 DE PRODUCTOS */}
      <section className="py-24 bg-[#050b24] border-t border-slate-800 relative z-20">
        <div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-16 items-center">
          <div className="space-y-6">
            <span className="text-emerald-400 font-semibold tracking-wider text-sm">IDEAS ORIGINALES PARA GENDER REVEAL</span>
            {/* H2 Secundario Pesado en SEO */}
            <h2 className="text-3xl md:text-4xl font-bold text-white leading-tight">
              Efectos Especiales y Pirotecnia Segura para Embarazadas
            </h2>
            <p className="text-slate-400 leading-relaxed">
              No dejes el anuncio más importante en manos de un globo que no revienta. Utilizamos equipo profesional operado por técnicos capacitados.
            </p>
            
            <div className="space-y-6 pt-4">
              <div className="flex gap-4">
                <div className="w-2 h-12 bg-rose-500 rounded-full shrink-0"></div>
                <div>
                  {/* H3 de Producto */}
                  <h3 className="text-lg font-bold text-slate-200">Extintores de Polvo Holi Rosa y Azul</h3>
                  <p className="text-sm text-slate-500 mt-1">Disparos de 3 metros de altura con polvo biodegradable, perfecto para fotos espectaculares al aire libre.</p>
                </div>
              </div>
              <div className="flex gap-4">
                <div className="w-2 h-12 bg-cyan-500 rounded-full shrink-0"></div>
                <div>
                  {/* H3 de Producto */}
                  <h3 className="text-lg font-bold text-slate-200">Humo de Colores y Pirotecnia Fría</h3>
                  <p className="text-sm text-slate-500 mt-1">Nubes densas de humo combinadas con chispas frías 100% seguras que no queman, ideales para jardines y salones.</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="relative">
            {/* Imagen ilustrativa (reemplazar src con foto tuya de un montaje) */}
            <div className="aspect-square bg-slate-800 rounded-3xl overflow-hidden border border-slate-700 relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-rose-500/20 to-cyan-500/20 z-10 mix-blend-overlay"></div>
              <img 
                src="https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?q=80&w=2000&auto=format&fit=crop" 
                alt="Fiesta de revelación de género con humo rosa en CDMX" 
                className="w-full h-full object-cover opacity-80"
              />
            </div>
            
            <div className="absolute -bottom-6 -left-6 bg-slate-900 border border-slate-700 p-6 rounded-2xl shadow-2xl backdrop-blur-xl">
              <p className="text-3xl font-extrabold text-white">#1</p>
              <p className="text-sm text-slate-400">En Montajes Sorpresa<br/>CDMX y Estado de México</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}