import { normalizarCodigoDane } from '../domain/codigo-dane';
import type { CatalogoMunicipios, Municipio } from './puertos';

export const LIMITE_BUSQUEDA_MUNICIPIOS = 20;

/** Autocompletado de municipio para el formulario (RF-01). Texto vacío o muy corto ⇒ sin resultados. */
export async function buscarMunicipios(
  texto: string,
  catalogo: CatalogoMunicipios,
): Promise<readonly Municipio[]> {
  const consulta = texto.trim();
  const codigo = normalizarCodigoDane(consulta);
  if (codigo.ok) {
    const municipio = await catalogo.buscarPorCodigo(codigo.value);
    return municipio ? [municipio] : [];
  }
  if (consulta.length < 2) return [];
  return catalogo.buscarPorNombre(consulta, LIMITE_BUSQUEDA_MUNICIPIOS);
}
