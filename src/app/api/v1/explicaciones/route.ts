import {
  type RespuestaExplicacion,
  SolicitudExplicacion,
  type SolicitudExplicacion as EntradaExplicacion,
} from '@/contratos/api-v1';
import {
  serviciosAsistenteNormativo,
  TEMA_GRATUIDAD,
  type ResultadoDeterminista,
} from '@/modules/asistente-normativo';
import { CATALOGO_TRAMITES, serviciosNormativaTramites } from '@/modules/normativa-tramites';
import { serviciosOfertaEducativa } from '@/modules/oferta-educativa';
import { serviciosPerfilFamiliar } from '@/modules/perfil-familiar';
import { ErrorDominio } from '@/shared/kernel';
import { leerCuerpo } from '@/shared/infrastructure/http/entrada';
import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Recalcula en el servidor el estado a explicar; el cliente nunca suministra `estado`. */
async function resultadoAExplicar(
  tema: string,
  contexto: EntradaExplicacion['contexto'],
  requestId: string,
): Promise<ResultadoDeterminista> {
  if (tema === TEMA_GRATUIDAD) {
    if (contexto.tipo !== 'GRATUIDAD') {
      throw new ErrorDominio('ESTADO_NO_CORRESPONDE', 'Gratuidad requiere su contexto de evaluación.');
    }
    const evaluacion = await serviciosOfertaEducativa().evaluarGratuidad(
      contexto.criterios,
      requestId,
    );
    return {
      tema,
      nombreTema: 'Política de Gratuidad en la Matrícula',
      estado: evaluacion.estado,
      referenciaNormativa: evaluacion.referenciaNormativa,
    };
  }

  const regla = CATALOGO_TRAMITES.find((tramite) => tramite.codigo === tema);
  if (!regla) throw new ErrorDominio('TEMA_DESCONOCIDO', `No existe el trámite ${tema} en el catálogo.`);
  if (contexto.tipo !== 'TRAMITE') {
    throw new ErrorDominio('ESTADO_NO_CORRESPONDE', 'El trámite requiere su perfil de cálculo.');
  }

  const perfil = await serviciosPerfilFamiliar().validarPerfil(contexto.perfil);
  const linea = await serviciosNormativaTramites().calcularLineaDeTiempo(perfil, requestId);
  const tramite = linea.items.find((item) => item.codigo === tema);
  if (!tramite) {
    throw new ErrorDominio('ESTADO_NO_CORRESPONDE', 'El trámite no aplica al perfil indicado.');
  }
  return {
    tema,
    nombreTema: regla.nombre,
    estado: tramite.estado,
    referenciaNormativa: regla.referenciaNormativa,
  };
}

/**
 * POST /api/v1/explicaciones (RF-06). Recalcula el estado usando el motor; solo el resultado
 * determinista (tema, estado y referencia) se envía al asistente, nunca el contexto del perfil.
 */
export const POST = manejadorApi('explicaciones', async (req, { requestId }) => {
  const solicitud = await leerCuerpo(req, SolicitudExplicacion);
  const resultado = await resultadoAExplicar(solicitud.tema, solicitud.contexto, requestId);
  const explicacion = await serviciosAsistenteNormativo().explicar(resultado, requestId);
  const respuesta: RespuestaExplicacion = { ...explicacion };
  return Response.json(respuesta);
});
