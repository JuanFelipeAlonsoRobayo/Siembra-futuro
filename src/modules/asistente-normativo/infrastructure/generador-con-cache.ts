import { createHash } from 'node:crypto';
import type {
  EntradaGenerador,
  GeneradorExplicacion,
  SalidaGenerador,
} from '../application/puertos';
import { citaEsLiteral } from '../domain/fragmentar';

/** Tamaño máximo por defecto: hoy hay 18 combinaciones tema × estado con texto indexado. */
export const MAXIMO_ENTRADAS_CACHE = 200;

/**
 * Clave de la caché: huella SHA-256 de TODO lo que se envía al modelo (tema, estado y fragmentos
 * públicos). No contiene datos del perfil porque la entrada no los tiene (arquitectura.md §4); si
 * el índice normativo se regenera con otro texto, la clave cambia sola.
 */
export function claveDeEntrada(entrada: EntradaGenerador): string {
  const contenido = JSON.stringify([
    entrada.tema,
    entrada.nombreTema,
    entrada.estado,
    entrada.fragmentos.map((f) => [f.articulo, f.texto]),
  ]);
  return createHash('sha256').update(contenido).digest('hex');
}

/**
 * Decorador del generador (Gemini) con caché en memoria del proceso.
 *
 * La misma entrada produce siempre la misma pregunta al modelo (temperatura 0), así que repetirla
 * solo consume la cuota por minuto de la clave. Reglas:
 * - Solo se guardan respuestas exitosas con cita literal verificable; un error (HTTP 429 o 503,
 *   tiempo agotado) o una cita no literal se descartan para que el siguiente intento vuelva a
 *   llamar al modelo.
 * - Dos solicitudes simultáneas con la misma entrada comparten una sola llamada.
 * - La guardia de cita literal y el estado determinista se siguen aplicando en `explicarResultado`
 *   a cada respuesta, salga o no de la caché.
 * - Capacidad acotada: al superar `maximo` se descarta la entrada más antigua.
 */
export class GeneradorConCache implements GeneradorExplicacion {
  readonly modo: GeneradorExplicacion['modo'];
  private readonly entradas = new Map<string, Promise<SalidaGenerador>>();

  constructor(
    private readonly base: GeneradorExplicacion,
    private readonly maximo = MAXIMO_ENTRADAS_CACHE,
  ) {
    this.modo = base.modo;
  }

  get tamano(): number {
    return this.entradas.size;
  }

  generar(entrada: EntradaGenerador, senal: AbortSignal): Promise<SalidaGenerador> {
    const clave = claveDeEntrada(entrada);
    const guardada = this.entradas.get(clave);
    if (guardada) return guardada;

    const promesa = this.base.generar(entrada, senal);
    this.entradas.set(clave, promesa);
    const descartar = () => {
      if (this.entradas.get(clave) === promesa) this.entradas.delete(clave);
    };
    promesa.then((salida) => {
      // Una cita que la guardia va a rechazar no se guarda: el siguiente intento la pide de nuevo.
      if (!citaEsLiteral(salida.citaLiteral, entrada.fragmentos)) descartar();
    }, descartar);
    if (this.entradas.size > this.maximo) {
      const masAntigua = this.entradas.keys().next().value;
      if (masAntigua !== undefined) this.entradas.delete(masAntigua);
    }
    return promesa;
  }
}
