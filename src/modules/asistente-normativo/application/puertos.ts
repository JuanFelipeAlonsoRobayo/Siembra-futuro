import type { FuenteDeTema } from '../domain/corpus';
import type { EstadoDeterminista } from '../domain/explicacion';

export interface FragmentoRecuperado {
  readonly articulo: string | null;
  readonly texto: string;
  readonly orden: number;
  readonly documento: {
    readonly titulo: string;
    readonly norma: string;
    readonly urlOficial: string;
  };
}

/** Puerto de salida: índice de fragmentos normativos (búsqueda de texto completo en PostgreSQL). */
export interface IndiceNormativo {
  recuperar(fuente: FuenteDeTema): Promise<readonly FragmentoRecuperado[]>;
}

/**
 * Lo ÚNICO que se envía al modelo generativo (arquitectura.md §4): tema, estado del motor y
 * fragmentos normativos públicos. Ningún dato del perfil del hijo.
 */
export interface EntradaGenerador {
  readonly tema: string;
  readonly nombreTema: string;
  readonly estado: EstadoDeterminista;
  readonly fragmentos: readonly { readonly articulo: string | null; readonly texto: string }[];
}

export interface SalidaGenerador {
  readonly resumenClaro: string;
  readonly citaLiteral: string;
}

/** Puerto de salida: modelo generativo (Gemini) o su doble de pruebas. */
export interface GeneradorExplicacion {
  readonly modo: 'gemini' | 'fake';
  generar(entrada: EntradaGenerador, senal: AbortSignal): Promise<SalidaGenerador>;
}
