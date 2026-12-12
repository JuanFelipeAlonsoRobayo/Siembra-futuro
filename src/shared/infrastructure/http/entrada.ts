import { z } from 'zod';
import { ErrorDominio } from '@/shared/kernel';
import { ErrorContenidoNoSoportado } from './problema';

/** Tamaño máximo del cuerpo JSON (las solicitudes legítimas pesan unos cientos de bytes). */
export const MAX_BYTES_CUERPO = 4096;

/**
 * Lee y valida un cuerpo JSON (IMP-02, NFR-05):
 *  - tipo de contenido distinto de JSON ⇒ 415; JSON mal formado o demasiado grande ⇒ 400;
 *  - cualquier campo no definido en el contrato ⇒ `PII_PROHIBIDA` (se informan los nombres de los
 *    campos rechazados, nunca sus valores), porque el servidor no acepta datos que no necesita;
 *  - después, validación del esquema zod.
 */
export async function leerCuerpo<T extends z.ZodObject>(
  req: Request,
  esquema: T,
): Promise<z.infer<T>> {
  const contentType = req.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (contentType !== 'application/json') throw new ErrorContenidoNoSoportado();

  const texto = await req.text();
  if (texto.length > MAX_BYTES_CUERPO) {
    throw new ErrorDominio('CUERPO_DEMASIADO_GRANDE', 'La solicitud es demasiado grande.');
  }
  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(texto);
  } catch {
    throw new ErrorDominio('JSON_INVALIDO', 'El cuerpo de la solicitud no es JSON válido.');
  }
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    throw new ErrorDominio('JSON_INVALIDO', 'El cuerpo de la solicitud debe ser un objeto JSON.');
  }
  const permitidos = new Set(Object.keys(esquema.shape));
  const rechazados = Object.keys(cuerpo).filter((campo) => !permitidos.has(campo));
  if (rechazados.length > 0) {
    throw new ErrorDominio(
      'PII_PROHIBIDA',
      'La solicitud incluye campos que el servidor no acepta. Solo se usan fecha de nacimiento, sexo registrado y municipio; el alias se queda en su navegador.',
      'PII_PROHIBIDA',
      {
        errores: rechazados.map((campo) => ({
          campo,
          codigo: 'CAMPO_NO_PERMITIDO',
          mensaje: 'Campo no permitido (Ley 1581 de 2012).',
        })),
      },
    );
  }
  return esquema.parse(cuerpo);
}
