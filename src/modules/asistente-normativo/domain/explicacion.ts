/**
 * VO ExplicacionNormativa (ddd.md §3) e invariante de RF-06: el estado lo decide el motor
 * determinista y viaja intacto; la capa de IA solo agrega texto explicativo.
 */
export type EstadoDeterminista =
  'VENCIDO' | 'ACTUAL' | 'FUTURO' | 'ELEGIBLE' | 'NO_ELEGIBLE' | 'REQUIERE_VERIFICACION';

export type ModoExplicacion = 'gemini' | 'extractivo' | 'fake';

export type MotivoDegradacion =
  'SIN_TEXTO_INDEXADO' | 'TIEMPO_AGOTADO' | 'GENERADOR_NO_DISPONIBLE' | 'CITA_NO_VERIFICADA';

export interface ReferenciaNormativaExplicada {
  readonly entidad: string;
  readonly norma: string;
  readonly urlOficial: string;
  readonly fechaVerificacion: string;
  readonly metodoVerificacion: 'HTTP_200' | 'INDICE_BUSCADOR';
}

/** Resultado determinista ya calculado que se quiere explicar (lo único que llega al asistente). */
export interface ResultadoDeterminista {
  readonly tema: string;
  readonly nombreTema: string;
  readonly estado: EstadoDeterminista;
  readonly referenciaNormativa: ReferenciaNormativaExplicada;
}

export interface ExplicacionNormativa {
  readonly tema: string;
  /** Copia del estado del motor: `decisionDeterministaInmutable`. */
  readonly estado: EstadoDeterminista;
  readonly modo: ModoExplicacion;
  readonly resumenClaro?: string;
  readonly citaLiteral?: string;
  readonly articulo?: string;
  readonly documento?: {
    readonly titulo: string;
    readonly norma: string;
    readonly urlOficial: string;
  };
  readonly referenciaNormativa: ReferenciaNormativaExplicada;
  readonly degradado: boolean;
  readonly motivoDegradacion?: MotivoDegradacion;
}
