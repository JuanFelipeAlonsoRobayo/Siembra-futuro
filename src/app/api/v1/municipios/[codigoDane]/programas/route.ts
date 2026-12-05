import { ConsultaProgramas, type RespuestaProgramas } from '@/contratos/api-v1';
import { serviciosOfertaEducativa } from '@/modules/oferta-educativa';
import { serviciosPerfilFamiliar } from '@/modules/perfil-familiar';
import { manejadorApi } from '@/shared/infrastructure/http/manejador-api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** GET /api/v1/municipios/{codigoDane}/programas?sector=&nivelFormacion=&modalidad= (RF-04). */
export const GET = manejadorApi<{ codigoDane: string }>('programas', async (req, _ctx, params) => {
  const consulta = new URL(req.url).searchParams;
  const leer = (clave: string) => consulta.get(clave) || undefined;
  const { pagina, tamanoPagina, ...filtros } = ConsultaProgramas.parse({
    pagina: leer('pagina'),
    tamanoPagina: leer('tamanoPagina'),
    sector: leer('sector'),
    nivelFormacion: leer('nivelFormacion'),
    modalidad: leer('modalidad'),
  });
  const municipio = await serviciosPerfilFamiliar().obtenerMunicipio(params.codigoDane);
  const r = await serviciosOfertaEducativa().consultarProgramas(municipio.codigoDane, filtros, {
    pagina,
    tamanoPagina,
  });
  const respuesta: RespuestaProgramas = {
    municipio,
    fuente: r.fuente,
    fechaCorteDatos: r.fuente?.fechaCorte ?? null,
    filtros: r.filtros,
    ...(r.aviso ? { aviso: r.aviso } : {}),
    ofertaLocal: { tieneUniversitarioPresencial: r.ofertaLocal.tieneUniversitarioPresencial },
    destacados: r.ofertaLocal.destacados
      ? {
          motivo: r.ofertaLocal.destacados.motivo,
          tecnicosYTecnologicos: [...r.ofertaLocal.destacados.tecnicosYTecnologicos],
          virtualesYDistancia: [...r.ofertaLocal.destacados.virtualesYDistancia],
        }
      : null,
    paginacion: { pagina: r.pagina, tamanoPagina: r.tamanoPagina, total: r.total },
    items: [...r.items],
  };
  return Response.json(respuesta);
});
