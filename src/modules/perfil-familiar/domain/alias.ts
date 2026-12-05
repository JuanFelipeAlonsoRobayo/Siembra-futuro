import { err, ok, type Result } from '@/shared/kernel';

/**
 * VO `Alias` (ddd.md §4): etiqueta anónima de 2 a 40 caracteres, solo para el cliente.
 * El servidor nunca la recibe (ADR-002); la valida la interfaz antes de guardar en localStorage.
 */
export function validarAlias(valor: string): Result<string, string> {
  const alias = valor.trim();
  if (alias.length < 2 || alias.length > 40) {
    return err('El alias debe tener entre 2 y 40 caracteres.');
  }
  // Evita que se use un número de documento como alias (6 o más dígitos seguidos).
  if (/\d{6,}/.test(alias.replace(/[\s.-]/g, ''))) {
    return err('El alias no puede parecer un número de documento. Use un apodo.');
  }
  return ok(alias);
}
