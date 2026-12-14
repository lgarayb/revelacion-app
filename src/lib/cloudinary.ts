/**
 * Helpers de URLs de Cloudinary.
 * No usan el SDK de Node, así que son seguros en Server y Client Components.
 */

export type MediaKind = "image" | "video";

export interface MediaLike {
  url?: string;
  publicId?: string;
  alt?: string;
  type?: MediaKind | string;
}

export interface CoverMedia {
  src: string;
  alt?: string;
  isVideo: boolean;
}

const UPLOAD_SEGMENT = "/upload/";
const VIDEO_EXT = /\.(mp4|mov|webm|m4v|avi|mkv)(\?.*)?$/i;
const FILE_EXT = /\.[a-z0-9]{2,5}$/i;

export function isCloudinaryUrl(url: string): boolean {
  return (
    url.startsWith("https://res.cloudinary.com/") && url.includes(UPLOAD_SEGMENT)
  );
}

export function isVideoMedia(media: MediaLike): boolean {
  if (media.type === "video") return true;
  const url = media.url || "";
  return url.includes("/video/upload/") || VIDEO_EXT.test(url);
}

/**
 * Inserta una transformación justo después de /upload/.
 * Ej: cldTransform(url, "f_auto,q_auto,w_800")
 */
export function cldTransform(url: string, transformation: string): string {
  if (!url || !transformation || !isCloudinaryUrl(url)) return url;
  const start = url.indexOf(UPLOAD_SEGMENT) + UPLOAD_SEGMENT.length;
  return `${url.slice(0, start)}${transformation}/${url.slice(start)}`;
}

/**
 * Genera un JPG (poster) a partir de un video de Cloudinary.
 */
export function cldVideoPoster(
  url: string,
  transformation = "so_1,q_auto,c_fill,w_800,h_500"
): string {
  if (!url || !isCloudinaryUrl(url)) return url;
  const transformed = cldTransform(url, transformation).split("?")[0];
  return FILE_EXT.test(transformed)
    ? transformed.replace(FILE_EXT, ".jpg")
    : `${transformed}.jpg`;
}

/**
 * Devuelve la portada optimizada (el primer elemento de media).
 * Si la portada es video, devuelve un poster JPG.
 */
export function getCoverMedia(
  media: MediaLike[] | undefined,
  size: { width: number; height: number } = { width: 800, height: 500 }
): CoverMedia | null {
  const first = media?.find(
    (m) => typeof m?.url === "string" && m.url.trim().length > 0
  );
  if (!first?.url) return null;

  const isVideo = isVideoMedia(first);
  const src = isVideo
    ? cldVideoPoster(
        first.url,
        `so_1,q_auto,c_fill,w_${size.width},h_${size.height}`
      )
    : cldTransform(
        first.url,
        `f_auto,q_auto,c_fill,g_auto,w_${size.width},h_${size.height}`
      );

  return { src, alt: first.alt, isVideo };
}