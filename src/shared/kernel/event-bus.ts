/**
 * Eventos de dominio en memoria (ADR-003, DIS-03).
 * Los suscriptores solo atienden efectos secundarios (observabilidad, caché): un fallo en un
 * suscriptor se reporta y nunca se propaga al emisor.
 */
export interface EventoDominio<TNombre extends string = string, TPayload = unknown> {
  readonly nombre: TNombre;
  readonly version: number;
  readonly ocurridoEn: string;
  readonly requestId?: string;
  readonly payload: TPayload;
}

export type ManejadorEvento<E extends EventoDominio = EventoDominio> = (
  evento: E,
) => void | Promise<void>;

export interface EventBus {
  publicar(evento: EventoDominio): Promise<void>;
  suscribir(nombre: string, manejador: ManejadorEvento): () => void;
}

export type ReportarErrorSuscriptor = (error: unknown, evento: EventoDominio) => void;

export class EventBusEnMemoria implements EventBus {
  private readonly manejadores = new Map<string, Set<ManejadorEvento>>();

  constructor(private readonly reportarError: ReportarErrorSuscriptor = () => undefined) {}

  suscribir(nombre: string, manejador: ManejadorEvento): () => void {
    const conjunto = this.manejadores.get(nombre) ?? new Set<ManejadorEvento>();
    conjunto.add(manejador);
    this.manejadores.set(nombre, conjunto);
    return () => {
      conjunto.delete(manejador);
    };
  }

  async publicar(evento: EventoDominio): Promise<void> {
    const conjunto = this.manejadores.get(evento.nombre);
    if (!conjunto) return;
    await Promise.all(
      [...conjunto].map(async (manejador) => {
        try {
          await manejador(evento);
        } catch (error) {
          this.reportarError(error, evento);
        }
      }),
    );
  }
}
