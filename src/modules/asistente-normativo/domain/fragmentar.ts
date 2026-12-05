/**
 * Fragmentación de un texto normativo oficial por artículos (índice RAG, ADR-005).
 * El texto de cada fragmento es literal (solo se normalizan espacios): es lo que se muestra como
 * `citaLiteral`, por eso nunca se reescribe ni se resume aquí.
 */
export interface Fragmento {
  readonly orden: number;
  /** "Artículo 48", "Artículo 2.1.3.11". */
  readonly articulo: string;
  readonly texto: string;
}

/** Longitud máxima de un fragmento; los artículos más largos se parten por párrafos. */
export const MAX_CARACTERES_FRAGMENTO = 1800;

// Encabezado al inicio de línea: ARTÍCULO 48.- / Artículo 11. / "ARTÍCULO 2.1.3.11 / ARTÍCULO 1o.
const ENCABEZADO =
  /^["“]?\s*(?:ART[IÍ]CULO|Art[ií]culo)\s+(\d+(?:\.\d+)*)\s*(?:[oº°])?(?=[\s.\-_:])/;

/**
 * Líneas que cierran el artículo en curso sin pertenecer a él: encabezados de título o capítulo y
 * fórmulas de cierre de la norma. El texto que sigue se descarta hasta el próximo artículo.
 */
const CORTE =
  /^(?:T[IÍ]TULO|CAP[IÍ]TULO)\s+[IVXLC\d]+\b|^(?:PUBL[IÍ]QUESE|COMUN[IÍ]QUESE|Dado en\b)/i;

export function normalizarEspacios(texto: string): string {
  return texto
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function partir(texto: string): string[] {
  if (texto.length <= MAX_CARACTERES_FRAGMENTO) return [texto];
  const partes: string[] = [];
  let actual = '';
  for (const parrafo of texto.split('\n')) {
    if (actual && actual.length + parrafo.length + 1 > MAX_CARACTERES_FRAGMENTO) {
      partes.push(actual);
      actual = '';
    }
    actual = actual ? `${actual}\n${parrafo}` : parrafo;
  }
  if (actual) partes.push(actual);
  return partes;
}

/**
 * Divide el texto en artículos. El texto anterior al primer artículo (encabezados, considerandos)
 * no se indexa: no es parte dispositiva de la norma.
 */
export function fragmentarPorArticulos(texto: string): Fragmento[] {
  const lineas = normalizarEspacios(texto).split('\n');
  const articulos: { articulo: string; lineas: string[] }[] = [];
  let abierto = false;
  for (const linea of lineas) {
    const encabezado = ENCABEZADO.exec(linea);
    if (encabezado) {
      articulos.push({ articulo: `Artículo ${encabezado[1]}`, lineas: [linea] });
      abierto = true;
    } else if (CORTE.test(linea)) {
      abierto = false;
    } else if (abierto) {
      articulos.at(-1)!.lineas.push(linea);
    }
  }
  let orden = 0;
  return articulos.flatMap(({ articulo, lineas: contenido }) =>
    partir(contenido.join('\n')).map((parte) => ({ orden: ++orden, articulo, texto: parte })),
  );
}

/** Comparación de citas tolerante solo a espacios y comillas tipográficas (guardia de RF-06). */
export function normalizarParaComparar(texto: string): string {
  return texto
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** ¿La cita aparece textualmente en alguno de los fragmentos recuperados? */
export function citaEsLiteral(cita: string, fragmentos: readonly { texto: string }[]): boolean {
  const buscada = normalizarParaComparar(cita);
  if (buscada.length < 20) return false;
  return fragmentos.some((f) => normalizarParaComparar(f.texto).includes(buscada));
}
