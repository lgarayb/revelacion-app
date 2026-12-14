/**
 * Opciones de resultado. Archivo sin dependencias de servidor:
 * lo pueden importar componentes cliente.
 */
export const MEDICAL_RESULTS = [
  "nino",
  "nina",
  "gemelos_ninos",
  "gemelas_ninas",
  "gemelos_mixtos",
] as const;

export type MedicalResult = (typeof MEDICAL_RESULTS)[number];

export const MEDICAL_RESULT_LABELS: Record<MedicalResult, string> = {
  nino: "Niño",
  nina: "Niña",
  gemelos_ninos: "Gemelos: dos niños",
  gemelas_ninas: "Gemelas: dos niñas",
  gemelos_mixtos: "Gemelos: niño y niña",
};

export function isMedicalResult(value: unknown): value is MedicalResult {
  return (
    typeof value === "string" &&
    (MEDICAL_RESULTS as readonly string[]).includes(value)
  );
}

/** Formato de los tokens generados (32 bytes en base64url = 43 caracteres) */
export const TOKEN_REGEX = /^[A-Za-z0-9_-]{43}$/;

/** Colores a cargar por resultado (lo que ve la cuadrilla) */
export const MEDICAL_RESULT_COLORS: Record<
  MedicalResult,
  { colors: ("AZUL" | "ROSA")[]; headline: string }
> = {
  nino: { colors: ["AZUL"], headline: "AZUL" },
  nina: { colors: ["ROSA"], headline: "ROSA" },
  gemelos_ninos: { colors: ["AZUL", "AZUL"], headline: "AZUL + AZUL" },
  gemelas_ninas: { colors: ["ROSA", "ROSA"], headline: "ROSA + ROSA" },
  gemelos_mixtos: { colors: ["AZUL", "ROSA"], headline: "AZUL + ROSA" },
};