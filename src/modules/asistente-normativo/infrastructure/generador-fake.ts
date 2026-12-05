import type {
  EntradaGenerador,
  GeneradorExplicacion,
  SalidaGenerador,
} from '../application/puertos';

/**
 * Doble determinista del generador (EXPLICADOR_MODO=fake, pruebas): resume con una plantilla y cita
 * la primera oración del primer fragmento, sin red.
 */
export class GeneradorFake implements GeneradorExplicacion {
  readonly modo = 'fake' as const;

  async generar(entrada: EntradaGenerador): Promise<SalidaGenerador> {
    const primeraLinea = (entrada.fragmentos[0]?.texto ?? '').split('\n')[0]!.trim();
    // Prefijo literal de la primera línea, cortado en un límite de palabra.
    const cita =
      primeraLinea.length <= 300 ? primeraLinea : primeraLinea.slice(0, 300).replace(/\s+\S*$/, '');
    return {
      resumenClaro: `Explicación de prueba para "${entrada.nombreTema}" basada en el texto oficial.`,
      citaLiteral: cita,
    };
  }
}
