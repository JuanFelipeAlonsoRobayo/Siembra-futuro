import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { MAX_BYTES_CUERPO, leerCuerpo } from '@/shared/infrastructure/http/entrada';
import { ErrorContenidoNoSoportado } from '@/shared/infrastructure/http/problema';
import { ErrorDominio } from '@/shared/kernel';

const esquema = z.object({ a: z.string() });
const esquemaAnidado = z.object({ a: z.object({ b: z.string() }).strict() });

function peticion(cuerpo: BodyInit | null): Request {
  return new Request('http://localhost/api/v1/prueba', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: cuerpo,
  });
}

function jsonDeBytes(bytes: number, caracter = 'a'): string {
  const base = '{"a":""}'.length;
  const relleno = (bytes - base) / Buffer.byteLength(caracter);
  return `{"a":"${caracter.repeat(relleno)}"}`;
}

async function codigoDe(promesa: Promise<unknown>): Promise<string | undefined> {
  try {
    await promesa;
  } catch (e) {
    expect(e).toBeInstanceOf(ErrorDominio);
    return (e as ErrorDominio).codigo;
  }
  return undefined;
}

describe('leerCuerpo: contrato de entrada (NFR-05)', () => {
  it('rechaza un solo campo fuera del contrato e informa su nombre, no su valor', async () => {
    const error = await leerCuerpo(peticion('{"a":"x","nuip":"VALOR-SECRETO"}'), esquema).catch(
      (e: unknown) => e,
    );
    expect(error).toMatchObject({
      codigo: 'PII_PROHIBIDA',
      detalles: { errores: [{ campo: 'nuip', codigo: 'CAMPO_NO_PERMITIDO' }] },
    });
    expect(JSON.stringify(error)).not.toContain('VALOR-SECRETO');
  });

  it('rechaza un campo desconocido anidado e informa su ruta, no su valor', async () => {
    const error = await leerCuerpo(
      peticion('{"a":{"b":"x","nuip":"VALOR-SECRETO"}}'),
      esquemaAnidado,
    ).catch((e: unknown) => e);
    expect(error).toMatchObject({
      codigo: 'PII_PROHIBIDA',
      detalles: { errores: [{ campo: 'a.nuip', codigo: 'CAMPO_NO_PERMITIDO' }] },
    });
    expect(JSON.stringify(error)).not.toContain('VALOR-SECRETO');
  });

  it.each(['text/plain', 'application/jsonp', ''])('rechaza el Content-Type "%s"', async (tipo) => {
    const req = new Request('http://localhost/api/v1/prueba', {
      method: 'POST',
      headers: { 'content-type': tipo },
      body: '{"a":"x"}',
    });
    await expect(leerCuerpo(req, esquema)).rejects.toBeInstanceOf(ErrorContenidoNoSoportado);
  });
});

describe('leerCuerpo: límite en bytes (NFR-05)', () => {
  it('rechaza un cuerpo con menos de 4096 caracteres pero más de 4096 bytes', async () => {
    const texto = jsonDeBytes(MAX_BYTES_CUERPO + 2, 'ñ');
    expect(MAX_BYTES_CUERPO).toBe(4096);
    expect(texto.length).toBeLessThan(MAX_BYTES_CUERPO);
    expect(Buffer.byteLength(texto)).toBeGreaterThan(MAX_BYTES_CUERPO);
    expect(await codigoDe(leerCuerpo(peticion(texto), esquema))).toBe('CUERPO_DEMASIADO_GRANDE');
  });

  it('acepta un cuerpo de exactamente 4096 bytes', async () => {
    const texto = jsonDeBytes(MAX_BYTES_CUERPO);
    expect(Buffer.byteLength(texto)).toBe(MAX_BYTES_CUERPO);
    expect((await leerCuerpo(peticion(texto), esquema)).a).toHaveLength(MAX_BYTES_CUERPO - 8);
  });

  it('rechaza 4097 bytes', async () => {
    const texto = jsonDeBytes(MAX_BYTES_CUERPO + 1);
    expect(await codigoDe(leerCuerpo(peticion(texto), esquema))).toBe('CUERPO_DEMASIADO_GRANDE');
  });

  it('rechaza un flujo sin fin sin leerlo completo y lo cancela', async () => {
    let fragmentos = 0;
    let cancelado = false;
    const flujo = new ReadableStream<Uint8Array>({
      pull(controlador) {
        fragmentos++;
        controlador.enqueue(new TextEncoder().encode('x'.repeat(1024)));
      },
      cancel() {
        cancelado = true;
      },
    });
    const req = new Request('http://localhost/api/v1/prueba', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: flujo,
      duplex: 'half',
    } as RequestInit);
    expect(await codigoDe(leerCuerpo(req, esquema))).toBe('CUERPO_DEMASIADO_GRANDE');
    expect(cancelado).toBe(true);
    expect(fragmentos).toBeLessThan(20);
  });

  it('decodifica bien un carácter multibyte partido entre fragmentos', async () => {
    const bytes = new TextEncoder().encode('{"a":"€"}');
    const corte = bytes.indexOf(0xe2) + 1;
    const flujo = new ReadableStream<Uint8Array>({
      start(controlador) {
        controlador.enqueue(bytes.slice(0, corte));
        controlador.enqueue(bytes.slice(corte));
        controlador.close();
      },
    });
    const req = new Request('http://localhost/api/v1/prueba', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: flujo,
      duplex: 'half',
    } as RequestInit);
    expect((await leerCuerpo(req, esquema)).a).toBe('€');
  });

  it('un cuerpo ausente o vacío devuelve JSON_INVALIDO', async () => {
    expect(await codigoDe(leerCuerpo(peticion(null), esquema))).toBe('JSON_INVALIDO');
    expect(await codigoDe(leerCuerpo(peticion(''), esquema))).toBe('JSON_INVALIDO');
  });

  it('el error no contiene el contenido del cuerpo', async () => {
    const secreto = 'SECRETO-' + 'z'.repeat(MAX_BYTES_CUERPO);
    try {
      await leerCuerpo(peticion(JSON.stringify({ a: secreto })), esquema);
      expect.unreachable();
    } catch (e) {
      expect(JSON.stringify(e)).not.toContain('SECRETO');
      expect((e as Error).message).not.toContain('SECRETO');
    }
  });
});
