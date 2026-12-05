import {
  type RespuestaEvaluacionGratuidad,
  SolicitudEvaluacionGratuidad,
} from '@/contratos/api-v1';
import { serviciosOfertaEducativa } from '@/modules/oferta-educativa';
import { leerCuerpo } from '@/shared/infrastructure/http/entrada';
import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** POST /api/v1/gratuidad/evaluaciones (RF-05). Las respuestas del padre no se guardan ni se registran. */
export const POST = manejadorApi('gratuidad', async (req, { requestId }) => {
  const solicitud = await leerCuerpo(req, SolicitudEvaluacionGratuidad);
  const e = await serviciosOfertaEducativa().evaluarGratuidad(solicitud, requestId);
  const respuesta: RespuestaEvaluacionGratuidad = {
    estado: e.estado,
    criteriosCumplidos: [...e.criteriosCumplidos],
    criteriosNoCumplidos: [...e.criteriosNoCumplidos],
    criteriosFaltantes: [...e.criteriosFaltantes],
    articulosAplicables: [...e.articulosAplicables],
    referenciaNormativa: e.referenciaNormativa,
    aviso: e.aviso,
    lineasInformativas: [...e.lineasInformativas],
  };
  return Response.json(respuesta);
});
