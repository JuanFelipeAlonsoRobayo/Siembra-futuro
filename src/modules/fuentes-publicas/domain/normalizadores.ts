/**
 * Anti-Corruption Layer (ADR-002, ADR-007): traduce los códigos y textos de los portales oficiales
 * (ICFES en datos.gov.co, MEN/SNIES) al lenguaje ubicuo de OfertaEducativaYBecas.
 * Funciones puras: devuelven `null` cuando un valor no se puede traducir con certeza, y el ETL
 * descarta (y cuenta) esa fila en lugar de adivinar.
 */
export type Sector = 'OFICIAL' | 'PRIVADO';
export type NivelFormacion = 'TECNICO' | 'TECNOLOGICO' | 'UNIVERSITARIO';
export type Modalidad = 'PRESENCIAL' | 'VIRTUAL' | 'DISTANCIA';

/** Código DIVIPOLA municipal a 5 dígitos con cero inicial ("5001" → "05001"). */
export function normalizarCodigoMunicipio(valor: string | null | undefined): string | null {
  const limpio = (valor ?? '').trim();
  if (!/^\d{4,5}$/.test(limpio)) return null;
  return limpio.padStart(5, '0');
}

/** ICFES `cole_naturaleza`: "OFICIAL" | "NO OFICIAL". */
export function normalizarNaturalezaIcfes(valor: string | null | undefined): Sector | null {
  const limpio = (valor ?? '').trim().toUpperCase();
  if (limpio === 'OFICIAL') return 'OFICIAL';
  if (limpio === 'NO OFICIAL') return 'PRIVADO';
  return null;
}

/**
 * Codificación SNIES (verificada contra las etiquetas del dataset MEN `2p93-tnnf`, que publica
 * código y nombre en la misma fila; ver data/seed/FUENTES.md).
 */
const SECTOR_SNIES: Readonly<Record<string, Sector>> = { '1': 'OFICIAL', '2': 'PRIVADO' };
const NIVEL_SNIES: Readonly<Record<string, NivelFormacion>> = {
  '4': 'TECNICO', // Formación técnica profesional
  '5': 'TECNOLOGICO', // Tecnológica
  '6': 'UNIVERSITARIO', // Universitaria
};
const METODOLOGIA_SNIES: Readonly<Record<string, Modalidad>> = {
  '1': 'PRESENCIAL',
  '2': 'DISTANCIA', // "A distancia"
  '3': 'VIRTUAL',
};

const traducir = <T>(tabla: Readonly<Record<string, T>>, valor: string | null | undefined) =>
  tabla[(valor ?? '').trim()] ?? null;

export const normalizarSectorSnies = (valor: string | null | undefined) =>
  traducir(SECTOR_SNIES, valor);
/** Solo pregrado: especializaciones, maestrías y doctorados devuelven `null`. */
export const normalizarNivelSnies = (valor: string | null | undefined) =>
  traducir(NIVEL_SNIES, valor);
/** Las metodologías combinadas o sin etiqueta verificada (4, 5, 7, 9…) devuelven `null`. */
export const normalizarMetodologiaSnies = (valor: string | null | undefined) =>
  traducir(METODOLOGIA_SNIES, valor);

/** Puntaje global Saber 11 (0–500) redondeado a 2 decimales; fuera de rango ⇒ `null`. */
export function normalizarPuntaje(valor: string | number | null | undefined): number | null {
  const numero = typeof valor === 'number' ? valor : Number.parseFloat((valor ?? '').trim());
  if (!Number.isFinite(numero) || numero < 0 || numero > 500) return null;
  return Math.round(numero * 100) / 100;
}

/** Texto de nombres: espacios colapsados y recortados ("COLEGIO  ADVENTISTA" → "COLEGIO ADVENTISTA"). */
export function normalizarTexto(valor: string | null | undefined): string | null {
  const limpio = (valor ?? '').replace(/\s+/g, ' ').trim();
  return limpio.length > 0 ? limpio : null;
}
