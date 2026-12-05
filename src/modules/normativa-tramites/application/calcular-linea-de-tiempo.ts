import type { EventBus } from '@/shared/kernel';
import { CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES } from '../domain/catalogo-tramites';
import { generarLineaDeTiempo } from '../domain/motor-tramites';
import type { EdadYSexo, LineaDeTiempoTramites } from '../domain/tipos';

export interface DependenciasLineaDeTiempo {
  readonly eventos: EventBus;
  readonly ahora: () => string;
}

/** Caso de uso RF-02. Emite `LineaDeTiempoCalculada` (DIS-03) sin datos del perfil. */
export async function calcularLineaDeTiempo(
  edad: EdadYSexo,
  deps: DependenciasLineaDeTiempo,
  requestId?: string,
): Promise<LineaDeTiempoTramites> {
  const linea = generarLineaDeTiempo(edad, CATALOGO_TRAMITES, VERSION_CATALOGO_TRAMITES);
  await deps.eventos.publicar({
    nombre: 'LineaDeTiempoCalculada',
    version: 1,
    ocurridoEn: deps.ahora(),
    requestId,
    payload: {
      edadAnios: edad.edadAnios,
      versionCatalogo: linea.versionCatalogo,
      conteoPorEstado: linea.resumen,
    },
  });
  return linea;
}
