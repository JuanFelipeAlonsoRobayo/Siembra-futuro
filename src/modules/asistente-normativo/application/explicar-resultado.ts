import type { EventBus } from '@/shared/kernel';
import { FUENTES_POR_TEMA } from '../domain/corpus';
import type {
  ExplicacionNormativa,
  MotivoDegradacion,
  ResultadoDeterminista,
} from '../domain/explicacion';
import { citaEsLiteral } from '../domain/fragmentar';
import type { FragmentoRecuperado, GeneradorExplicacion, IndiceNormativo } from './puertos';

export interface DependenciasExplicar {
  readonly indice: IndiceNormativo;
  /** Ausente ⇒ modo extractivo (sin API key). */
  readonly generador?: GeneradorExplicacion;
  readonly timeoutMs: number;
  readonly eventos: EventBus;
  readonly ahora: () => string;
}

class TiempoAgotado extends Error {}

async function conTiempoLimite<T>(
  tarea: (senal: AbortSignal) => Promise<T>,
  ms: number,
): Promise<T> {
  const controlador = new AbortController();
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rechazar) => {
    temporizador = setTimeout(() => {
      controlador.abort();
      rechazar(new TiempoAgotado());
    }, ms);
  });
  try {
    return await Promise.race([tarea(controlador.signal), limite]);
  } catch (error) {
    // Al abortar, el SDK rechaza su propia promesa (AbortError), a veces antes que `limite`:
    // si el plazo venció, la causa es el tiempo, no una falla del generador.
    throw controlador.signal.aborted ? new TiempoAgotado() : error;
  } finally {
    clearTimeout(temporizador);
  }
}

/**
 * Categoría de una falla del generador para el evento de degradación (observabilidad). Solo el
 * tipo de error, nunca el mensaje ni la respuesta del modelo: `HTTP_429` (cuota), `HTTP_503`
 * (modelo saturado), `RESPUESTA_INVALIDA` (JSON o esquema inválido) o `OTRO`.
 */
export function causaDeFalla(error: unknown): string {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status === 'number' && Number.isInteger(status)) return `HTTP_${status}`;
  const nombre = (error as { name?: unknown } | null)?.name;
  if (nombre === 'ZodError' || error instanceof SyntaxError) return 'RESPUESTA_INVALIDA';
  return 'OTRO';
}

/** Fragmentos del artículo que fundamenta la regla, en orden; si no está, el mejor rankeado. */
function citaExtractiva(fragmentos: readonly FragmentoRecuperado[], articulo: string) {
  const delArticulo = fragmentos
    .filter((f) => f.articulo === articulo)
    .sort((a, b) => a.orden - b.orden);
  const elegidos = delArticulo.length > 0 ? delArticulo : fragmentos.slice(0, 1);
  return {
    citaLiteral: elegidos.map((f) => f.texto).join('\n'),
    articulo: elegidos[0]!.articulo ?? undefined,
    documento: elegidos[0]!.documento,
  };
}

/**
 * Caso de uso RF-06. Guardia determinista: el `estado` de la respuesta se copia del resultado del
 * motor y el objeto devuelto está congelado; ni el índice ni el generador pueden cambiarlo.
 * Si el generador falla, tarda más de `timeoutMs` o devuelve una cita que no aparece literalmente
 * en los fragmentos recuperados, se responde con la cita extractiva y `degradado: true`.
 */
export async function explicarResultado(
  resultado: ResultadoDeterminista,
  deps: DependenciasExplicar,
  requestId?: string,
): Promise<ExplicacionNormativa> {
  const base = {
    tema: resultado.tema,
    estado: resultado.estado,
    referenciaNormativa: resultado.referenciaNormativa,
  };
  const publicar = async (explicacion: ExplicacionNormativa, causa?: string) => {
    await deps.eventos.publicar({
      nombre: explicacion.degradado ? 'ExplicacionDegradada' : 'ExplicacionGenerada',
      version: 1,
      ocurridoEn: deps.ahora(),
      requestId,
      payload: {
        tema: explicacion.tema,
        modo: explicacion.modo,
        ...(explicacion.motivoDegradacion ? { motivo: explicacion.motivoDegradacion } : {}),
        ...(causa ? { causa } : {}),
      },
    });
    return Object.freeze(explicacion);
  };

  const fuente = FUENTES_POR_TEMA[resultado.tema];
  const fragmentos = fuente ? await deps.indice.recuperar(fuente) : [];
  if (!fuente || fragmentos.length === 0) {
    return publicar({
      ...base,
      modo: 'extractivo',
      degradado: true,
      motivoDegradacion: 'SIN_TEXTO_INDEXADO',
    });
  }

  const extractiva = {
    ...base,
    modo: 'extractivo' as const,
    ...citaExtractiva(fragmentos, fuente.articulo),
  };
  if (!deps.generador) return publicar({ ...extractiva, degradado: false });

  let motivo: MotivoDegradacion;
  let causa: string | undefined;
  try {
    const generador = deps.generador;
    const salida = await conTiempoLimite(
      (senal) =>
        generador.generar(
          {
            tema: resultado.tema,
            nombreTema: resultado.nombreTema,
            estado: resultado.estado,
            fragmentos: fragmentos.map(({ articulo, texto }) => ({ articulo, texto })),
          },
          senal,
        ),
      deps.timeoutMs,
    );
    if (citaEsLiteral(salida.citaLiteral, fragmentos)) {
      return publicar({
        ...extractiva,
        modo: generador.modo,
        resumenClaro: salida.resumenClaro,
        citaLiteral: salida.citaLiteral,
        degradado: false,
      });
    }
    motivo = 'CITA_NO_VERIFICADA';
  } catch (error) {
    motivo = error instanceof TiempoAgotado ? 'TIEMPO_AGOTADO' : 'GENERADOR_NO_DISPONIBLE';
    if (motivo === 'GENERADOR_NO_DISPONIBLE') causa = causaDeFalla(error);
  }
  return publicar({ ...extractiva, degradado: true, motivoDegradacion: motivo }, causa);
}
