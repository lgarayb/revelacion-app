import Link from 'next/link';
import { ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

// Tipado básico (ajústalo según lo que tengas en tu modelo de MongoDB)
interface PaqueteProps {
  paquete: {
    _id: string;
    nombre: string;
    slug: string;
    descripcionCorta?: string;
    descripcion?: string;
    precio: number;
    imagenUrl?: string; // O el campo que uses para la foto
    features?: string[]; 
  };
  featured?: boolean; // Para destacar la tarjeta de en medio (Efecto Señuelo)
}

export function PaqueteCard({ paquete, featured = false }: PaqueteProps) {
  // Valores por defecto por si algún campo viene vacío de la base de datos
  const descripcion = paquete.descripcionCorta || paquete.descripcion || "El montaje perfecto para tu evento de revelación.";
  const imagen = paquete.imagenUrl || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800&auto=format&fit=crop";
  const caracteristicas = paquete.features || ['Montaje a domicilio', 'Pirotecnia 100% segura', 'Coordinación médica confidencial'];

  return (
    <div className={`relative h-full flex flex-col bg-[#0a0f1e]/80 backdrop-blur-xl border rounded-[2rem] overflow-hidden group transition-all duration-500 hover:-translate-y-2 ${
      featured 
        ? 'border-amber-500/50 shadow-[0_0_40px_rgba(217,119,6,0.15)]' 
        : 'border-slate-800 hover:border-cyan-500/30 shadow-2xl'
    }`}>
      
      {/* Etiqueta de "Más Solicitado" para el paquete destacado */}
      {featured && (
        <div className="absolute top-5 left-5 z-20">
           <span className="bg-gradient-to-r from-amber-500 to-amber-600 text-black text-[10px] font-black uppercase tracking-widest py-2 px-4 rounded-full flex items-center gap-2 shadow-lg">
             <Sparkles size={14} /> Más Solicitado
           </span>
        </div>
      )}

      {/* Imagen Superior con Zoom Animado */}
      <div className="relative h-64 overflow-hidden bg-[#020617]">
         <div className="absolute inset-0 bg-gradient-to-t from-[#0a0f1e] via-transparent to-transparent z-10"></div>
         <img 
            src={imagen} 
            alt={paquete.nombre} 
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-90 filter contrast-125" 
         />
      </div>

      {/* Contenido Inferior */}
      <div className="relative z-20 flex-1 flex flex-col p-6 lg:p-8 -mt-6">
         <h3 className="text-2xl font-bold text-white mb-3 tracking-tight">
            {paquete.nombre}
         </h3>
         <p className="text-slate-400 text-sm mb-6 flex-1 leading-relaxed">
            {descripcion}
         </p>
         
         {/* Viñetas de Beneficios */}
         <div className="space-y-3 mb-8">
            {caracteristicas.slice(0, 3).map((feature: string, idx: number) => (
              <div key={idx} className="flex items-start gap-3 text-xs text-slate-300">
                <CheckCircle2 size={16} className={featured ? "text-amber-500 shrink-0" : "text-cyan-500 shrink-0"} /> 
                <span className="mt-0.5 leading-tight">{feature}</span>
              </div>
            ))}
         </div>

         {/* Línea Divisoria y Precio/Botón */}
         <div className="pt-6 border-t border-slate-800/80 flex items-end justify-between mt-auto">
            <div>
               <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1 font-bold">Inversión</p>
               <p className="text-3xl font-black text-white">
                  ${paquete.precio?.toLocaleString('es-MX')}
               </p>
            </div>
            
            {/* Botón Circular de Acción */}
            <Link 
              href={`/paquetes/${paquete.slug}`} 
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 ${
                featured 
                  ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-black hover:scale-110 shadow-[0_0_20px_rgba(217,119,6,0.4)]' 
                  : 'bg-white/5 border border-white/10 text-white hover:bg-cyan-500 hover:border-cyan-500 hover:text-black hover:scale-110'
              }`}
            >
               <ArrowRight size={24} className={featured ? '' : 'group-hover:translate-x-1 transition-transform'} />
            </Link>
         </div>
      </div>
    </div>
  );
}