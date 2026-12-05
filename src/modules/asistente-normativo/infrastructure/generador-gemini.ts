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
  'Responde en JSON con: "resumenClaro" (máximo 3 frases, en español) y "citaLiteral" (una o más oraciones copiadas EXACTAMENTE, carácter por carácter, de uno de los fragmentos).',
].join('\n');

/** Construye el contenido enviado a Gemini. Exportado para la prueba que inspecciona el payload. */
export function construirPrompt(entrada: EntradaGenerador): string {
  const fragmentos = entrada.fragmentos
    .map((f, i) => `[Fragmento ${i + 1}${f.articulo ? ` — ${f.articulo}` : ''}]\n${f.texto}`)
    .join('\n\n');
  return `Tema: ${entrada.nombreTema} (${entrada.tema})\nEstado calculado por el motor: ${entrada.estado}\n\n${fragmentos}`;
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
