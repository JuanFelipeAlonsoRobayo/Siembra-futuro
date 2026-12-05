import { ConsultaPaginada, type RespuestaColegios } from '@/contratos/api-v1';
import { serviciosOfertaEducativa } from '@/modules/oferta-educativa';
import { serviciosPerfilFamiliar } from '@/modules/perfil-familiar';
import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** GET /api/v1/municipios/{codigoDane}/colegios?pagina=&tamanoPagina= (RF-03). */
export const GET = manejadorApi<{ codigoDane: string }>('colegios', async (req, _ctx, params) => {
  const consulta = new URL(req.url).searchParams;
  const paginacion = ConsultaPaginada.parse({
    pagina: consulta.get('pagina') ?? undefined,
    tamanoPagina: consulta.get('tamanoPagina') ?? undefined,
  });
  const municipio = await serviciosPerfilFamiliar().obtenerMunicipio(params.codigoDane);
  const r = await serviciosOfertaEducativa().consultarColegios(municipio.codigoDane, paginacion);
  const respuesta: RespuestaColegios = {
    municipio,
    fuente: r.fuente,
    fechaCorteDatos: r.fuente?.fechaCorte ?? null,
    usaRespaldo: r.usaRespaldo,
    ...(r.aviso ? { aviso: r.aviso } : {}),
    paginacion: { pagina: r.pagina, tamanoPagina: r.tamanoPagina, total: r.total },
    items: [...r.items],
  };
  return Response.json(respuesta);
});
