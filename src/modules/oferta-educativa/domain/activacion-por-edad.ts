/**
 * Activación de los bloques de OfertaEducativaYBecas según la edad (RF-03, RF-04, flujo-timeline.mmd).
 *   Colegios Saber 11: 3 a 17 años.
 *   Educación superior, Gratuidad e ICETEX: desde los 15 años; antes se marca como etapa futura.
 */
export const EDAD_MIN_COLEGIOS = 3;
export const EDAD_MAX_COLEGIOS = 17;
export const EDAD_MIN_EDUCACION_SUPERIOR = 15;

export type EstadoBloque = 'ACTIVO' | 'FUERA_DE_RANGO' | 'ETAPA_FUTURA';

export interface BloqueEducativo {
  readonly estado: EstadoBloque;
  readonly aviso?: string;
}

export interface BloquesEducativos {
  readonly colegios: BloqueEducativo;
  readonly educacionSuperior: BloqueEducativo;
}

export function bloquesPorEdad(edadAnios: number): BloquesEducativos {
  const colegios: BloqueEducativo =
    edadAnios >= EDAD_MIN_COLEGIOS && edadAnios <= EDAD_MAX_COLEGIOS
      ? { estado: 'ACTIVO' }
      : {
          estado: edadAnios < EDAD_MIN_COLEGIOS ? 'ETAPA_FUTURA' : 'FUERA_DE_RANGO',
          aviso: `La consulta escolar aplica de ${EDAD_MIN_COLEGIOS} a ${EDAD_MAX_COLEGIOS} años.`,
        };
  const educacionSuperior: BloqueEducativo =
    edadAnios >= EDAD_MIN_EDUCACION_SUPERIOR
      ? { estado: 'ACTIVO' }
      : {
          estado: 'ETAPA_FUTURA',
          aviso: `La oferta de educación superior y la evaluación de Gratuidad aplican desde los ${EDAD_MIN_EDUCACION_SUPERIOR} años.`,
        };
  return Object.freeze({ colegios, educacionSuperior });
}
