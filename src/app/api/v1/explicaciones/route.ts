import {
  EstadoGratuidad,
  EstadoTramite,
  type RespuestaExplicacion,
  SolicitudExplicacion,
} from '@/contratos/api-v1';
import {
  serviciosAsistenteNormativo,
  TEMA_GRATUIDAD,
  type ResultadoDeterminista,
} from '@/modules/asistente-normativo';
import { CATALOGO_TRAMITES } from '@/modules/normativa-tramites';
import { REFERENCIA_GRATUIDAD } from '@/modules/oferta-educativa';
import { ErrorDominio } from '@/shared/kernel';
import { leerCuerpo } from '@/shared/infrastructure/http/entrada';
import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Arma el resultado determinista a explicar a partir de los catálogos de los motores. */
function resultadoAExplicar(tema: string, estado: string): ResultadoDeterminista {
  if (tema === TEMA_GRATUIDAD) {
    const valido = EstadoGratuidad.safeParse(estado);
    if (!valido.success) {
      throw new ErrorDominio(
        'ESTADO_NO_CORRESPONDE',
        'El estado no corresponde a una evaluación de Gratuidad.',
      );
    }
    return {
      tema,
      nombreTema: 'Política de Gratuidad en la Matrícula',
      estado: valido.data,
      referenciaNormativa: REFERENCIA_GRATUIDAD,
    };
  }
  const regla = CATALOGO_TRAMITES.find((r) => r.codigo === tema);
  if (!regla)
    throw new ErrorDominio('TEMA_DESCONOCIDO', `No existe el trámite ${tema} en el catálogo.`);
  const valido = EstadoTramite.safeParse(estado);
  if (!valido.success) {
    throw new ErrorDominio('ESTADO_NO_CORRESPONDE', 'El estado no corresponde a un trámite.');
  }
  return {
    tema,
    nombreTema: regla.nombre,
    estado: valido.data,
    referenciaNormativa: regla.referenciaNormativa,
  };
}

/**
 * POST /api/v1/explicaciones (RF-06). Solo recibe el tema y el estado ya calculado por el motor:
 * ningún dato del perfil llega al asistente ni, por tanto, a Gemini.
 */
export const POST = manejadorApi('explicaciones', async (req, { requestId }) => {
  const { tema, estado } = await leerCuerpo(req, SolicitudExplicacion);
  const e = await serviciosAsistenteNormativo().explicar(
    resultadoAExplicar(tema, estado),
    requestId,
  );
  const respuesta: RespuestaExplicacion = { ...e };
  return Response.json(respuesta);
});
