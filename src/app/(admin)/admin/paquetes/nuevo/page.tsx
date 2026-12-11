"use client";

import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import toast, { Toaster } from "react-hot-toast";
import { 
  CloudUpload, Image as ImageIcon, Search, Tag, DollarSign, 
  Star, SyncAlt, CheckCircle, Video, X 
} from "lucide-react"; // Usamos Lucide en lugar de react-icons para mantener la línea de diseño

// 👇 CONFIGURACIÓN CLOUDINARY (Usa resource_type auto para soportar imágenes y videos)
const CLOUD_NAME = "dc4wcpvlw"; 
const UPLOAD_PRESET = "revelacion_preset"; // ⚠️ Asegúrate de crear este preset en Cloudinary o usa el anterior

export interface PackageFormData {
  name: string;
  category: string;
  basePrice: number;
  depositPrice?: number;
  durationHours?: number;
  maxGuests?: number;
  description: string;
  highlights: string; // Lo separaremos por saltos de línea
  featured: boolean;
  isActive: boolean;
  seoTitle: string;
  seoDescription: string;
  slug: string;
}

const generarSlug = (texto: string) => {
  return texto
    .toString()
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
};

export default function NuevoPaquetePage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slugEditadoManual, setSlugEditadoManual] = useState(false);
  
  // Estado para la galería multimedia
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{ url: string; type: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<PackageFormData>({
    defaultValues: {
      category: "Revelación de Género",
      featured: false,
      isActive: true,
      seoTitle: "",
      seoDescription: "",
      slug: "",
    },
  });

  // Observamos campos para la vista previa SEO y el Auto-Slug
  const watchName = watch("name");
  const watchSeoTitle = watch("seoTitle");
  const watchSeoDesc = watch("seoDescription");
  const watchSlug = watch("slug");

  // 🚀 Auto-generador de Slug en tiempo real
  useEffect(() => {
    if (watchName && !slugEditadoManual) {
      setValue("slug", generarSlug(watchName), { shouldValidate: true });
    }
  }, [watchName, slugEditadoManual, setValue]);

  // Manejo de Archivos Multimedia (Imágenes y Videos)
  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setMediaFiles((prev) => [...prev, ...newFiles]);
      
      const newPreviews = newFiles.map(file => ({
        url: URL.createObjectURL(file),
        type: file.type.startsWith('video/') ? 'video' : 'image'
      }));
      setPreviews((prev) => [...prev, ...newPreviews]);
    }
  };

  const removeMedia = (index: number) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
    setPreviews(prev => prev.filter((_, i) => i !== index));
  };

  const restaurarAutocompletado = () => {
    setSlugEditadoManual(false);
    setValue("slug", generarSlug(watchName || ""));
  };

  const onSubmit = async (data: PackageFormData) => {
    if (mediaFiles.length === 0) {
      return toast.error("Debes subir al menos una foto o video para el montaje.");
    }
    
    setIsSubmitting(true);
    const uploadedMedia = [];

    try {
      toast.loading("Subiendo archivos multimedia...", { id: "upload" });
      
      // 1. Subir a Cloudinary
      for (const file of mediaFiles) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", UPLOAD_PRESET);

        // Usamos 'auto' para que Cloudinary detecte si es imagen o video
        const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error("Fallo al subir un archivo a Cloudinary");
        const cloudData = await res.json();
        
        uploadedMedia.push({
          url: cloudData.secure_url,
          alt: data.name,
          type: cloudData.resource_type // 'image' o 'video'
        });
      }

      toast.loading("Guardando paquete en base de datos...", { id: "upload" });

      // 2. Preparar el Payload
      const payload = {
        name: data.name,
        slug: data.slug,
        category: data.category,
        basePrice: data.basePrice,
        depositPrice: data.depositPrice,
        durationHours: data.durationHours,
        maxGuests: data.maxGuests,
        description: data.description,
        highlights: data.highlights ? data.highlights.split('\n').filter(Boolean) : [],
        featured: data.featured,
        isActive: data.isActive,
        media: uploadedMedia,
        seo: {
          h1: data.seoTitle || data.name,
          metaDescription: data.seoDescription,
        }
      };

      // 3. Mandar a MongoDB
      const response = await fetch("/api/paquetes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast.success("¡Montaje publicado con éxito!", { id: "upload" });
        reset();
        setMediaFiles([]);
        setPreviews([]);
        setSlugEditadoManual(false);
      } else {
        toast.error(result.error || "No se pudo guardar", { id: "upload" });
      }
    } catch (error) {
      console.error(error);
      toast.error("Ocurrió un error al procesar tu solicitud.", { id: "upload" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-12 font-sans">
      <Toaster position="top-right" toastOptions={{ style: { background: '#0a0f1e', color: '#fff', border: '1px solid #1e293b' } }} />
      
      <div className="bg-[#020617] border border-slate-800 p-8 rounded-[2rem] text-center relative overflow-hidden mb-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-black mb-4 shadow-[0_0_30px_rgba(217,119,6,0.3)]">
          <CloudUpload size={30} />
        </div>
        <h2 className="text-3xl font-black tracking-tight text-white">Alta de Montaje VIP</h2>
        <p className="text-slate-400 mt-2">Sube fotos, videos y configura el SEO para dominar Google.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        
        {/* 1. DATOS COMERCIALES */}
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 p-8 rounded-[2rem] shadow-xl">
          <h3 className="text-sm font-black text-amber-500 uppercase tracking-widest border-b border-slate-800 pb-4 mb-6 flex items-center gap-3">
            <Tag size={18} /> 1. Datos Comerciales
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Nombre del Montaje (H1)</label>
              <input
                {...register("name", { required: "Obligatorio" })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white font-bold focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="Ej. Paquete Pirotecnia Fría 2026"
              />
              {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Categoría</label>
              <input
                {...register("category")}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="Ej. Revelación de Género"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2"><DollarSign size={14}/> Precio Base (MXN)</label>
              <input
                type="number"
                {...register("basePrice", { required: "Obligatorio", valueAsNumber: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white font-bold focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="12000"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2"><DollarSign size={14}/> Anticipo (MXN)</label>
              <input
                type="number"
                {...register("depositPrice", { valueAsNumber: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="3000"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Duración Aprox (Horas)</label>
              <input
                type="number"
                {...register("durationHours", { valueAsNumber: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="Ej. 2"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Máximo Invitados (Recomendado)</label>
              <input
                type="number"
                {...register("maxGuests", { valueAsNumber: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="Ej. 100"
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Descripción Larga (Emocional)</label>
            <textarea
              {...register("description", { required: "Obligatorio" })}
              rows={4}
              className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors resize-none"
              placeholder="Describe la experiencia cinematográfica que vivirán..."
            />
          </div>

          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Entregables (Uno por línea)</label>
            <textarea
              {...register("highlights")}
              rows={4}
              className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors resize-none"
              placeholder="Link médico encriptado&#10;4 Disparos de pirotecnia fría&#10;Humo de colores rosa/azul"
            />
          </div>

          <div className="flex gap-6 pt-4 border-t border-slate-800">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input type="checkbox" {...register("featured")} className="w-5 h-5 rounded border-slate-700 bg-black/40 text-amber-500 focus:ring-amber-500/50" />
              <span className="text-sm font-bold text-slate-300 group-hover:text-amber-400 transition-colors flex items-center gap-2"><Star size={16}/> Destacar como Best Seller</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input type="checkbox" {...register("isActive")} className="w-5 h-5 rounded border-slate-700 bg-black/40 text-emerald-500 focus:ring-emerald-500/50" />
              <span className="text-sm font-bold text-slate-300 group-hover:text-emerald-400 transition-colors flex items-center gap-2"><CheckCircle size={16}/> Publicado Activo</span>
            </label>
          </div>
        </div>

        {/* 2. MULTIMEDIA (FOTOS Y VIDEOS) */}
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 p-8 rounded-[2rem] shadow-xl">
          <h3 className="text-sm font-black text-rose-400 uppercase tracking-widest border-b border-slate-800 pb-4 mb-6 flex items-center gap-3">
            <ImageIcon size={18} /> 2. Galería Multimedia
          </h3>
          
          <div className="relative border-2 border-dashed border-slate-700 hover:border-rose-500/50 rounded-3xl p-10 text-center transition-all cursor-pointer bg-black/20 group">
            <input
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={handleMediaChange}
                ref={fileInputRef}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            />
            <div className="space-y-4 relative z-10 pointer-events-none">
                <div className="w-16 h-16 mx-auto bg-slate-800 rounded-full flex items-center justify-center text-slate-400 group-hover:text-rose-400 group-hover:scale-110 transition-all">
                  <CloudUpload size={32} />
                </div>
                <h3 className="font-bold text-white text-lg">Haz clic o arrastra fotos y videos aquí</h3>
                <p className="text-sm text-slate-500">La primera imagen será la portada. (JPG, PNG, MP4)</p>
            </div>
          </div>

          {/* Grilla de Previsualización */}
          {previews.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
              {previews.map((media, idx) => (
                <div key={idx} className="relative aspect-square rounded-xl overflow-hidden bg-black border border-slate-700 group">
                  {media.type === 'video' ? (
                    <video src={media.url} className="w-full h-full object-cover opacity-80" />
                  ) : (
                    <img src={media.url} alt="Preview" className="w-full h-full object-cover opacity-80" />
                  )}
                  {media.type === 'video' && <Video className="absolute top-2 left-2 text-white/70" size={20} />}
                  {idx === 0 && <span className="absolute bottom-2 left-2 bg-amber-500 text-black text-[10px] font-black px-2 py-1 rounded">PORTADA</span>}
                  
                  <button type="button" onClick={() => removeMedia(idx)} className="absolute top-2 right-2 bg-rose-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. OPTIMIZACIÓN SEO (Nivel Dios) */}
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 p-8 rounded-[2rem] shadow-xl">
          <h3 className="text-sm font-black text-cyan-400 uppercase tracking-widest border-b border-slate-800 pb-4 mb-6 flex items-center gap-3">
            <Search size={18} /> 3. SEO y Rich Snippets
          </h3>

          {/* Simulador de Google */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mb-8">
              <p className="text-[11px] text-slate-500 mb-1 flex items-center gap-2">
                  <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[10px] font-bold text-slate-600">Patrocinado</span> 
                  revelacion.mx › paquetes › <span className="text-slate-800">{watchSlug || 'url-del-paquete'}</span>
              </p>
              <h4 className="text-[#1a0dab] text-xl font-medium leading-tight hover:underline cursor-pointer truncate">
                  {watchSeoTitle || (watchName || 'Título SEO del Montaje para Google')}
              </h4>
              <p className="text-[#4d5156] text-sm mt-1.5 leading-relaxed line-clamp-2 break-words">
                  {watchSeoDesc || 'Escribe una meta descripción persuasiva enfocada en la seguridad, emociones y la garantía de nuestro humo y pirotecnia en CDMX...'}
              </p>
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">URL Amigable (Slug)</label>
                {slugEditadoManual && (
                  <button type="button" onClick={restaurarAutocompletado} className="text-[10px] text-cyan-400 font-bold flex items-center gap-1 hover:text-cyan-300">
                    <SyncAlt size={12} /> Restaurar auto
                  </button>
                )}
              </div>
              <div className="flex">
                <span className="bg-slate-900 border border-slate-700 border-r-0 rounded-l-xl px-4 flex items-center text-slate-500 text-sm">/paquetes/</span>
                <input 
                  {...register("slug", { onChange: () => setSlugEditadoManual(true) })}
                  className="w-full bg-black/40 border border-slate-700 rounded-r-xl p-4 text-cyan-400 font-mono text-sm focus:border-cyan-500 focus:outline-none"
                  placeholder="ej-humo-colores-cdmx"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Meta Title</label>
                <span className={`text-[10px] font-bold px-2 py-1 rounded ${watchSeoTitle?.length > 60 ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-800 text-slate-400'}`}>
                  {watchSeoTitle?.length || 0} / 60
                </span>
              </div>
              <input
                {...register("seoTitle")}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-cyan-500 focus:outline-none"
                placeholder="Ej. Montajes de Humo y Pirotecnia para Revelación en CDMX"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Meta Description</label>
                <span className={`text-[10px] font-bold px-2 py-1 rounded ${watchSeoDesc?.length > 160 ? 'bg-rose-500/20 text-rose-400' : 'bg-slate-800 text-slate-400'}`}>
                  {watchSeoDesc?.length || 0} / 160
                </span>
              </div>
              <textarea
                {...register("seoDescription")}
                rows={2}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-cyan-500 focus:outline-none resize-none"
                placeholder="Atrae a la mamá emocionada y asegura a la familia con una descripción perfecta..."
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-5 mt-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-black font-black text-lg uppercase tracking-widest transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_10px_30px_rgba(16,185,129,0.3)]"
        >
          {isSubmitting ? "Sincronizando con MongoDB..." : "Crear y Publicar Montaje"}
        </button>
      </form>
    </div>
  );
}