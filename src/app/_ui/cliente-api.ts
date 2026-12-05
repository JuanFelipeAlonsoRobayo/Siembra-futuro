/**
 * Cliente HTTP tipado de /api/v1 para la interfaz (IMP-07). Valida cada respuesta con los mismos
 * esquemas zod que usa el servidor (src/contratos), así un cambio de contrato rompe en compilación
 * o en la primera respuesta, no en silencio.
 */
import type { z } from 'zod';
import {
  Problema,
  RespuestaColegios,
  RespuestaEvaluacionGratuidad,
  RespuestaExplicacion,
  RespuestaLineaDeTiempo,
  RespuestaMunicipios,
  RespuestaProgramas,
  type ProblemaApi,
  type SolicitudEvaluacionGratuidad,
  type SolicitudExplicacion,
  type SolicitudLineaDeTiempo,
} from '@/contratos/api-v1';

export class ErrorApi extends Error {
  constructor(readonly problema: ProblemaApi) {
    super(problema.detail);
    this.name = 'ErrorApi';
  }
}

async function pedir<E extends z.ZodType>(
  url: string,
  esquema: E,
  init?: RequestInit,
): Promise<z.infer<E>> {
  let respuesta: Response;
  try {
    respuesta = await fetch(url, init);
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revise su conexión e intente de nuevo.');
  }
  const cuerpo: unknown = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    const problema = Problema.safeParse(cuerpo);
    if (problema.success) throw new ErrorApi(problema.data);
    throw new Error(`El servidor respondió ${respuesta.status}.`);
  }
  return esquema.parse(cuerpo);
}

const enviar = (cuerpo: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(cuerpo),
});

function consulta(parametros: Record<string, string | number | undefined>): string {
  const p = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== '') p.set(clave, String(valor));
  }
  const texto = p.toString();
  return texto ? `?${texto}` : '';
}

export const api = {
  /** Solo viajan fecha de nacimiento, sexo registrado y municipio: el alias se queda en el navegador. */
  lineaDeTiempo: (solicitud: SolicitudLineaDeTiempo) =>
    pedir('/api/v1/linea-de-tiempo', RespuestaLineaDeTiempo, enviar(solicitud)),
  municipios: (q: string) => pedir(`/api/v1/municipios${consulta({ q })}`, RespuestaMunicipios),
  colegios: (codigoDane: string, pagina: number, tamanoPagina = 10) =>
    pedir(
      `/api/v1/municipios/${codigoDane}/colegios${consulta({ pagina, tamanoPagina })}`,
      RespuestaColegios,
    ),
  programas: (
    codigoDane: string,
    filtros: { sector?: string; nivelFormacion?: string; modalidad?: string },
    pagina: number,
    tamanoPagina = 10,
  ) =>
    pedir(
      `/api/v1/municipios/${codigoDane}/programas${consulta({ ...filtros, pagina, tamanoPagina })}`,
      RespuestaProgramas,
    ),
  gratuidad: (solicitud: SolicitudEvaluacionGratuidad) =>
    pedir('/api/v1/gratuidad/evaluaciones', RespuestaEvaluacionGratuidad, enviar(solicitud)),
  explicar: (solicitud: SolicitudExplicacion) =>
    pedir('/api/v1/explicaciones', RespuestaExplicacion, enviar(solicitud)),
};

export function mensajeDeError(error: unknown): string {
  if (error instanceof ErrorApi) return error.problema.detail;
  if (error instanceof Error) return error.message;
  return 'Ocurrió un error inesperado.';
}
