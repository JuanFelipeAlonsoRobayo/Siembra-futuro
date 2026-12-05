import { describe, expect, it } from 'vitest';
import {
  explicarResultado,
  GeneradorFake,
  type FragmentoRecuperado,
  type GeneradorExplicacion,
  type IndiceNormativo,
  type ResultadoDeterminista,
} from '@/modules/asistente-normativo';
import { causaDeFalla } from '@/modules/asistente-normativo/application/explicar-resultado';
import { construirPrompt } from '@/modules/asistente-normativo/infrastructure/generador-gemini';
import { EventBusEnMemoria, type EventoDominio } from '@/shared/kernel';

const DOC = {
  titulo: 'Ley 1861 de 2017',
  norma: 'Ley 1861 de 2017',
  urlOficial: 'https://www.funcionpublica.gov.co/x',
};
const ART_11 =
  'ARTÍCULO 11. Obligación de definir la situación militar. Todo varón colombiano está obligado a definir su situación militar.';
const fragmentos: FragmentoRecuperado[] = [
  {
    articulo: 'Artículo 17',
    texto: 'ARTÍCULO 17. Inscripción. Otro texto de la ley sobre inscripción.',
    orden: 20,
    documento: DOC,
  },
  { articulo: 'Artículo 11', texto: ART_11, orden: 12, documento: DOC },
];
const indice = (lista: FragmentoRecuperado[] = fragmentos): IndiceNormativo => ({
  recuperar: async () => lista,
});

const resultado: ResultadoDeterminista = {
  tema: 'SITUACION_MILITAR',
  nombreTema: 'Definición de la situación militar',
  estado: 'ACTUAL',
  referenciaNormativa: {
    entidad: 'Función Pública',
    norma: 'Ley 1861 de 2017',
    urlOficial: 'https://www.funcionpublica.gov.co/x',
    fechaVerificacion: '2026-12-05',
    metodoVerificacion: 'HTTP_200',
  },
};

function deps(
  extra: { generador?: GeneradorExplicacion; indice?: IndiceNormativo; timeoutMs?: number } = {},
) {
  const eventos: EventoDominio[] = [];
  const bus = new EventBusEnMemoria();
  for (const n of ['ExplicacionGenerada', 'ExplicacionDegradada'])
    bus.suscribir(n, (e) => void eventos.push(e));
  return {
    eventos,
    deps: {
      indice: extra.indice ?? indice(),
      generador: extra.generador,
      timeoutMs: extra.timeoutMs ?? 1000,
      eventos: bus,
      ahora: () => '2026-12-05T00:00:00.000Z',
    },
  };
}

describe('explicarResultado — guardia determinista de RF-06 (CAL-03)', () => {
  it('modo extractivo: cita literal del artículo de la regla (no del mejor rankeado), sin degradar', async () => {
    const { deps: d, eventos } = deps();
    const e = await explicarResultado(resultado, d, 'req-1');
    expect(e).toMatchObject({
      modo: 'extractivo',
      degradado: false,
      articulo: 'Artículo 11',
      citaLiteral: ART_11,
    });
    expect(e.documento).toEqual(DOC);
    expect(Object.isFrozen(e)).toBe(true);
    expect(eventos[0]).toMatchObject({
      nombre: 'ExplicacionGenerada',
      payload: { tema: 'SITUACION_MILITAR', modo: 'extractivo' },
    });
  });

  it('si el artículo no se recupera, se cita el primer fragmento del ranking', async () => {
    const { deps: d } = deps({ indice: indice([fragmentos[0]!]) });
    expect((await explicarResultado(resultado, d)).articulo).toBe('Artículo 17');
  });

  it('tema sin fuente o sin fragmentos ⇒ degradado SIN_TEXTO_INDEXADO con la referencia oficial', async () => {
    const { deps: d, eventos } = deps({ indice: indice([]) });
    const e = await explicarResultado(resultado, d);
    expect(e).toMatchObject({
      estado: 'ACTUAL',
      degradado: true,
      motivoDegradacion: 'SIN_TEXTO_INDEXADO',
    });
    expect(e.referenciaNormativa).toBe(resultado.referenciaNormativa);
    expect(eventos[0]!.nombre).toBe('ExplicacionDegradada');
    const sinFuente = await explicarResultado(
      { ...resultado, tema: 'CEDULA_PRIMERA_VEZ' },
      deps().deps,
    );
    expect(sinFuente.motivoDegradacion).toBe('SIN_TEXTO_INDEXADO');
  });

  it('generador válido ⇒ resumen + cita verificada; el estado sigue siendo el del motor', async () => {
    const { deps: d } = deps({ generador: new GeneradorFake() });
    const e = await explicarResultado(resultado, d);
    expect(e).toMatchObject({ modo: 'fake', degradado: false, estado: 'ACTUAL' });
    expect(e.resumenClaro).toContain('Definición de la situación militar');
  });

  it('un generador que intenta cambiar el estado no lo logra', async () => {
    const malicioso: GeneradorExplicacion = {
      modo: 'gemini',
      generar: async () =>
        ({
          resumenClaro: 'Trámite vencido.',
          citaLiteral: 'Todo varón colombiano está obligado a definir',
          estado: 'VENCIDO',
        }) as never,
    };
    const e = await explicarResultado(resultado, deps({ generador: malicioso }).deps);
    expect(e.estado).toBe('ACTUAL');
    expect(Object.keys(e)).not.toContain('VENCIDO');
  });

  it.each([
    [
      'falla',
      { modo: 'gemini' as const, generar: async () => Promise.reject(new Error('cuota agotada')) },
      'GENERADOR_NO_DISPONIBLE',
    ],
    [
      'cita inventada',
      {
        modo: 'gemini' as const,
        generar: async () => ({
          resumenClaro: 'x',
          citaLiteral: 'Una cita que no está en la norma oficial.',
        }),
      },
      'CITA_NO_VERIFICADA',
    ],
    [
      'tarda',
      {
        modo: 'gemini' as const,
        generar: (_: unknown, s: AbortSignal) =>
          new Promise<never>((_r, rechazar) =>
            s.addEventListener('abort', () => rechazar(new Error('abortado'))),
          ),
      },
      'TIEMPO_AGOTADO',
    ],
  ])('generador que %s ⇒ cita extractiva con degradado (%s)', async (_n, generador, motivo) => {
    const e = await explicarResultado(resultado, deps({ generador, timeoutMs: 20 }).deps);
    expect(e).toMatchObject({
      estado: 'ACTUAL',
      modo: 'extractivo',
      degradado: true,
      motivoDegradacion: motivo,
      citaLiteral: ART_11,
    });
    expect(e.resumenClaro).toBeUndefined();
  });

  it('privacidad: el prompt a Gemini solo contiene tema, estado y fragmentos públicos', () => {
    const prompt = construirPrompt({
      tema: 'SITUACION_MILITAR',
      nombreTema: 'Definición de la situación militar',
      estado: 'ACTUAL',
      fragmentos: [{ articulo: 'Artículo 11', texto: ART_11 }],
    });
    expect(prompt).toContain('SITUACION_MILITAR');
    expect(prompt).toContain(ART_11);
    expect(prompt).not.toMatch(/\d{4}-\d{2}-\d{2}|alias|codigoDane|\b\d{5}\b/);
  });

  it('falla del generador: el evento lleva solo la categoría del error (HTTP_503), no el mensaje', async () => {
    const generador: GeneradorExplicacion = {
      modo: 'gemini',
      generar: async () => {
        throw Object.assign(new Error('The model is overloaded. Texto interno del proveedor'), {
          status: 503,
        });
      },
    };
    const { deps: d, eventos } = deps({ generador });
    const e = await explicarResultado(resultado, d);
    expect(e).toMatchObject({ degradado: true, motivoDegradacion: 'GENERADOR_NO_DISPONIBLE' });
    expect(eventos[0]!.payload).toEqual({
      tema: 'SITUACION_MILITAR',
      modo: 'extractivo',
      motivo: 'GENERADOR_NO_DISPONIBLE',
      causa: 'HTTP_503',
    });
    expect(JSON.stringify(eventos[0])).not.toContain('overloaded');
  });

  it('causaDeFalla clasifica cuota, saturación, respuesta inválida y otros', () => {
    expect(causaDeFalla({ status: 429 })).toBe('HTTP_429');
    expect(causaDeFalla(Object.assign(new Error('x'), { status: 503 }))).toBe('HTTP_503');
    expect(causaDeFalla(new SyntaxError('Unexpected token'))).toBe('RESPUESTA_INVALIDA');
    expect(causaDeFalla(Object.assign(new Error('x'), { name: 'ZodError' }))).toBe(
      'RESPUESTA_INVALIDA',
    );
    expect(causaDeFalla(new Error('red caída'))).toBe('OTRO');
    expect(causaDeFalla(null)).toBe('OTRO');
  });

  it('el prompt explica qué significa el estado (ACTUAL no es "al día")', () => {
    const prompt = construirPrompt({
      tema: 'SITUACION_MILITAR',
      nombreTema: 'Definición de la situación militar',
      estado: 'ACTUAL',
      fragmentos: [{ articulo: 'Artículo 11', texto: ART_11 }],
    });
    expect(prompt).toContain('ACTUAL (la edad está dentro de la ventana de edad');
    expect(prompt).toContain('no indica si ya se hizo');
  });
});
