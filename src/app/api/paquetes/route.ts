import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/mongodb";
import Package from "@/models/Package";

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_MEDIA = 20;

interface MediaInput {
  url: string;
  publicId?: string;
  alt?: string;
  type: "image" | "video";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getRole(session: Session | null): string | undefined {
  return (session?.user as { role?: string } | undefined)?.role;
}

function toOptionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toOptionalString(value: unknown, max?: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return max ? trimmed.slice(0, max) : trimmed;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isAllowedMediaUrl(url: string): boolean {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  return cloudName
    ? url.startsWith(`https://res.cloudinary.com/${cloudName}/`)
    : url.startsWith("https://res.cloudinary.com/");
}

function parseMedia(raw: unknown): { media: MediaInput[]; rejected: number } {
  if (!Array.isArray(raw)) return { media: [], rejected: 0 };

  const media: MediaInput[] = [];
  let rejected = 0;

  for (const item of raw.slice(0, MAX_MEDIA)) {
    const url =
      typeof item === "string"
        ? item.trim()
        : isRecord(item) && typeof item.url === "string"
          ? item.url.trim()
          : "";

    if (!url) continue;

    if (!isAllowedMediaUrl(url)) {
      rejected += 1;
      continue;
    }

    if (isRecord(item)) {
      media.push({
        url,
        publicId: toOptionalString(item.publicId),
        alt: toOptionalString(item.alt, 160),
        type: item.type === "video" ? "video" : "image",
      });
    } else {
      media.push({
        url,
        type: url.includes("/video/upload/") ? "video" : "image",
      });
    }
  }

  return { media, rejected };
}

function parseHighlights(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((h) => String(h).trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    return raw
      .split("\n")
      .map((h) => h.trim())
      .filter(Boolean);
  }
  return [];
}

function badRequest(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status });
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const wantsAll = searchParams.get("all") === "true";
    const featuredOnly = searchParams.get("featured") === "true";
    const category = searchParams.get("category")?.trim();

    // Solo un ADMIN puede ver paquetes inactivos
    let includeInactive = false;
    if (wantsAll) {
      const session = await getServerSession(authOptions);
      includeInactive = getRole(session) === "ADMIN";
    }

    const filter: { isActive?: boolean; featured?: boolean; category?: string } =
      {};

    if (!includeInactive) filter.isActive = true;
    if (featuredOnly) filter.featured = true;
    if (category && category !== "all") filter.category = category;

    await dbConnect();

    const paquetes = await Package.find(filter)
      .sort({ featured: -1, createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, data: paquetes }, { status: 200 });
  } catch (error) {
    console.error("GET /api/paquetes error:", error);
    return NextResponse.json(
      { success: false, error: "Error al obtener paquetes" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return badRequest("Debes iniciar sesión", 401);
  }

  if (getRole(session) !== "ADMIN") {
    return badRequest("No autorizado para crear paquetes", 403);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("JSON inválido");
  }

  if (!isRecord(body)) {
    return badRequest("Cuerpo de la petición inválido");
  }

  try {
    const name = toOptionalString(body.name, 90);
    if (!name) return badRequest("El nombre del paquete es obligatorio");

    const basePrice = toOptionalNumber(body.basePrice);
    if (basePrice === undefined || basePrice <= 0) {
      return badRequest("Ingresa un precio base válido mayor a 0");
    }

    const depositPrice = toOptionalNumber(body.depositPrice);
    if (
      depositPrice !== undefined &&
      (depositPrice < 0 || depositPrice > basePrice)
    ) {
      return badRequest("El anticipo debe estar entre 0 y el precio base");
    }

    const slug = slugify(toOptionalString(body.slug) || name);
    if (!SLUG_REGEX.test(slug)) {
      return badRequest("El slug no es válido");
    }

    const { media, rejected } = parseMedia(body.media);
    if (rejected > 0) {
      return badRequest(
        `${rejected} archivo(s) no provienen de tu cuenta de Cloudinary`
      );
    }

    const rawSeo = isRecord(body.seo) ? body.seo : {};
    const seoH1 = toOptionalString(rawSeo.h1, 90) || name;
    const seoH2 = toOptionalString(rawSeo.h2, 220);
    const seoDescription =
      toOptionalString(body.seoDescription, 165) ||
      toOptionalString(rawSeo.metaDescription, 165);

    const payload = {
      name,
      slug,
      category: toOptionalString(body.category, 80) || "Eventos",
      basePrice,
      depositPrice,
      durationHours: toOptionalNumber(body.durationHours),
      maxGuests: toOptionalNumber(body.maxGuests),
      shortDescription: toOptionalString(body.shortDescription, 220) || seoH2,
      description: toOptionalString(body.description) || "",
      highlights: parseHighlights(body.highlights),
      media,
      seo: {
        h1: seoH1,
        h2: seoH2,
        metaDescription: seoDescription,
      },
      seoTitle: toOptionalString(body.seoTitle, 70),
      seoDescription,
      featured: Boolean(body.featured),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    };

    await dbConnect();
    const nuevoPaquete = await Package.create(payload);

    // Refresca al instante las páginas públicas cacheadas (ISR)
    revalidatePath("/");
    revalidatePath("/paquetes");
    revalidatePath(`/paquetes/${slug}`);

    return NextResponse.json(
      { success: true, data: nuevoPaquete },
      { status: 201 }
    );
  } catch (error) {
    const err = error as {
      code?: number;
      name?: string;
      errors?: Record<string, { message?: string }>;
    };

    if (err?.code === 11000) {
      return badRequest("Ese slug ya existe. Elige uno diferente.", 409);
    }

    if (err?.name === "ValidationError" && err.errors) {
      const messages = Object.values(err.errors)
        .map((e) => e.message)
        .filter(Boolean)
        .join(". ");
      return badRequest(messages || "Datos inválidos");
    }

    console.error("POST /api/paquetes error:", error);
    return badRequest("Error interno al crear el paquete", 500);
  }
}