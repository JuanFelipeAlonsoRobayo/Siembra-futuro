import { ConsultaMunicipios, type RespuestaMunicipios } from '@/contratos/api-v1';
import { serviciosPerfilFamiliar } from '@/modules/perfil-familiar';
import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** GET /api/v1/municipios?q= — autocompletado del formulario (RF-01). */
export const GET = manejadorApi('municipios', async (req) => {
  const { q } = ConsultaMunicipios.parse({ q: new URL(req.url).searchParams.get('q') ?? '' });
  const items = await serviciosPerfilFamiliar().buscarMunicipios(q);
  const respuesta: RespuestaMunicipios = { items: [...items] };
  return Response.json(respuesta);
});
