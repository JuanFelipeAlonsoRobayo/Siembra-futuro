import {
  AfterAll,
  BeforeAll,
  setDefaultTimeout,
  setWorldConstructor,
  World,
} from '@cucumber/cucumber';
import {
  Problema,
  RespuestaColegios,
  RespuestaEvaluacionGratuidad,
  RespuestaLineaDeTiempo,
  RespuestaProgramas,
} from '@/contratos/api-v1';
import type { z } from 'zod';
import { POST as postLineaDeTiempo } from '@/app/api/v1/linea-de-tiempo/route';
import { GET as getColegios } from '@/app/api/v1/municipios/[codigoDane]/colegios/route';
import { GET as getProgramas } from '@/app/api/v1/municipios/[codigoDane]/programas/route';
import { POST as postGratuidad } from '@/app/api/v1/gratuidad/evaluaciones/route';
import type { GeneradorExplicacion } from '@/modules/asistente-normativo';
import type { CatalogoEducativo } from '@/modules/oferta-educativa';
import { obtenerPool } from '@/shared/infrastructure/db';
import prepararBaseDeDatos from '../../integration/global-setup';

/**
 * Fecha de referencia fija de los escenarios (la que usa docs/specs/features): ninguna prueba
 * depende del reloj del sistema (IA-03, regla 4).
 */
export const FECHA_REFERENCIA = '2026-11-28';
const BASE = 'http://localhost/api/v1';

setDefaultTimeout(20_000);

BeforeAll(async () => {
  await prepararBaseDeDatos();
});

AfterAll(async () => {
  await obtenerPool().end();
});

export interface Perfil {
  fechaNacimiento: string;
  sexoRegistrado: string;
  codigoDane: string;
  fechaReferencia: string;
}

export interface Respuesta {
  status: number;
  cuerpo: unknown;
  texto: string;
}

export type LineaDeTiempo = z.infer<typeof RespuestaLineaDeTiempo>;
export type Colegios = z.infer<typeof RespuestaColegios>;
export type Programas = z.infer<typeof RespuestaProgramas>;
export type EvaluacionGratuidad = z.infer<typeof RespuestaEvaluacionGratuidad>;
export type Tramite = LineaDeTiempo['tramites']['items'][number];

/** Fecha de nacimiento con la que el Hijo tiene exactamente `anios` en FECHA_REFERENCIA. */
export function nacidoHace(anios: number): string {
  return `${Number(FECHA_REFERENCIA.slice(0, 4)) - anios}-06-01`;
}

/** Edad en años cumplidos, calculada aquí de forma independiente al motor. */
export function edadEnAnios(nacimiento: string, referencia: string): number {
  const partes = (fecha: string) => fecha.split('-').map(Number) as [number, number, number];
  const [an, mn, dn] = partes(nacimiento);
  const [ar, mr, dr] = partes(referencia);
  return ar - an - (mr < mn || (mr === mn && dr < dn) ? 1 : 0);
}

export class Mundo extends World {
  /** El alias vive solo en el navegador: se guarda aquí para comprobar que nunca se envía. */
  alias?: string;
  perfil: Perfil = {
    fechaNacimiento: '',
    sexoRegistrado: 'MASCULINO',
    codigoDane: '11001',
    fechaReferencia: FECHA_REFERENCIA,
  };
  /** Todos los cuerpos enviados al servidor durante el escenario. */
  readonly enviados: string[] = [];
  respuesta?: Respuesta;
  lineaDeTiempo?: LineaDeTiempo;
  catalogo?: CatalogoEducativo;
  colegios?: Pick<Colegios, 'fuente' | 'fechaCorteDatos' | 'usaRespaldo' | 'aviso' | 'items'> & {
    codigoDane: string;
  };
  programasSinFiltro?: Programas;
  programas?: Programas;
  solicitudesGratuidad: Record<string, unknown>[] = [];
  evaluaciones: EvaluacionGratuidad[] = [];
  tramite?: Tramite;
  generadoresFallidos: { nombre: string; generador: GeneradorExplicacion; motivo: string }[] = [];
  explicaciones: unknown[] = [];
  respuestasRepetidas: string[] = [];

  private async registrar(r: Response): Promise<Respuesta> {
    const texto = await r.text();
    const respuesta = { status: r.status, texto, cuerpo: texto ? JSON.parse(texto) : null };
    this.respuesta = respuesta;
    return respuesta;
  }

  private async post(
    handler: (req: Request) => Promise<Response>,
    ruta: string,
    cuerpo: unknown,
  ): Promise<Respuesta> {
    const texto = JSON.stringify(cuerpo);
    this.enviados.push(texto);
    return this.registrar(
      await handler(
        new Request(`${BASE}${ruta}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: texto,
        }),
      ),
    );
  }

  /** POST /linea-de-tiempo con los tres datos normativos (sin alias, sin documento). */
  async solicitarLineaDeTiempo(extra: Record<string, unknown> = {}): Promise<Respuesta> {
    const r = await this.post(postLineaDeTiempo, '/linea-de-tiempo', { ...this.perfil, ...extra });
    if (r.status === 200) this.lineaDeTiempo = RespuestaLineaDeTiempo.parse(r.cuerpo);
    return r;
  }

  async lineaDeTiempoValida(): Promise<LineaDeTiempo> {
    const r = await this.solicitarLineaDeTiempo();
    if (r.status !== 200) throw new Error(`linea-de-tiempo respondió ${r.status}: ${r.texto}`);
    return this.lineaDeTiempo!;
  }

  async consultarColegios(codigoDane: string): Promise<Colegios> {
    const r = await this.registrar(
      await getColegios(new Request(`${BASE}/municipios/${codigoDane}/colegios?tamanoPagina=100`), {
        params: Promise.resolve({ codigoDane }),
      }),
    );
    if (r.status !== 200) throw new Error(`colegios respondió ${r.status}: ${r.texto}`);
    return RespuestaColegios.parse(r.cuerpo);
  }

  async consultarProgramas(codigoDane: string, filtros: Record<string, string> = {}) {
    const consulta = new URLSearchParams({ tamanoPagina: '100', ...filtros });
    const r = await this.registrar(
      await getProgramas(new Request(`${BASE}/municipios/${codigoDane}/programas?${consulta}`), {
        params: Promise.resolve({ codigoDane }),
      }),
    );
    if (r.status !== 200) throw new Error(`programas respondió ${r.status}: ${r.texto}`);
    return RespuestaProgramas.parse(r.cuerpo);
  }

  async evaluarGratuidad(solicitud: Record<string, unknown>): Promise<EvaluacionGratuidad> {
    const r = await this.post(postGratuidad, '/gratuidad/evaluaciones', solicitud);
    if (r.status !== 200) throw new Error(`gratuidad respondió ${r.status}: ${r.texto}`);
    return RespuestaEvaluacionGratuidad.parse(r.cuerpo);
  }

  /** Códigos de error de una respuesta problem+json. */
  codigosDeError(): string[] {
    const problema = Problema.parse(this.respuesta?.cuerpo);
    return [problema.codigo, ...(problema.errores ?? []).flatMap((e) => e.codigo ?? [])];
  }

  tramitePorNombre(nombre: string): Tramite | undefined {
    if (!this.lineaDeTiempo) throw new Error('No se ha consultado la LineaDeTiempo');
    return this.lineaDeTiempo.tramites.items.find((t) => t.nombre === nombre);
  }
}

setWorldConstructor(Mundo);
