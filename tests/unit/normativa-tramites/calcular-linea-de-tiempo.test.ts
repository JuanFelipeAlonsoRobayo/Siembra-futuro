import { describe, expect, it } from 'vitest';
import { calcularLineaDeTiempo } from '@/modules/normativa-tramites';
import { EventBusEnMemoria, type EventoDominio } from '@/shared/kernel';

describe('calcularLineaDeTiempo (caso de uso RF-02)', () => {
  it('emite LineaDeTiempoCalculada v1 con conteos y edad en años, sin datos del perfil', async () => {
    const bus = new EventBusEnMemoria();
    const recibidos: EventoDominio[] = [];
    bus.suscribir('LineaDeTiempoCalculada', (e) => {
      recibidos.push(e);
    });

    const linea = await calcularLineaDeTiempo(
      { edadAnios: 14, edadDias: 5315, sexoRegistrado: 'MASCULINO' },
      { eventos: bus, ahora: () => '2026-11-28T12:00:00.000Z' },
      'req-prueba-001',
    );

    expect(recibidos).toHaveLength(1);
    const [evento] = recibidos;
    expect(evento).toMatchObject({
      nombre: 'LineaDeTiempoCalculada',
      version: 1,
      requestId: 'req-prueba-001',
      ocurridoEn: '2026-11-28T12:00:00.000Z',
      payload: { edadAnios: 14, conteoPorEstado: linea.resumen },
    });
    const payload = JSON.stringify(evento?.payload);
    expect(payload).not.toMatch(/sexo|MASCULINO|fechaNacimiento|edadDias|alias/i);
  });
});
