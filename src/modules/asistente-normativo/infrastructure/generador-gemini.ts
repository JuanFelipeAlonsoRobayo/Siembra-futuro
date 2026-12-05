import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import type {
  EntradaGenerador,
  GeneradorExplicacion,
  SalidaGenerador,
} from '../application/puertos';

const SalidaGemini = z.object({
  resumenClaro: z.string().min(1).max(1200),
  citaLiteral: z.string().min(20).max(2000),
});

const INSTRUCCIONES = [
  'Eres un asistente que explica normas colombianas a padres de familia en lenguaje claro.',
  'Usa EXCLUSIVAMENTE los fragmentos oficiales entregados; no agregues requisitos, plazos ni costos que no estén en ellos.',
  'No decidas ni cambies el resultado: el estado ya lo calculó un motor determinista y se muestra aparte.',
  'El estado de un trámite solo compara la edad con la ventana de la norma: nunca afirmes que el trámite ya se hizo, que se cumple o que está al día.',
  'Para "citaLiteral" prefiere el fragmento que establece la obligación, el plazo o los requisitos del tema.',
  'Responde en JSON con: "resumenClaro" (máximo 3 frases, en español) y "citaLiteral" (de una a tres oraciones completas copiadas EXACTAMENTE, carácter por carácter, de uno de los fragmentos).',
  'En "citaLiteral" no uses puntos suspensivos ni omitas, resumas o reordenes partes: si el texto es largo, copia menos oraciones, pero completas.',
].join('\n');

/**
 * Significado fijo de cada estado (sdd.md RF-02 y RF-05). Sin él, el modelo interpretó `ACTUAL`
 * como "está al día" (revision-humana.md #14).
 */
export const SIGNIFICADO_ESTADO: Readonly<Record<EntradaGenerador['estado'], string>> = {
  VENCIDO:
    'la edad ya superó la ventana de edad que fija la norma para este trámite (no indica si se hizo o no)',
  ACTUAL:
    'la edad está dentro de la ventana de edad que fija la norma: corresponde hacer el trámite ahora (no indica si ya se hizo)',
  FUTURO: 'todavía no se alcanza la edad que fija la norma para este trámite',
  ELEGIBLE:
    'según las respuestas declaradas se cumplen los requisitos del Art. 11; la validación final la hacen la IES pública y el Ministerio',
  NO_ELEGIBLE: 'según las respuestas declaradas al menos un requisito del Art. 11 no se cumple',
  REQUIERE_VERIFICACION:
    'falta información para evaluar algún requisito del Art. 11; la validación final la hacen la IES pública y el Ministerio',
};

/** Construye el contenido enviado a Gemini. Exportado para la prueba que inspecciona el payload. */
export function construirPrompt(entrada: EntradaGenerador): string {
  const fragmentos = entrada.fragmentos
    .map((f, i) => `[Fragmento ${i + 1}${f.articulo ? ` — ${f.articulo}` : ''}]\n${f.texto}`)
    .join('\n\n');
  return `Tema: ${entrada.nombreTema} (${entrada.tema})\nEstado calculado por el motor: ${entrada.estado} (${SIGNIFICADO_ESTADO[entrada.estado]})\n\n${fragmentos}`;
}

/** Adaptador Gemini (ADR-005): temperatura 0 y salida JSON validada con zod. */
export class GeneradorGemini implements GeneradorExplicacion {
  readonly modo = 'gemini' as const;
  private readonly cliente: GoogleGenAI;

  constructor(
    apiKey: string,
    private readonly modelo: string,
  ) {
    this.cliente = new GoogleGenAI({ apiKey });
  }

  async generar(entrada: EntradaGenerador, senal: AbortSignal): Promise<SalidaGenerador> {
    const respuesta = await this.cliente.models.generateContent({
      model: this.modelo,
      contents: construirPrompt(entrada),
      config: {
        systemInstruction: INSTRUCCIONES,
        temperature: 0,
        responseMimeType: 'application/json',
        responseJsonSchema: z.toJSONSchema(SalidaGemini),
        abortSignal: senal,
      },
    });
    return SalidaGemini.parse(JSON.parse(respuesta.text ?? ''));
  }
}
