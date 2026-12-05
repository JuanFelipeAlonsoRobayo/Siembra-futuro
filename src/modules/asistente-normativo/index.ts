/**
 * API pública del módulo `asistente-normativo` (RF-06): ÚNICO módulo que usa IA.
 * Otros módulos, src/app y los scripts solo pueden importar desde este archivo (ARQ-01).
 */
import { obtenerConfiguracion } from '@/config/env';
import { obtenerDb } from '@/shared/infrastructure/db';
import { obtenerEventBus } from '@/shared/infrastructure/eventos';
import { explicarResultado } from './application/explicar-resultado';
import type { GeneradorExplicacion, IndiceNormativo } from './application/puertos';
import type { ResultadoDeterminista } from './domain/explicacion';
import { GeneradorConCache } from './infrastructure/generador-con-cache';
import { GeneradorFake } from './infrastructure/generador-fake';
import { GeneradorGemini } from './infrastructure/generador-gemini';
import { IndiceNormativoDrizzle } from './infrastructure/indice-normativo-drizzle';

export type * from './domain/explicacion';
export type { DocumentoNormativoOficial, FuenteDeTema } from './domain/corpus';
export type { Fragmento } from './domain/fragmentar';
export type {
  EntradaGenerador,
  FragmentoRecuperado,
  GeneradorExplicacion,
  IndiceNormativo,
  SalidaGenerador,
} from './application/puertos';
export { DOCUMENTOS_NORMATIVOS, FUENTES_POR_TEMA, TEMA_GRATUIDAD } from './domain/corpus';
export { citaEsLiteral, fragmentarPorArticulos } from './domain/fragmentar';
export { explicarResultado };
export { GeneradorConCache, GeneradorFake };

/** Una sola instancia por proceso: la caché de explicaciones debe sobrevivir entre peticiones. */
let generadorGeminiCompartido: GeneradorExplicacion | undefined;

function generadorConfigurado(): GeneradorExplicacion | undefined {
  const config = obtenerConfiguracion();
  if (config.modoExplicador === 'fake') return new GeneradorFake();
  if (config.modoExplicador === 'gemini' && config.gemini.apiKey && config.gemini.modelo) {
    generadorGeminiCompartido ??= new GeneradorConCache(
      new GeneradorGemini(config.gemini.apiKey, config.gemini.modelo),
    );
    return generadorGeminiCompartido;
  }
  return undefined; // extractivo
}

/** Servicios del módulo (raíz de composición). Las dependencias se pueden reemplazar en pruebas. */
export function serviciosAsistenteNormativo(
  opciones: {
    indice?: IndiceNormativo;
    generador?: GeneradorExplicacion | null;
    timeoutMs?: number;
  } = {},
) {
  const indice = opciones.indice ?? new IndiceNormativoDrizzle(obtenerDb());
  const generador =
    opciones.generador === null ? undefined : (opciones.generador ?? generadorConfigurado());
  const timeoutMs = opciones.timeoutMs ?? obtenerConfiguracion().ragTimeoutMs;
  const eventos = obtenerEventBus();
  return {
    modo: generador?.modo ?? 'extractivo',
    explicar: (resultado: ResultadoDeterminista, requestId?: string) =>
      explicarResultado(
        resultado,
        { indice, generador, timeoutMs, eventos, ahora: () => new Date().toISOString() },
        requestId,
      ),
  };
}
