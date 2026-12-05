import { describe, expect, it, vi } from 'vitest';
import { EventBusEnMemoria, type EventoDominio } from '@/shared/kernel';

const evento = (nombre: string): EventoDominio => ({
  nombre,
  version: 1,
  ocurridoEn: '2026-12-05T12:00:00.000Z',
  payload: { conteo: 1 },
});

describe('EventBusEnMemoria', () => {
  it('entrega el evento a todos los suscriptores de ese nombre y solo a ellos', async () => {
    const bus = new EventBusEnMemoria();
    const a = vi.fn();
    const b = vi.fn();
    const otro = vi.fn();
    bus.suscribir('LineaDeTiempoCalculada', a);
    bus.suscribir('LineaDeTiempoCalculada', b);
    bus.suscribir('OtroEvento', otro);

    await bus.publicar(evento('LineaDeTiempoCalculada'));

    expect(a).toHaveBeenCalledWith(evento('LineaDeTiempoCalculada'));
    expect(b).toHaveBeenCalledOnce();
    expect(otro).not.toHaveBeenCalled();
  });

  it('un suscriptor que falla no afecta al emisor ni a los demás, y se reporta', async () => {
    const reportar = vi.fn();
    const bus = new EventBusEnMemoria(reportar);
    const sano = vi.fn();
    bus.suscribir('E', () => {
      throw new Error('fallo del suscriptor');
    });
    bus.suscribir('E', sano);

    await expect(bus.publicar(evento('E'))).resolves.toBeUndefined();

    expect(sano).toHaveBeenCalledOnce();
    expect(reportar).toHaveBeenCalledOnce();
    expect(reportar.mock.calls[0]?.[0]).toBeInstanceOf(Error);
    expect(reportar.mock.calls[0]?.[1]).toEqual(evento('E'));
  });

  it('también aísla suscriptores asíncronos que rechazan', async () => {
    const reportar = vi.fn();
    const bus = new EventBusEnMemoria(reportar);
    bus.suscribir('E', async () => {
      throw new Error('rechazo');
    });
    await bus.publicar(evento('E'));
    expect(reportar).toHaveBeenCalledOnce();
  });

  it('la función devuelta por suscribir cancela la suscripción', async () => {
    const bus = new EventBusEnMemoria();
    const manejador = vi.fn();
    const cancelar = bus.suscribir('E', manejador);
    cancelar();
    await bus.publicar(evento('E'));
    expect(manejador).not.toHaveBeenCalled();
  });

  it('publicar sin suscriptores no falla', async () => {
    await expect(new EventBusEnMemoria().publicar(evento('Nadie'))).resolves.toBeUndefined();
  });
});
