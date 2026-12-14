"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Crown,
  PhoneForwarded,
  Sparkles,
  Star,
  Video,
  Wand2,
} from "lucide-react";
import { Facebook, Instagram } from "@/components/ui/BrandIcons";
import { PaqueteCard } from "@/components/client/PaqueteCard";

// 📸 ASSETS Y CONTACTO (configurables desde Vercel → Environment Variables)
const HERO_IMAGE =
  "https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?q=80&w=2000&auto=format&fit=crop";
const VIP_IMAGE =
  "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?q=80&w=2000&auto=format&fit=crop";
const HERO_VIDEO = process.env.NEXT_PUBLIC_HERO_VIDEO_URL || "";
const WHATSAPP_NUMBER = (
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "525500000000"
).replace(/\D/g, "");

// 👑 Slugs preferidos para la Trilogía Estrella (si no existen, se arma sola)
const TRILOGIA_SLUGS = [
  "extintores-basico",
  "humo-pirotecnia-premium",
  "revelacion-vip-espectacular",
];

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

const titleVariants: Variants = {
  hidden: { y: "120%", rotate: 2 },
  visible: (delay: number = 0) => ({
    y: 0,
    rotate: 0,
    transition: { duration: 1.2, ease: EASE_OUT_EXPO, delay },
  }),
};

// Los paquetes vienen serializados desde el servidor; PaqueteCard define su forma.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LandingPackage = any;

type SocialIcon = ComponentType<{ className?: string }>;

interface SocialCandidate {
  icon: SocialIcon;
  name: string;
  url?: string;
}

interface SocialLink {
  icon: SocialIcon;
  name: string;
  url: string;
}

const SOCIAL_CANDIDATES: SocialCandidate[] = [
  {
    icon: Instagram,
    name: "Instagram",
    url: process.env.NEXT_PUBLIC_INSTAGRAM_URL,
  },
  { icon: Video, name: "TikTok", url: process.env.NEXT_PUBLIC_TIKTOK_URL },
  {
    icon: Facebook,
    name: "Facebook",
    url: process.env.NEXT_PUBLIC_FACEBOOK_URL,
  },
];

const SOCIAL_LINKS: SocialLink[] = SOCIAL_CANDIDATES.filter(
  (social): social is SocialLink =>
    typeof social.url === "string" && social.url.length > 0
);

function whatsappLink(message: string) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function isAddon(paquete: LandingPackage): boolean {
  const category = String(
    paquete?.category ?? paquete?.categoria ?? ""
  ).toLowerCase();
  const slug = String(paquete?.slug ?? "").toLowerCase();

  return (
    category.includes("extra") ||
    category.includes("adicional") ||
    category.includes("addon") ||
    slug.startsWith("extra-")
  );
}

export default function LandingClient({
  paquetes,
}: {
  paquetes: LandingPackage[];
}) {
  const [isDesktop, setIsDesktop] = useState(false);

  // 🔮 Spotlight con motion values (sin re-renderizar la página)
  const mouseX = useMotionValue(-1000);
  const mouseY = useMotionValue(-1000);
  const spotlight = useMotionTemplate`radial-gradient(800px circle at ${mouseX}px ${mouseY}px, rgba(6, 182, 212, 0.05), transparent 40%)`;

  // 🖱️ Parallax
  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });
  const yBackground = useTransform(smoothScrollY, [0, 1000], [0, 250]);
  const yImageInner = useTransform(smoothScrollY, [0, 2000], [0, 150]);
  const opacityHeroText = useTransform(scrollY, [0, 500], [1, 0]);
  const yText = useTransform(smoothScrollY, [0, 600], [0, 100]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");
    const updateViewport = () => setIsDesktop(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);

    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    return () => {
      mediaQuery.removeEventListener("change", updateViewport);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, [mouseX, mouseY]);

  // 🧠 TRILOGÍA ESTRELLA (EFECTO SEÑUELO) + CATÁLOGO + ADD-ONS
  const { trilogiaEstrella, destacadoIndex, soloPaquetes, addons } =
    useMemo(() => {
      const lista: LandingPackage[] = Array.isArray(paquetes) ? paquetes : [];
      const addonsList = lista.filter(isAddon);
      const principales = lista.filter((p) => !isAddon(p));

      // 1) Intentar con los slugs preferidos
      let trilogia: LandingPackage[] = TRILOGIA_SLUGS.map((slug) =>
        principales.find((p) => p.slug === slug)
      ).filter(Boolean);

      // 2) Completar con destacados y luego el resto
      if (trilogia.length < 3) {
        const candidatos = [
          ...principales.filter((p) => p.featured),
          ...principales.filter((p) => !p.featured),
        ].filter((p) => !trilogia.includes(p));
        trilogia = [...trilogia, ...candidatos].slice(0, 3);
      }

      // 3) Señuelo: ancla (barato) → gancho → premium
      trilogia = [...trilogia].sort(
        (a, b) => (Number(a?.basePrice) || 0) - (Number(b?.basePrice) || 0)
      );

      const featuredIdx = trilogia.findIndex((p) => p?.featured);
      const highlight =
        featuredIdx >= 0 ? featuredIdx : trilogia.length === 3 ? 1 : 0;

      return {
        trilogiaEstrella: trilogia,
        destacadoIndex: highlight,
        soloPaquetes: principales.filter((p) => !trilogia.includes(p)),
        addons: addonsList,
      };
    }, [paquetes]);

  const hayPaquetes = trilogiaEstrella.length > 0 || soloPaquetes.length > 0;
  const anclaExplorar =
    trilogiaEstrella.length > 0 ? "#coleccion-estrella" : "#catalogo";

  return (
    <div className="bg-[#020617] text-slate-50 selection:bg-cyan-500/30 selection:text-cyan-200 font-sans min-h-screen relative">
      {/* 🔮 EFECTO SPOTLIGHT MAGNÉTICO */}
      <div className="pointer-events-none fixed inset-0 z-[100] h-full w-full opacity-20 mix-blend-overlay bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
      <motion.div
        className="pointer-events-none fixed inset-0 z-50 hidden lg:block"
        style={{ background: spotlight }}
      />

      {/* 🚀 1. HERO SECTION */}
      <section className="relative w-full h-[100svh] flex flex-col justify-center items-center overflow-hidden bg-[#020617]">
        <motion.div
          className="absolute inset-0 z-0 will-change-transform scale-105"
          style={{ y: yBackground }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={HERO_IMAGE}
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50 contrast-125"
          />
          {isDesktop && HERO_VIDEO && (
            <video
              src={HERO_VIDEO}
              autoPlay
              loop
              muted
              playsInline
              poster={HERO_IMAGE}
              className="absolute inset-0 w-full h-full object-cover object-center opacity-50 contrast-125 saturate-150"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-[#020617]/80 via-[#020617]/40 to-[#020617]"></div>
        </motion.div>

        <motion.div
          className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 text-center pt-20 flex flex-col items-center justify-center will-change-transform"
          style={{ opacity: opacityHeroText, y: yText }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="mb-8"
          >
            <div className="inline-flex items-center gap-3 bg-black/30 backdrop-blur-2xl border border-cyan-500/30 px-6 py-2.5 rounded-full shadow-[0_0_30px_rgba(6,182,212,0.15)] relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <span className="text-cyan-400 text-[10px] sm:text-xs font-black uppercase tracking-[0.25em]">
                Agenda Abierta | CDMX & EdoMéx
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            className="flex items-center justify-center gap-4 mb-6 opacity-60"
          >
            <div className="h-px w-16 bg-gradient-to-r from-transparent to-amber-500"></div>
            <Crown className="text-amber-500 w-4 h-4 drop-shadow-[0_0_10px_rgba(217,119,6,0.8)]" />
            <div className="h-px w-16 bg-gradient-to-l from-transparent to-amber-500"></div>
          </motion.div>

          <h1 className="flex flex-col items-center">
            <span className="sr-only">
              Revelación de género en CDMX y Estado de México:{" "}
            </span>
            <span className="block overflow-hidden pb-2">
              <motion.span
                variants={titleVariants}
                custom={0}
                initial="hidden"
                animate="visible"
                className="block text-[40px] sm:text-6xl md:text-[80px] lg:text-[100px] font-black text-white leading-[0.85] tracking-tighter uppercase drop-shadow-2xl"
              >
                La Sorpresa Perfecta
              </motion.span>
            </span>
            <span className="block overflow-hidden mt-2 pb-4">
              <motion.span
                variants={titleVariants}
                custom={0.2}
                initial="hidden"
                animate="visible"
                className="block text-[30px] sm:text-5xl md:text-[65px] lg:text-[85px] text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-amber-300 to-cyan-400 italic font-serif font-light tracking-tight drop-shadow-lg"
              >
                & Cero Estrés
              </motion.span>
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1.5 }}
            className="text-sm md:text-xl text-slate-400 max-w-2xl mx-auto mt-8 mb-12 font-light tracking-wide leading-relaxed"
          >
            Efectos especiales y pirotecnia fría. Nos coordinamos en secreto con
            tu médico;{" "}
            <strong className="text-white font-normal">
              nosotros armamos toda la magia en tu domicilio.
            </strong>
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.8 }}
            className="flex flex-col sm:flex-row justify-center gap-6 items-center w-full px-6 sm:px-0"
          >
            <a
              href={anclaExplorar}
              className="group relative w-full sm:w-auto px-10 py-5 bg-gradient-to-r from-cyan-600 to-rose-600 text-white rounded-full font-black text-xs uppercase tracking-[0.2em] overflow-hidden transition-all hover:scale-105 hover:shadow-[0_0_40px_rgba(6,182,212,0.4)]"
            >
              <div className="absolute inset-0 w-full h-full bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-[cubic-bezier(0.19,1,0.22,1)]"></div>
              <span className="relative z-10 flex items-center justify-center gap-3">
                Explorar Paquetes{" "}
                <ChevronDown className="group-hover:translate-y-1 transition-transform w-4 h-4" />
              </span>
            </a>

            <a
              href={whatsappLink(
                "Hola, quiero información para un montaje de revelación ✨"
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="group w-full sm:w-auto flex items-center justify-center gap-3 text-slate-300 font-bold text-xs uppercase tracking-[0.2em] bg-transparent border border-white/20 hover:border-cyan-400 hover:text-cyan-400 px-10 py-5 rounded-full transition-all duration-300"
            >
              <PhoneForwarded className="group-hover:scale-110 transition-transform w-5 h-5" />
              Cotizar por WhatsApp
            </a>
          </motion.div>
        </motion.div>
      </section>

      {/* 🌟 2. BANDA MAGNÉTICA INFINITA */}
      <div className="w-full bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-slate-300 py-4 overflow-hidden flex items-center relative z-20 font-black uppercase tracking-[0.2em] text-[10px] md:text-[11px] shadow-[0_0_30px_rgba(6,182,212,0.1)] border-y border-slate-800">
        <motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ repeat: Infinity, ease: "linear", duration: 25 }}
          className="flex whitespace-nowrap items-center will-change-transform"
        >
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center gap-16 px-8">
              <span className="text-cyan-400">Pirotecnia Fría (No Quema)</span>
              <span className="text-slate-700">✦</span>
              <span className="text-rose-400">Polvo Holi Biodegradable</span>
              <span className="text-slate-700">✦</span>
              <span>100% Sorpresa Garantizada</span>
              <span className="text-slate-700">✦</span>
              <span>Montajes VIP CDMX</span>
              <span className="text-slate-700">✦</span>
            </div>
          ))}
        </motion.div>
      </div>

      {/* 📖 3. STORYTELLING */}
      <section className="py-24 md:py-32 bg-[#020617] relative overflow-hidden">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 md:gap-24 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 1 }}
            >
              <span className="text-cyan-400 font-black tracking-[0.4em] uppercase text-[10px] mb-6 block">
                El Arte del Misterio
              </span>
              <h2 className="text-4xl md:text-6xl font-black text-white mb-8 leading-[1.1] tracking-tighter">
                MÁS QUE HUMO, <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 to-cyan-400 italic font-serif">
                  Creamos Emociones.
                </span>
              </h2>
              <p className="text-slate-400 text-base md:text-lg leading-relaxed font-light mb-10">
                En <strong>Revelación CDMX</strong>, sabemos que este momento no
                se puede repetir. No dejes tu anuncio en manos de un globo
                genérico. Utilizamos{" "}
                <strong>
                  equipo profesional, extintores calibrados y pirotecnia fría
                </strong>{" "}
                montada por técnicos expertos para garantizar fotos
                espectaculares.
              </p>
              <ul className="space-y-6 mb-10">
                {[
                  "Link encriptado para que tu médico suba el ultrasonido.",
                  "Efectos visuales 100% seguros para la familia y embarazadas.",
                  "Llegamos, montamos la magia y nos retiramos sin dejar rastro.",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-5 text-slate-300 group"
                  >
                    <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:border-amber-500/50 transition-colors duration-300">
                      <CheckCircle2 className="text-amber-500 w-4 h-4 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
                    </div>
                    <span className="font-light tracking-wide text-sm">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.5 }}
              className="relative h-[550px] md:h-[700px] rounded-[2rem] overflow-hidden border border-slate-800 shadow-[0_0_50px_rgba(6,182,212,0.1)] bg-black group"
            >
              <motion.img
                style={{ y: yImageInner }}
                src={HERO_IMAGE}
                alt="Montaje de revelación de género con humo de colores en CDMX"
                loading="lazy"
                className="absolute inset-0 w-full h-[130%] object-cover object-center group-hover:scale-105 transition-transform duration-[3s]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent opacity-90"></div>

              <div className="absolute bottom-8 left-8 bg-black/60 backdrop-blur-2xl border border-slate-700 p-6 rounded-3xl">
                <p className="text-3xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br from-cyan-400 to-rose-400 mb-1">
                  +500
                </p>
                <p className="text-[10px] md:text-xs text-slate-400 uppercase tracking-[0.2em] font-bold">
                  Sorpresas Exitosas CDMX
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 🧭 4. EXPLORA LA EXPERIENCIA */}
      <section className="bg-[#050b14] py-24 border-y border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-cyan-600/5 blur-[120px] rounded-full pointer-events-none"></div>
        <div className="container mx-auto px-6 max-w-7xl relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter">
              Explora la{" "}
              <span className="text-rose-400 italic font-serif font-light">
                Experiencia
              </span>
            </h2>
            <p className="text-slate-400 mt-4 text-sm md:text-base font-light">
              Descubre cómo llevamos la magia a otro nivel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Link
              href={addons.length > 0 ? "/#addons" : "/paquetes"}
              className="group relative h-[300px] rounded-[2rem] overflow-hidden bg-[#0a0f1e] border border-slate-800 hover:border-cyan-500/50 transition-all duration-500 flex flex-col justify-end p-8"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/50 to-transparent z-10"></div>
              <div className="absolute inset-0 opacity-40 group-hover:opacity-60 transition-all duration-500 bg-[url('https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=1000&auto=format&fit=crop')] bg-cover bg-center group-hover:scale-105"></div>
              <div className="relative z-20">
                <div className="w-12 h-12 rounded-full bg-cyan-500 text-black flex items-center justify-center mb-4 group-hover:-translate-y-2 transition-transform shadow-lg">
                  <Wand2 className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-2">
                  Personaliza tu Setup
                </h3>
                <p className="text-slate-300 text-sm font-light">
                  Agrega bengalas de humo, cañones de confeti o letras gigantes.
                </p>
              </div>
            </Link>

            <Link
              href="/#eventos-vip"
              className="group relative h-[300px] rounded-[2rem] overflow-hidden bg-[#0a0f1e] border border-slate-800 hover:border-rose-500/50 transition-all duration-500 flex flex-col justify-end p-8"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/50 to-transparent z-10"></div>
              <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-black group-hover:scale-105 transition-transform duration-500"></div>
              <div className="relative z-20">
                <div className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center mb-4 group-hover:-translate-y-2 transition-transform shadow-lg">
                  <Video className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-2">
                  Montajes VIP
                </h3>
                <p className="text-slate-300 text-sm font-light">
                  Espectáculos para jardines y eventos de más de 100 invitados.
                </p>
              </div>
            </Link>

            <Link
              href="/legal"
              className="group relative h-[300px] rounded-[2rem] overflow-hidden bg-[#0a0f1e] border border-slate-800 hover:border-amber-500/50 transition-all duration-500 flex flex-col justify-end p-8"
            >
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/50 to-transparent z-10"></div>
              <div className="absolute inset-0 bg-gradient-to-tr from-[#0a0f1e] to-[#020617] group-hover:scale-105 transition-transform duration-500"></div>
              <div className="relative z-20">
                <div className="w-12 h-12 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-500 flex items-center justify-center mb-4 group-hover:-translate-y-2 transition-transform shadow-lg backdrop-blur-md">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-2xl font-black text-white uppercase tracking-wider mb-2">
                  Seguridad Total
                </h3>
                <p className="text-slate-300 text-sm font-light">
                  Conoce nuestras políticas, materiales biodegradables y
                  pirotecnia en frío.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 👑 5. TRILOGÍA ESTRELLA (EFECTO SEÑUELO) */}
      {trilogiaEstrella.length > 0 && (
        <section
          id="coleccion-estrella"
          className="bg-[#020617] py-24 md:py-32 relative scroll-mt-20 border-b border-slate-800"
        >
          <div className="container mx-auto px-6 max-w-7xl">
            <div className="flex flex-col items-center text-center mb-16 md:mb-24">
              <span className="text-amber-500 font-black tracking-[0.4em] uppercase text-[10px] mb-4 flex items-center gap-2">
                <Star className="text-amber-500 w-4 h-4" /> Colección Insignia
              </span>
              <h2 className="sr-only">
                Mejores Paquetes de Revelación de Género para Eventos en CDMX
              </h2>
              <div
                className="text-4xl md:text-7xl font-black text-white leading-[0.9] tracking-tighter uppercase drop-shadow-lg"
                aria-hidden="true"
              >
                Selección{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-amber-600 italic font-serif font-light">
                  Estrella
                </span>
              </div>
              <p className="text-slate-400 font-light mt-6 max-w-xl mx-auto">
                Nuestros montajes más aclamados en CDMX. Efectos de alto impacto
                diseñados para fotos perfectas.
              </p>
              <div className="w-px h-16 bg-gradient-to-b from-amber-500 to-transparent mt-8"></div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 md:gap-14">
              {trilogiaEstrella.map((paquete, index) => (
                <motion.div
                  key={paquete._id}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{
                    duration: 0.8,
                    delay: index * 0.15,
                    ease: EASE_OUT_EXPO,
                  }}
                >
                  <PaqueteCard
                    paquete={paquete}
                    featured={index === destacadoIndex}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 🔥 6. CATÁLOGO COMPLETO */}
      <section
        id="catalogo"
        className="bg-[#050b14] py-24 relative scroll-mt-20 border-b border-slate-800"
      >
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="flex flex-col items-center text-center mb-16 md:mb-20">
            <h2 className="text-3xl md:text-5xl font-black text-slate-500 leading-[0.9] tracking-tighter uppercase">
              Todas las{" "}
              <span className="text-slate-400 italic font-serif font-light">
                Opciones
              </span>
            </h2>
          </div>

          {!hayPaquetes ? (
            <div className="text-center py-10 bg-[#0a0f1e]/80 backdrop-blur-xl border border-slate-800 rounded-[3rem]">
              <p className="text-sm text-slate-400 font-light">
                Estamos preparando nuestro catálogo. Escríbenos por WhatsApp
                para cotizar tu montaje.
              </p>
            </div>
          ) : soloPaquetes.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-10 md:gap-14">
              {soloPaquetes.map((paquete, index) => (
                <motion.div
                  key={paquete._id}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-50px" }}
                  transition={{ duration: 0.8, delay: index * 0.15 }}
                >
                  <PaqueteCard paquete={paquete} />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 bg-white/[0.02] border border-white/5 rounded-[3rem]">
              <p className="text-sm text-slate-500 font-light">
                Todos nuestros paquetes principales están en la selección
                estrella. 👆
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ✨ 7. ADD-ONS */}
      {addons.length > 0 && (
        <section
          id="addons"
          className="bg-[#020617] py-24 relative scroll-mt-20 border-b border-slate-800"
        >
          <div className="container mx-auto px-6 max-w-7xl">
            <div className="flex flex-col items-center text-center mb-16 md:mb-20">
              <span className="text-cyan-500 font-black tracking-[0.4em] uppercase text-[10px] mb-4 flex items-center gap-2">
                <Sparkles className="text-cyan-500 w-4 h-4" /> Personaliza tu
                Magia
              </span>
              <h2 className="text-3xl md:text-6xl font-black text-white leading-[0.9] tracking-tighter uppercase">
                Efectos{" "}
                <span className="text-cyan-400 italic font-serif font-light">
                  Adicionales
                </span>
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {addons.map((addon, index) => (
                <motion.div
                  key={addon._id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                >
                  <PaqueteCard paquete={addon} />
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 💎 8. EVENTOS MASIVOS & VIP */}
      <section
        id="eventos-vip"
        className="bg-[#020617] py-24 md:py-32 relative overflow-hidden scroll-mt-20 border-b border-slate-800"
      >
        <div className="absolute right-0 top-0 w-[800px] h-[800px] bg-rose-600/5 blur-[150px] pointer-events-none rounded-full translate-x-1/3 -translate-y-1/4"></div>
        <div className="container mx-auto px-6 relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16 md:gap-24 items-center max-w-7xl">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 1 }}
            className="lg:pr-12"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="h-px w-12 bg-cyan-500"></div>
              <span className="text-cyan-500 text-[10px] uppercase font-black tracking-[0.3em]">
                Eventos Masivos & VIP
              </span>
            </div>

            <h2 className="sr-only">
              Montajes de Pirotecnia para Baby Showers y Eventos Grandes
            </h2>

            <div
              className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter leading-[0.9]"
              aria-hidden="true"
            >
              EL CIELO <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-amber-300 to-cyan-400 italic font-serif font-light">
                Pintado de Color
              </span>
            </div>

            <p className="text-slate-400 text-base md:text-lg mb-8 leading-relaxed font-light">
              ¿Tienes un evento en un jardín monumental o asisten más de 100
              personas? Diseñamos{" "}
              <strong>espectáculos de pirotecnia de alto calibre</strong> y
              muros de humo sincronizados.
            </p>

            <ul className="space-y-4 mb-10">
              <li className="flex items-center gap-3 text-slate-300">
                <CheckCircle2 className="text-cyan-500 shrink-0 w-5 h-5" />
                <span className="text-sm font-light">
                  <strong>Disparos simultáneos</strong> con detonadores
                  inalámbricos.
                </span>
              </li>
              <li className="flex items-center gap-3 text-slate-300">
                <CheckCircle2 className="text-cyan-500 shrink-0 w-5 h-5" />
                <span className="text-sm font-light">
                  <strong>Máquinas de humo pesado</strong> para simular nubes en
                  el suelo.
                </span>
              </li>
              <li className="flex items-center gap-3 text-slate-300">
                <CheckCircle2 className="text-cyan-500 shrink-0 w-5 h-5" />
                <span className="text-sm font-light">
                  Coordinación directa con banqueteras y planeadores (Wedding
                  Planners).
                </span>
              </li>
            </ul>

            <a
              href={whatsappLink(
                "Hola, quiero cotizar un montaje VIP para un evento grande ✨"
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-4 bg-white text-black px-12 py-5 rounded-full font-black uppercase text-xs tracking-[0.2em] hover:bg-cyan-400 hover:scale-105 transition-all duration-500 shadow-[0_0_40px_rgba(255,255,255,0.2)]"
            >
              Cotizar Montaje VIP
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.2 }}
            className="relative rounded-[2.5rem] overflow-hidden shadow-[0_0_60px_rgba(226,29,72,0.1)] aspect-square md:aspect-[4/5] border border-slate-800 group"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={VIP_IMAGE}
              alt="Montaje VIP de pirotecnia fría para evento en CDMX"
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2s] ease-out"
            />
            <div className="absolute inset-0 bg-[#020617]/20 group-hover:bg-transparent transition-colors duration-1000"></div>
          </motion.div>
        </div>
      </section>

      {/* 📱 9. REDES SOCIALES (solo si hay URLs configuradas) */}
      {SOCIAL_LINKS.length > 0 && (
        <section className="bg-[#050b14] py-24 md:py-40 relative">
          <div className="container mx-auto px-6 max-w-7xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
            >
              <span className="text-rose-400 font-black tracking-[0.4em] uppercase text-[10px] mb-6 block">
                Comunidad
              </span>
              <h2 className="text-4xl md:text-7xl font-black text-white mb-20 tracking-tighter uppercase">
                Síguenos en{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-rose-400 italic font-serif font-light">
                  Redes
                </span>
              </h2>
            </motion.div>

            <div className="flex flex-wrap justify-center gap-6 md:gap-10">
              {SOCIAL_LINKS.map((social) => {
                const Icon = social.icon;
                return (
                  <motion.a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Síguenos en ${social.name}`}
                    whileHover={{ y: -15, scale: 1.05 }}
                    transition={{ type: "spring", stiffness: 300 }}
                    className="group relative flex flex-col items-center justify-center w-36 h-36 md:w-48 md:h-48 bg-gradient-to-b from-white/[0.02] to-transparent backdrop-blur-md rounded-[2.5rem] border border-slate-800 hover:border-cyan-500/50 shadow-2xl overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-cyan-500/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out"></div>
                    <Icon className="w-10 h-10 md:w-12 md:h-12 text-slate-500 group-hover:text-cyan-400 transition-colors duration-300 mb-5 relative z-10" />
                    <span className="text-white font-bold text-[10px] md:text-xs uppercase tracking-[0.2em] relative z-10">
                      {social.name}
                    </span>
                  </motion.a>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 📱 BOTÓN WHATSAPP FLOTANTE */}
      <motion.a
        href={whatsappLink("Hola, busco cotizar un montaje de revelación ✨")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className="fixed bottom-6 right-6 md:bottom-10 md:right-10 bg-gradient-to-br from-[#25D366] to-[#128C7E] text-white p-5 md:p-6 rounded-full shadow-[0_10px_40px_rgba(37,211,102,0.5)] z-50 flex items-center justify-center group overflow-hidden border border-white/20"
      >
        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
        <PhoneForwarded className="w-7 h-7 md:w-8 md:h-8 relative z-10" />
        <span className="absolute right-full mr-6 bg-[#020617] border border-slate-700 text-white text-[10px] font-black uppercase tracking-[0.2em] px-5 py-3 rounded-xl opacity-0 group-hover:opacity-100 translate-x-8 group-hover:translate-x-0 transition-all duration-500 pointer-events-none whitespace-nowrap shadow-2xl backdrop-blur-md">
          Chat Directo
        </span>
      </motion.a>

      <style>{`
        @keyframes shimmer { 100% { transform: translateX(100%); } }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: #020617; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 10px; }
        ::-webkit-scrollbar-thumb:hover { background: #06b6d4; }
      `}</style>
    </div>
  );
}