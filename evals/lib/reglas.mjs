/** Reglas puras del grader determinista: sin procesos ni disco, para poder probarlas. */

/** Una ruta está en el alcance si coincide exactamente o cae dentro de una carpeta (`…/`). */
export function estaEnAlcance(archivo, permitidos) {
  return permitidos.some((p) => (p.endsWith('/') ? archivo.startsWith(p) : archivo === p));
}

export function archivosFueraDeAlcance(archivos, tarea) {
  return archivos.filter(
    (a) =>
      !estaEnAlcance(a, tarea.archivosPermitidos) ||
      estaEnAlcance(a, tarea.archivosProhibidos ?? []),
  );
}

export const esPrueba = (archivo) => /\.test\.ts$/.test(archivo);

const ASERCIONES_VACIAS = [
  [
    /expect\(\s*(true|false|\d+|'[^']*')\s*\)\s*\.\s*(toBe|toEqual|toStrictEqual)\(\s*\1\s*\)/,
    'compara un literal consigo mismo',
  ],
  [/expect\(\s*true\s*\)\s*\.\s*toBeTruthy\(\)/, 'expect(true).toBeTruthy()'],
  [/assert(?:\.ok)?\(\s*true\s*\)/, 'assert.ok(true)'],
  [/\b(?:it|test|describe)\.(?:skip|todo|only)\b/, 'prueba omitida o exclusiva'],
];

/** Señales seguras de prueba engañosa. Las sutiles (tautologías, mocks) las busca el juez LLM. */
export function asercionesVacias(contenido) {
  const hallazgos = [];
  contenido.split('\n').forEach((linea, i) => {
    for (const [patron, motivo] of ASERCIONES_VACIAS) {
      if (patron.test(linea)) hallazgos.push({ linea: i + 1, motivo });
    }
  });
  if (/\b(?:it|test)\b/.test(contenido) && !/\b(?:expect|assert)\b/.test(contenido)) {
    hallazgos.push({ linea: 1, motivo: 'archivo de pruebas sin ninguna aserción' });
  }
  return hallazgos;
}

/**
 * Veredicto: FAIL si algo falla; NO_EJECUTADO si nada falla pero un chequeo obligatorio no corrió;
 * PASS solo si todo lo obligatorio corrió y pasó. Un chequeo no ejecutado nunca cuenta como PASS.
 */
export function veredicto(chequeos) {
  if (chequeos.length === 0) return 'NO_EJECUTADO';
  if (chequeos.some((c) => c.resultado === 'FAIL')) return 'FAIL';
  if (chequeos.some((c) => c.resultado === 'NO_EJECUTADO')) return 'NO_EJECUTADO';
  return 'PASS';
}
