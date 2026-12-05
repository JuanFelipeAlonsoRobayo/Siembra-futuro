import { ErrorDominio } from '@/shared/kernel';
import { normalizarCodigoDane } from '../domain/codigo-dane';
import type { CatalogoMunicipios, Municipio } from './puertos';

/**
 * Resuelve un municipio por código DANE (4 o 5 dígitos) para las consultas educativas (RF-03, RF-04).
 * Formato inválido ⇒ 400 `CODIGO_DANE_FORMATO_INVALIDO`; inexistente ⇒ 404 `MUNICIPIO_INEXISTENTE`.
 */
export async function obtenerMunicipio(
  codigoDane: string,
  catalogo: CatalogoMunicipios,
): Promise<Municipio> {
  const codigo = normalizarCodigoDane(codigoDane);
  if (!codigo.ok) {
    throw new ErrorDominio(codigo.error.codigo, codigo.error.mensaje, 'VALIDACION', {
      errores: [codigo.error],
    });
  }
  const municipio = await catalogo.buscarPorCodigo(codigo.value);
  if (!municipio) {
    throw new ErrorDominio(
      'MUNICIPIO_INEXISTENTE',
      `El código DANE ${codigo.value} no corresponde a un municipio del catálogo DIVIPOLA.`,
      'NO_ENCONTRADO',
    );
  }
  return municipio;
}
