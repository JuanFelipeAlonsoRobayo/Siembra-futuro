/**
 * Reloj inyectable. Las reglas deterministas nunca leen la hora del sistema directamente:
 * reciben la fecha de referencia desde un `Clock` (NFR-05: misma entrada ⇒ misma salida).
 */
export interface Clock {
  /** Fecha actual en Colombia (America/Bogota) en formato ISO `YYYY-MM-DD`. */
  hoy(): string;
}

const ZONA_COLOMBIA = 'America/Bogota';
const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Formatea un instante como fecha ISO en la zona horaria de Colombia. */
export function fechaEnColombia(instante: Date): string {
  // `en-CA` produce el formato YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_COLOMBIA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instante);
}

export class RelojSistema implements Clock {
  hoy(): string {
    return fechaEnColombia(new Date());
  }
}

/** `true` si el texto es una fecha de calendario real en formato `YYYY-MM-DD` (rechaza 2026-02-30). */
export function esFechaIsoValida(fecha: string): boolean {
  if (!FECHA_ISO.test(fecha)) return false;
  const instante = Date.parse(`${fecha}T00:00:00Z`);
  return !Number.isNaN(instante) && new Date(instante).toISOString().slice(0, 10) === fecha;
}

/** Reloj de fecha fija para pruebas y para `fechaReferencia` explícita. */
export class RelojFijo implements Clock {
  constructor(private readonly fecha: string) {
    if (!esFechaIsoValida(fecha)) {
      throw new Error(`Fecha inválida para RelojFijo: "${fecha}" (se espera YYYY-MM-DD)`);
    }
  }

  hoy(): string {
    return this.fecha;
  }
}
