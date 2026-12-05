import { err, ok, type Result } from '@/shared/kernel';
import type { ErrorCampoPerfil } from './errores-perfil';

/**
 * ACL DIVIPOLA (ADR-002): acepta 4 o 5 dígitos y normaliza a 5 con cero inicial ("5001" → "05001").
 * La existencia del municipio la verifica la capa de aplicación contra el catálogo.
 */
export function normalizarCodigoDane(valor: string): Result<string, ErrorCampoPerfil> {
  const limpio = valor.trim();
  if (!/^\d{4,5}$/.test(limpio)) {
    return err({
      campo: 'codigoDane',
      codigo: 'CODIGO_DANE_FORMATO_INVALIDO',
      mensaje: 'El código DANE del municipio debe tener 4 o 5 dígitos.',
    });
  }
  return ok(limpio.padStart(5, '0'));
}
