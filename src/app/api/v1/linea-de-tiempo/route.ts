import { type RespuestaLineaDeTiempo, SolicitudLineaDeTiempo } from '@/contratos/api-v1';
import { serviciosNormativaTramites } from '@/modules/normativa-tramites';
import { bloquesPorEdad } from '@/modules/oferta-educativa';
import { serviciosPerfilFamiliar } from '@/modules/perfil-familiar';
import { leerCuerpo } from '@/shared/infrastructure/http/entrada';
import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/v1/linea-de-tiempo (RF-01, RF-02). Adaptador HTTP: solo valida, orquesta los módulos
 * por su API pública y serializa. Las reglas viven en los módulos.
 */
export const POST = manejadorApi('linea-de-tiempo', async (req, { requestId }) => {
  const solicitud = await leerCuerpo(req, SolicitudLineaDeTiempo);
  const perfil = await serviciosPerfilFamiliar().validarPerfil(solicitud);
  const tramites = await serviciosNormativaTramites().calcularLineaDeTiempo(perfil, requestId);

  const respuesta: RespuestaLineaDeTiempo = {
    perfil: {
      edadAnios: perfil.edadAnios,
      edadDias: perfil.edadDias,
      fechaReferencia: perfil.fechaReferencia,
      municipio: perfil.municipio,
    },
    tramites: { ...tramites, items: [...tramites.items], resumen: { ...tramites.resumen } },
    bloques: bloquesPorEdad(perfil.edadAnios),
  };
  return Response.json(respuesta);
});
