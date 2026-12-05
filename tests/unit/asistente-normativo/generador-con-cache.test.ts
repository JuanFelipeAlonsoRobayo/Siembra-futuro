import { describe, expect, it } from 'vitest';
import {
  explicarResultado,
  GeneradorConCache,
  type EntradaGenerador,
  type GeneradorExplicacion,
  type SalidaGenerador,
} from '@/modules/asistente-normativo';
import { claveDeEntrada } from '@/modules/asistente-normativo/infrastructure/generador-con-cache';
import { EventBusEnMemoria } from '@/shared/kernel';

const ART_11 =
  'ARTÍCULO 11. Obligación de definir la situación militar. Todo varón colombiano está obligado a definir su situación militar.';

const entrada = (estado: EntradaGenerador['estado'] = 'ACTUAL'): EntradaGenerador => ({
  tema: 'SITUACION_MILITAR',
  nombreTema: 'Definición de la situación militar',
  estado,
  fragmentos: [{ articulo: 'Artículo 11', texto: ART_11 }],
});

/** Generador espía: cuenta llamadas y responde según `responder`. */
function espia(responder: (n: number) => Promise<SalidaGenerador>) {
  const llamadas: EntradaGenerador[] = [];
  const generador: GeneradorExplicacion = {
    modo: 'gemini',
    generar: (e) => {
      llamadas.push(e);
      return responder(llamadas.length);
    },
  };
  return { generador, llamadas };
}

const ok = (n: number) => Promise.resolve({ resumenClaro: `Resumen ${n}`, citaLiteral: ART_11 });
const senal = () => new AbortController().signal;

describe('GeneradorConCache (cuota por minuto de Gemini)', () => {
  it('la misma entrada llama al modelo una sola vez y devuelve la misma respuesta', async () => {
    const { generador, llamadas } = espia(ok);
    const cache = new GeneradorConCache(generador);
    const primera = await cache.generar(entrada(), senal());
    const segunda = await cache.generar(entrada(), senal());
    expect(llamadas).toHaveLength(1);
    expect(segunda).toEqual(primera);
    expect(cache.modo).toBe('gemini');
  });

  it('otro estado u otro texto normativo es otra entrada', async () => {
    const { generador, llamadas } = espia(ok);
    const cache = new GeneradorConCache(generador);
    await cache.generar(entrada('ACTUAL'), senal());
    await cache.generar(entrada('VENCIDO'), senal());
    await cache.generar(
      { ...entrada(), fragmentos: [{ articulo: 'Artículo 11', texto: `${ART_11} Texto nuevo.` }] },
      senal(),
    );
    expect(llamadas).toHaveLength(3);
    expect(cache.tamano).toBe(3);
  });

  it('un error (p. ej. HTTP 429) no se guarda: el siguiente intento vuelve a llamar', async () => {
    const { generador, llamadas } = espia((n) =>
      n === 1 ? Promise.reject(new Error('429 cuota excedida')) : ok(n),
    );
    const cache = new GeneradorConCache(generador);
    await expect(cache.generar(entrada(), senal())).rejects.toThrow('429');
    await expect(cache.generar(entrada(), senal())).resolves.toMatchObject({
      resumenClaro: 'Resumen 2',
    });
    expect(llamadas).toHaveLength(2);
    expect(cache.tamano).toBe(1);
  });

  it('dos solicitudes simultáneas con la misma entrada comparten una llamada', async () => {
    let liberar!: (s: SalidaGenerador) => void;
    const { generador, llamadas } = espia(() => new Promise((r) => (liberar = r)));
    const cache = new GeneradorConCache(generador);
    const a = cache.generar(entrada(), senal());
    const b = cache.generar(entrada(), senal());
    liberar({ resumenClaro: 'Único', citaLiteral: ART_11 });
    expect(await a).toEqual(await b);
    expect(llamadas).toHaveLength(1);
  });

  it('capacidad acotada: al superar el máximo descarta la entrada más antigua', async () => {
    const { generador, llamadas } = espia(ok);
    const cache = new GeneradorConCache(generador, 2);
    await cache.generar(entrada('VENCIDO'), senal());
    await cache.generar(entrada('ACTUAL'), senal());
    await cache.generar(entrada('FUTURO'), senal());
    expect(cache.tamano).toBe(2);
    await cache.generar(entrada('VENCIDO'), senal()); // ya no estaba: llama de nuevo
    expect(llamadas).toHaveLength(4);
  });

  it('la clave solo depende de lo enviado al modelo y no contiene texto legible', () => {
    const clave = claveDeEntrada(entrada());
    expect(clave).toMatch(/^[0-9a-f]{64}$/);
    expect(claveDeEntrada(entrada())).toBe(clave);
    expect(claveDeEntrada(entrada('FUTURO'))).not.toBe(clave);
  });

  it('una cita no literal (p. ej. recortada con "...") no se guarda y vuelve a pedirse', async () => {
    const recortada = `${ART_11.slice(0, 60)}...`;
    const { generador, llamadas } = espia((n) =>
      n === 1 ? Promise.resolve({ resumenClaro: 'x', citaLiteral: recortada }) : ok(n),
    );
    const cache = new GeneradorConCache(generador);
    expect((await cache.generar(entrada(), senal())).citaLiteral).toBe(recortada);
    await Promise.resolve(); // deja correr la verificación posterior a la respuesta
    expect(cache.tamano).toBe(0);
    expect((await cache.generar(entrada(), senal())).citaLiteral).toBe(ART_11);
    await cache.generar(entrada(), senal());
    expect(llamadas).toHaveLength(2);
  });

  it('la guardia de RF-06 sigue rechazando la cita no literal en cada solicitud', async () => {
    const { generador, llamadas } = espia(() =>
      Promise.resolve({
        resumenClaro: 'x',
        citaLiteral: 'Frase que no está en ningún fragmento oficial.',
      }),
    );
    const cache = new GeneradorConCache(generador);
    const deps = {
      indice: {
        recuperar: async () => [
          {
            articulo: 'Artículo 11',
            texto: ART_11,
            orden: 1,
            documento: {
              titulo: 'Ley 1861 de 2017',
              norma: 'Ley 1861 de 2017',
              urlOficial: 'https://www.funcionpublica.gov.co/x',
            },
          },
        ],
      },
      generador: cache,
      timeoutMs: 1000,
      eventos: new EventBusEnMemoria(),
      ahora: () => '2026-12-05T00:00:00.000Z',
    };
    const resultado = {
      tema: 'SITUACION_MILITAR',
      nombreTema: 'Definición de la situación militar',
      estado: 'ACTUAL' as const,
      referenciaNormativa: {
        entidad: 'Función Pública',
        norma: 'Ley 1861 de 2017',
        urlOficial: 'https://www.funcionpublica.gov.co/x',
        fechaVerificacion: '2026-12-05',
        metodoVerificacion: 'HTTP_200' as const,
      },
    };
    for (let i = 0; i < 2; i++) {
      const e = await explicarResultado(resultado, deps);
      expect(e).toMatchObject({
        estado: 'ACTUAL',
        degradado: true,
        motivoDegradacion: 'CITA_NO_VERIFICADA',
      });
      expect(e.citaLiteral).toBe(ART_11);
    }
    expect(llamadas).toHaveLength(2);
  });
});
