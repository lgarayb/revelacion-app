"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import toast, { Toaster } from "react-hot-toast";
import {
  AlertTriangle,
  CheckCircle,
  CloudUpload,
  DollarSign,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Search,
  Star,
  Tag,
  Video,
  X,
} from "lucide-react";

const CLOUDINARY_FOLDER = "revelacion/paquetes";
const MAX_FILES = 15;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB
const UPLOAD_CONCURRENCY = 3;

const SITE_HOST = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://revelacion-app.vercel.app"
)
  .replace(/^https?:\/\//, "")
  .replace(/\/$/, "");

const CATEGORIAS = [
  "Pirotecnia y Humo",
  "Solo Pirotecnia",
  "Solo Humo Holi",
  "Efectos VIP (Chispas, Confeti)",
  "Extras / Adicionales",
];

interface PackageFormData {
  name: string;
  category: string;
  basePrice: number;
  depositPrice?: number;
  durationHours?: number;
  maxGuests?: number;
  subtitle: string;
  description: string;
  highlights: string;
  featured: boolean;
  isActive: boolean;
  seoTitle: string;
  seoDescription: string;
  slug: string;
}

type MediaKind = "image" | "video";
type UploadStatus = "pending" | "uploading" | "done" | "error";

interface UploadedMedia {
  url: string;
  publicId: string;
  type: MediaKind;
}

interface MediaItem {
  id: string;
  file: File;
  previewUrl: string;
  kind: MediaKind;
  progress: number;
  status: UploadStatus;
  uploaded?: UploadedMedia;
  error?: string;
}

interface SignResponse {
  signature: string;
  apiKey: string;
  cloudName: string;
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  public_id?: string;
  resource_type?: string;
  error?: { message?: string };
}

const DEFAULT_VALUES: Partial<PackageFormData> = {
  name: "",
  category: CATEGORIAS[0],
  subtitle: "",
  description: "",
  highlights: "",
  featured: false,
  isActive: true,
  seoTitle: "",
  seoDescription: "",
  slug: "",
};

const generarSlug = (texto: string) =>
  texto
    .toString()
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

const formatBytes = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(0)} MB`
    : `${Math.round(bytes / 1024)} KB`;

const toOptionalNumber = (value: number | undefined) =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

async function getUploadSignature(
  paramsToSign: Record<string, string | number>
): Promise<SignResponse> {
  const res = await fetch("/api/cloudinary/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paramsToSign }),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<SignResponse> & {
    error?: string;
  };

  if (!res.ok || !data.signature || !data.apiKey || !data.cloudName) {
    throw new Error(data.error || "No se pudo firmar la subida a Cloudinary");
  }

  return {
    signature: data.signature,
    apiKey: data.apiKey,
    cloudName: data.cloudName,
  };
}

function uploadToCloudinary(
  file: File,
  sig: SignResponse,
  timestamp: number,
  onProgress: (percent: number) => void
): Promise<UploadedMedia> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("api_key", sig.apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("signature", sig.signature);
    formData.append("folder", CLOUDINARY_FOLDER);

    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${sig.cloudName}/auto/upload`
    );

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      let data: CloudinaryUploadResponse | null = null;
      try {
        data = JSON.parse(xhr.responseText) as CloudinaryUploadResponse;
      } catch {
        data = null;
      }

      if (
        xhr.status >= 200 &&
        xhr.status < 300 &&
        data?.secure_url &&
        data.public_id
      ) {
        resolve({
          url: data.secure_url,
          publicId: data.public_id,
          type: data.resource_type === "video" ? "video" : "image",
        });
      } else {
        reject(
          new Error(
            data?.error?.message || `Cloudinary respondió ${xhr.status}`
          )
        );
      }
    };

    xhr.onerror = () => reject(new Error("Error de red al subir el archivo"));
    xhr.send(formData);
  });
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>
) {
  const queue = [...items];
  const runners = Array.from(
    { length: Math.min(limit, queue.length) },
    async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (item !== undefined) await worker(item);
      }
    }
  );
  await Promise.all(runners);
}

export default function NuevoPaquetePage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [slugEditadoManual, setSlugEditadoManual] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [items, setItems] = useState<MediaItem[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<MediaItem[]>([]);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<PackageFormData>({ defaultValues: DEFAULT_VALUES });

  const watchName = watch("name");
  const watchSeoTitle = watch("seoTitle") || "";
  const watchSeoDesc = watch("seoDescription") || "";
  const watchSlug = watch("slug");

  useEffect(() => {
    if (watchName && !slugEditadoManual) {
      setValue("slug", generarSlug(watchName), { shouldValidate: true });
    }
  }, [watchName, slugEditadoManual, setValue]);

  // Mantener referencia para liberar memoria al desmontar
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
  }, []);

  const updateItem = (id: string, patch: Partial<MediaItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const processFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const accepted: MediaItem[] = [];
    const rejected: string[] = [];
    let space = MAX_FILES - items.length;

    for (const file of incoming) {
      const isVideo = file.type.startsWith("video/");
      const isImage = file.type.startsWith("image/");

      if (!isVideo && !isImage) {
        rejected.push(`${file.name}: formato no soportado`);
        continue;
      }

      const limit = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
      if (file.size > limit) {
        rejected.push(`${file.name}: excede ${formatBytes(limit)}`);
        continue;
      }

      if (space <= 0) {
        rejected.push(`${file.name}: máximo ${MAX_FILES} archivos`);
        continue;
      }

      space -= 1;
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        kind: isVideo ? "video" : "image",
        progress: 0,
        status: "pending",
      });
    }

    if (accepted.length > 0) {
      setItems((prev) => [...prev, ...accepted]);
    }

    if (rejected.length > 0) {
      toast.error(
        rejected.slice(0, 3).join("\n") +
          (rejected.length > 3 ? `\n…y ${rejected.length - 3} más` : "")
      );
    }
  };

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
    // Permite volver a elegir el mismo archivo después de quitarlo
    e.target.value = "";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isSubmitting) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const removeMedia = (id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const makeCover = (id: string) => {
    setItems((prev) => {
      const index = prev.findIndex((item) => item.id === id);
      if (index <= 0) return prev;
      const next = [...prev];
      const [selected] = next.splice(index, 1);
      next.unshift(selected);
      return next;
    });
    toast.success("Portada actualizada");
  };

  const restaurarAutocompletado = () => {
    setSlugEditadoManual(false);
    setValue("slug", generarSlug(watchName || ""), { shouldValidate: true });
  };

  const clearMedia = () => {
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    setItems([]);
  };

  const onSubmit = async (data: PackageFormData) => {
    if (items.length === 0) {
      toast.error("Debes subir al menos una foto o video para el montaje.");
      return;
    }

    setIsSubmitting(true);
    const toastId = "save-package";
    const snapshot = [...items];
    const results = new Map<string, UploadedMedia>();

    snapshot.forEach((item) => {
      if (item.uploaded) results.set(item.id, item.uploaded);
    });

    const pending = snapshot.filter((item) => !item.uploaded);

    try {
      if (pending.length > 0) {
        toast.loading(
          `Subiendo ${pending.length} archivo(s) a Cloudinary...`,
          { id: toastId }
        );

        const timestamp = Math.round(Date.now() / 1000);
        const sig = await getUploadSignature({
          folder: CLOUDINARY_FOLDER,
          timestamp,
        });

        let failed = 0;

        await runWithConcurrency(pending, UPLOAD_CONCURRENCY, async (item) => {
          updateItem(item.id, {
            status: "uploading",
            progress: 0,
            error: undefined,
          });

          try {
            const uploaded = await uploadToCloudinary(
              item.file,
              sig,
              timestamp,
              (progress) => updateItem(item.id, { progress })
            );
            results.set(item.id, uploaded);
            updateItem(item.id, { status: "done", progress: 100, uploaded });
          } catch (error) {
            failed += 1;
            updateItem(item.id, {
              status: "error",
              error:
                error instanceof Error ? error.message : "Error al subir",
            });
          }
        });

        if (failed > 0) {
          toast.error(
            `${failed} archivo(s) no se pudieron subir. Quítalos o vuelve a publicar: los que ya subieron no se repiten.`,
            { id: toastId, duration: 6000 }
          );
          return;
        }
      }

      toast.loading("Guardando paquete en la base de datos...", {
        id: toastId,
      });

      const name = data.name.trim();
      const subtitle = data.subtitle.trim();
      const seoTitle = data.seoTitle.trim();
      const seoDescription = data.seoDescription.trim();

      const media = snapshot.flatMap((item, index) => {
        const uploaded = results.get(item.id);
        return uploaded
          ? [
              {
                ...uploaded,
                alt: `${name} – revelación de género ${index + 1}`,
              },
            ]
          : [];
      });

      const payload = {
        name,
        slug: data.slug,
        category: data.category,
        basePrice: data.basePrice,
        depositPrice: toOptionalNumber(data.depositPrice),
        durationHours: toOptionalNumber(data.durationHours),
        maxGuests: toOptionalNumber(data.maxGuests),
        shortDescription: subtitle || undefined,
        description: data.description.trim(),
        highlights: data.highlights
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        featured: data.featured,
        isActive: data.isActive,
        media,
        seoTitle: seoTitle || undefined,
        seoDescription: seoDescription || undefined,
        seo: {
          h1: name,
          h2: subtitle || undefined,
          metaDescription: seoDescription || undefined,
        },
      };

      const response = await fetch("/api/paquetes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = (await response.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
      } | null;

      if (response.ok && result?.success) {
        toast.success("¡Montaje publicado con éxito!", { id: toastId });
        reset(DEFAULT_VALUES);
        clearMedia();
        setSlugEditadoManual(false);
      } else {
        toast.error(result?.error || "No se pudo guardar el paquete", {
          id: toastId,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al procesar tu solicitud.",
        { id: toastId }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto pb-12 font-sans">
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "#0a0f1e",
            color: "#fff",
            border: "1px solid #1e293b",
            whiteSpace: "pre-line",
          },
        }}
      />

      <div className="bg-[#020617] border border-slate-800 p-8 rounded-[2rem] text-center relative overflow-hidden mb-8 shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-black mb-4 shadow-[0_0_30px_rgba(217,119,6,0.3)]">
          <CloudUpload size={30} />
        </div>
        <h2 className="text-3xl font-black tracking-tight text-white">
          Alta de Montaje VIP
        </h2>
        <p className="text-slate-400 mt-2">
          Sube fotos, videos y configura el SEO para dominar Google.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
        {/* 1. DATOS COMERCIALES */}
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 p-8 rounded-[2rem] shadow-xl">
          <h3 className="text-sm font-black text-amber-500 uppercase tracking-widest border-b border-slate-800 pb-4 mb-6 flex items-center gap-3">
            <Tag size={18} /> 1. Datos Comerciales
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Nombre del Montaje (H1)
              </label>
              <input
                {...register("name", {
                  required: "Obligatorio",
                  maxLength: { value: 90, message: "Máximo 90 caracteres" },
                })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white font-bold focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="Ej. Paquete Pirotecnia Fría 2026"
              />
              {errors.name && (
                <p className="text-xs text-rose-500 mt-1">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Categoría Principal
              </label>
              <select
                {...register("category", { required: "Obligatorio" })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors appearance-none"
              >
                {CATEGORIAS.map((categoria) => (
                  <option key={categoria} value={categoria}>
                    {categoria}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <DollarSign size={14} /> Precio Base (MXN)
              </label>
              <input
                type="number"
                inputMode="numeric"
                {...register("basePrice", {
                  required: "Obligatorio",
                  valueAsNumber: true,
                  min: { value: 1, message: "Ingresa un precio válido" },
                  validate: (value) =>
                    Number.isFinite(value) || "Ingresa un precio válido",
                })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white font-bold focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="12000"
              />
              {errors.basePrice && (
                <p className="text-xs text-rose-500 mt-1">
                  {errors.basePrice.message || "Ingresa un precio válido"}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <DollarSign size={14} /> Anticipo (MXN)
              </label>
              <input
                type="number"
                inputMode="numeric"
                {...register("depositPrice", {
                  valueAsNumber: true,
                  validate: (value, formValues) =>
                    !value ||
                    !Number.isFinite(formValues.basePrice) ||
                    value <= formValues.basePrice ||
                    "El anticipo no puede superar el costo total",
                })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="3000"
              />
              {errors.depositPrice && (
                <p className="text-xs text-rose-500 mt-1">
                  {errors.depositPrice.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Duración Aprox (Horas)
              </label>
              <input
                type="number"
                step="0.5"
                {...register("durationHours", { valueAsNumber: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="Ej. 2"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Máximo Invitados (Recomendado)
              </label>
              <input
                type="number"
                {...register("maxGuests", { valueAsNumber: true })}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors"
                placeholder="Ej. 100"
              />
            </div>
          </div>

          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                Subtítulo Comercial (H2)
              </label>
              <span className="text-[10px] font-bold px-2 py-1 rounded bg-slate-800 text-slate-400">
                Máx. 220
              </span>
            </div>
            <input
              {...register("subtitle", {
                maxLength: { value: 220, message: "Máximo 220 caracteres" },
              })}
              maxLength={220}
              className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors"
              placeholder="Ej. Pirotecnia fría + humo de colores con coordinación médica confidencial"
            />
            {errors.subtitle && (
              <p className="text-xs text-rose-500 mt-1">
                {errors.subtitle.message}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Descripción Larga (Emocional)
            </label>
            <textarea
              {...register("description", { required: "Obligatorio" })}
              rows={4}
              className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors resize-none"
              placeholder="Describe la experiencia cinematográfica que vivirán..."
            />
            {errors.description && (
              <p className="text-xs text-rose-500 mt-1">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              Entregables (Uno por línea)
            </label>
            <textarea
              {...register("highlights")}
              rows={4}
              className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-amber-500 focus:outline-none transition-colors resize-none"
              placeholder={
                "Link médico encriptado\n4 Disparos de pirotecnia fría\nHumo de colores rosa/azul"
              }
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-4 border-t border-slate-800">
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                {...register("featured")}
                className="w-5 h-5 rounded border-slate-700 bg-black/40 text-amber-500 focus:ring-amber-500/50"
              />
              <span className="text-sm font-bold text-slate-300 group-hover:text-amber-400 transition-colors flex items-center gap-2">
                <Star size={16} /> Destacar como Best Seller
              </span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer group">
              <input
                type="checkbox"
                {...register("isActive")}
                className="w-5 h-5 rounded border-slate-700 bg-black/40 text-emerald-500 focus:ring-emerald-500/50"
              />
              <span className="text-sm font-bold text-slate-300 group-hover:text-emerald-400 transition-colors flex items-center gap-2">
                <CheckCircle size={16} /> Publicado Activo
              </span>
            </label>
          </div>
        </div>

        {/* 2. MULTIMEDIA */}
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 p-8 rounded-[2rem] shadow-xl">
          <h3 className="text-sm font-black text-rose-400 uppercase tracking-widest border-b border-slate-800 pb-4 mb-6 flex items-center gap-3">
            <ImageIcon size={18} /> 2. Galería Multimedia
          </h3>

          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`relative border-2 border-dashed rounded-3xl p-10 text-center transition-all group ${
              isSubmitting ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
            } ${
              isDragging
                ? "border-emerald-500 bg-emerald-500/10"
                : "border-slate-700 hover:border-rose-500/50 bg-black/20"
            }`}
          >
            <input
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleMediaChange}
              ref={fileInputRef}
              disabled={isSubmitting}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20 disabled:cursor-not-allowed"
            />
            <div className="space-y-4 relative z-10 pointer-events-none">
              <div
                className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center transition-all ${
                  isDragging
                    ? "bg-emerald-500 text-black scale-110"
                    : "bg-slate-800 text-slate-400 group-hover:text-rose-400 group-hover:scale-110"
                }`}
              >
                <CloudUpload size={32} />
              </div>
              <h3
                className={`font-bold text-lg ${
                  isDragging ? "text-emerald-400" : "text-white"
                }`}
              >
                {isDragging
                  ? "¡Suelta los archivos aquí!"
                  : "Haz clic o arrastra fotos y videos aquí"}
              </h3>
              <p className="text-sm text-slate-500">
                JPG, PNG, WEBP hasta {formatBytes(MAX_IMAGE_BYTES)} · MP4/MOV
                hasta {formatBytes(MAX_VIDEO_BYTES)} · Máx. {MAX_FILES}{" "}
                archivos
              </p>
            </div>
          </div>

          {items.length > 0 && (
            <>
              <p className="text-xs text-slate-500 mt-6 mb-3">
                {items.length} / {MAX_FILES} archivos · El primero es la
                portada del paquete
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {items.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`relative aspect-square rounded-xl overflow-hidden bg-black border-2 group ${
                      item.status === "error"
                        ? "border-rose-500"
                        : idx === 0
                          ? "border-amber-500 shadow-[0_0_15px_rgba(217,119,6,0.3)]"
                          : "border-slate-700"
                    }`}
                  >
                    {item.kind === "video" ? (
                      <video
                        src={item.previewUrl}
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover opacity-80"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.previewUrl}
                        alt={`Vista previa ${idx + 1}`}
                        className="w-full h-full object-cover opacity-80"
                      />
                    )}

                    {item.kind === "video" && (
                      <Video
                        className="absolute top-2 left-2 text-white/70"
                        size={20}
                      />
                    )}

                    {item.status === "uploading" && (
                      <>
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <span className="text-xs font-black text-cyan-300 flex items-center gap-1">
                            <Loader2 size={14} className="animate-spin" />
                            {item.progress}%
                          </span>
                        </div>
                        <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/60">
                          <div
                            className="h-full bg-cyan-400 transition-all"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      </>
                    )}

                    {item.status === "done" && (
                      <CheckCircle
                        className="absolute bottom-2 right-2 text-emerald-400 drop-shadow"
                        size={18}
                      />
                    )}

                    {item.status === "error" && (
                      <div className="absolute inset-x-2 top-10 bg-rose-600/90 text-white text-[10px] font-bold p-1.5 rounded flex items-start gap-1">
                        <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{item.error}</span>
                      </div>
                    )}

                    {idx === 0 ? (
                      <span className="absolute bottom-2 left-2 bg-amber-500 text-black text-[10px] font-black px-2 py-1 rounded flex items-center gap-1">
                        <Star size={10} /> PORTADA
                      </span>
                    ) : (
                      !isSubmitting && (
                        <button
                          type="button"
                          onClick={() => makeCover(item.id)}
                          className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded border border-white/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 hover:bg-amber-500 hover:text-black"
                        >
                          <LayoutGrid size={10} /> Hacer Portada
                        </button>
                      )
                    )}

                    {!isSubmitting && (
                      <button
                        type="button"
                        onClick={() => removeMedia(item.id)}
                        aria-label="Quitar archivo"
                        className="absolute top-2 right-2 bg-rose-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* 3. OPTIMIZACIÓN SEO */}
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 p-8 rounded-[2rem] shadow-xl">
          <h3 className="text-sm font-black text-cyan-400 uppercase tracking-widest border-b border-slate-800 pb-4 mb-6 flex items-center gap-3">
            <Search size={18} /> 3. SEO y Rich Snippets
          </h3>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mb-8">
            <p className="text-[11px] text-slate-500 mb-1 truncate">
              {SITE_HOST} › paquetes ›{" "}
              <span className="text-slate-800">
                {watchSlug || "url-del-paquete"}
              </span>
            </p>
            <h4 className="text-[#1a0dab] text-xl font-medium leading-tight hover:underline cursor-pointer truncate">
              {watchSeoTitle || watchName || "Título SEO del Montaje para Google"}
            </h4>
            <p className="text-[#4d5156] text-sm mt-1.5 leading-relaxed line-clamp-2 break-words">
              {watchSeoDesc ||
                "Escribe una meta descripción persuasiva enfocada en la seguridad, emociones y la garantía de nuestro humo y pirotecnia en CDMX..."}
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                  URL Amigable (Slug)
                </label>
                {slugEditadoManual && (
                  <button
                    type="button"
                    onClick={restaurarAutocompletado}
                    className="text-[10px] text-cyan-400 font-bold flex items-center gap-1 hover:text-cyan-300"
                  >
                    <RefreshCw size={12} /> Restaurar auto
                  </button>
                )}
              </div>
              <div className="flex">
                <span className="bg-slate-900 border border-slate-700 border-r-0 rounded-l-xl px-4 flex items-center text-slate-500 text-sm">
                  /paquetes/
                </span>
                <input
                  {...register("slug", {
                    required: "El slug es obligatorio",
                    pattern: {
                      value: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
                      message: "Solo minúsculas, números y guiones",
                    },
                    onChange: () => setSlugEditadoManual(true),
                  })}
                  className="w-full bg-black/40 border border-slate-700 rounded-r-xl p-4 text-cyan-400 font-mono text-sm focus:border-cyan-500 focus:outline-none"
                  placeholder="ej-humo-colores-cdmx"
                />
              </div>
              {errors.slug && (
                <p className="text-xs text-rose-500 mt-1">
                  {errors.slug.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Meta Title
                </label>
                <span
                  className={`text-[10px] font-bold px-2 py-1 rounded ${
                    watchSeoTitle.length > 60
                      ? "bg-rose-500/20 text-rose-400"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {watchSeoTitle.length} / 60
                </span>
              </div>
              <input
                {...register("seoTitle")}
                maxLength={70}
                className="w-full bg-black/40 border border-slate-700 rounded-xl p-4 text-white focus:border-cyan-500 focus:outline-none"
                placeholder="Ej. Montajes de Humo y Pirotecnia para Revelación en CDMX"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Meta Description
                </label>
                <span
                  className={`text-[10px] font-bold px-2 py-1 rounded ${
                    watchSeoDesc.length > 160
                      ? "bg-rose-500/20 text-rose-400"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {watchSeoDesc.length} / 160
                </span>
              </div>
              <textarea
                {...register("seoDescription")}
                maxLength={165}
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
          className="w-full py-5 mt-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-black font-black text-lg uppercase tracking-widest transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_10px_30px_rgba(16,185,129,0.3)] flex items-center justify-center gap-3"
        >
          {isSubmitting && <Loader2 size={22} className="animate-spin" />}
          {isSubmitting ? "Publicando montaje..." : "Crear y Publicar Montaje"}
        </button>
      </form>
    </div>
  );
}