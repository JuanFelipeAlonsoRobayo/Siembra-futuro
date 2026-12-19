import { z, ZodError } from 'zod';
import { ErrorDominio } from '@/shared/kernel';
import { ErrorContenidoNoSoportado } from './problema';

/** Tamaño máximo del cuerpo JSON (las solicitudes legítimas pesan unos cientos de bytes). */
export const MAX_BYTES_CUERPO = 4096;

function cuerpoDemasiadoGrande(): ErrorDominio {
  return new ErrorDominio('CUERPO_DEMASIADO_GRANDE', 'La solicitud es demasiado grande.');
}

function camposNoPermitidos(campos: readonly string[]): ErrorDominio {
  return new ErrorDominio(
    'PII_PROHIBIDA',
    'La solicitud incluye campos que el servidor no acepta. Solo se usan fecha de nacimiento, sexo registrado y municipio; el alias se queda en su navegador.',
    'PII_PROHIBIDA',
    {
      errores: campos.map((campo) => ({
        campo,
        codigo: 'CAMPO_NO_PERMITIDO',
        mensaje: 'Campo no permitido (Ley 1581 de 2012).',
      })),
    },
  );
}

/**
 * Lee el cuerpo contando bytes UTF-8; al superar `MAX_BYTES_CUERPO` cancela el flujo
 * sin seguir leyendo. Nunca incluye el contenido en el error.
 */
async function leerTextoLimitado(req: Request): Promise<string> {
  const declarado = Number(req.headers.get('content-length'));
  if (Number.isFinite(declarado) && declarado > MAX_BYTES_CUERPO) throw cuerpoDemasiadoGrande();
  if (!req.body) return '';
  const lector = req.body.getReader();
  const decodificador = new TextDecoder('utf-8');
  let total = 0;
  let texto = '';
  try {
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES_CUERPO) {
        await lector.cancel().catch(() => undefined);
        throw cuerpoDemasiadoGrande();
      }
      texto += decodificador.decode(value, { stream: true });
    }
    texto += decodificador.decode();
  } finally {
    lector.releaseLock();
  }
  return texto;
}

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

  const texto = await leerTextoLimitado(req);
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
  if (rechazados.length > 0) throw camposNoPermitidos(rechazados);
  try {
    return esquema.parse(cuerpo);
  } catch (error) {
    if (error instanceof ZodError) {
      const anidados = error.issues.flatMap((issue) =>
        issue.code === 'unrecognized_keys'
          ? issue.keys.map((clave) => [...issue.path, clave].join('.'))
          : [],
      );
      if (anidados.length > 0) throw camposNoPermitidos(anidados);
    }
    throw error;
  }
}
