import type { Modalidad, NivelFormacion, ProgramaSuperior, Sector } from './tipos';

export interface FiltrosProgramas {
  readonly sector?: Sector;
  readonly nivelFormacion?: NivelFormacion;
  readonly modalidad?: Modalidad;
}

/** Orden determinista: institución, programa y código SNIES. */
export function ordenarProgramas(programas: readonly ProgramaSuperior[]): ProgramaSuperior[] {
  return [...programas].sort(
    (a, b) =>
      a.institucion.localeCompare(b.institucion, 'es') ||
      a.nombrePrograma.localeCompare(b.nombrePrograma, 'es') ||
      a.codigoSnies.localeCompare(b.codigoSnies),
  );
}

/** Filtros de RF-04 (sector, nivel de formación y modalidad); un filtro ausente no restringe. */
export function filtrarProgramas(
  programas: readonly ProgramaSuperior[],
  filtros: FiltrosProgramas,
): ProgramaSuperior[] {
  return programas.filter(
    (p) =>
      (!filtros.sector || p.sector === filtros.sector) &&
      (!filtros.nivelFormacion || p.nivelFormacion === filtros.nivelFormacion) &&
      (!filtros.modalidad || p.modalidad === filtros.modalidad),
  );
}

export interface OfertaDestacada {
  readonly motivo: string;
  readonly tecnicosYTecnologicos: readonly ProgramaSuperior[];
  readonly virtualesYDistancia: readonly ProgramaSuperior[];
}

export interface OfertaLocal {
  readonly tieneUniversitarioPresencial: boolean;
  /** Solo si no hay programas UNIVERSITARIO + PRESENCIAL en el municipio (regla de RF-04). */
  readonly destacados: OfertaDestacada | null;
}

/**
 * Regla de RF-04: si el municipio no tiene programas universitarios presenciales, se destacan los
 * técnicos/tecnológicos locales y los programas virtuales o a distancia. Se evalúa sobre toda la
 * oferta del municipio, no sobre el resultado filtrado.
 */
export function evaluarOfertaLocal(programas: readonly ProgramaSuperior[]): OfertaLocal {
  const tieneUniversitarioPresencial = programas.some(
    (p) => p.nivelFormacion === 'UNIVERSITARIO' && p.modalidad === 'PRESENCIAL',
  );
  if (tieneUniversitarioPresencial || programas.length === 0) {
    return { tieneUniversitarioPresencial, destacados: null };
  }
  const ordenados = ordenarProgramas(programas);
  return {
    tieneUniversitarioPresencial,
    destacados: {
      motivo:
        'El municipio no tiene programas universitarios presenciales: se destacan la oferta técnica y tecnológica y los programas virtuales o a distancia.',
      tecnicosYTecnologicos: ordenados.filter(
        (p) => p.nivelFormacion === 'TECNICO' || p.nivelFormacion === 'TECNOLOGICO',
      ),
      virtualesYDistancia: ordenados.filter(
        (p) => p.modalidad === 'VIRTUAL' || p.modalidad === 'DISTANCIA',
      ),
    },
  };
}
