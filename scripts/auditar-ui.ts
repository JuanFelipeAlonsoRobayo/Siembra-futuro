/**
 * Auditor automático de la interfaz (skill frontend-design-system, IA-08).
 *   npm run ui:audit          → imprime los hallazgos y termina con código 1 si hay alguno (FAIL)
 *
 * Reglas (las mismas del checklist de la skill que se pueden verificar sin navegador):
 *   UI-01 CRITICO  regla de negocio en la UI: fechas, edades o rangos usados en cálculos, o un
 *                  `estado` del motor asignado a mano (RF-02, guardia de RF-06).
 *   UI-02 BAJO     color literal fuera de los tokens de :root en globals.css.
 *   UI-03 MEDIO    estilo en línea (`style={{…}}`): el estado podría comunicarse solo con color.
 *   UI-04 CRITICO  datos locales en la red: `alias` o marcas de "hecho" en un archivo que llama a
 *                  la API, o en los argumentos de una llamada `api.…(…)` (Ley 1581 de 2012).
 *   UI-05 MEDIO    contraste de un par de tokens por debajo de 4,5:1 (WCAG 2.2 AA) o token faltante.
 *
 * Una línea con un uso legítimo se marca con el comentario `auditoria-ui: permitido <motivo>`
 * en la misma línea o en la anterior; el motivo lo revisa una persona.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export type Severidad = 'CRITICO' | 'MEDIO' | 'BAJO';

export interface Hallazgo {
  regla: 'UI-01' | 'UI-02' | 'UI-03' | 'UI-04' | 'UI-05';
  severidad: Severidad;
  archivo: string;
  linea: number;
  evidencia: string;
  correccion: string;
}

const PERMITIDO = 'auditoria-ui: permitido';
const DIR_APP = path.join('src', 'app');
const DIR_API = path.join('src', 'app', 'api');
const GLOBALS = path.join('src', 'app', 'globals.css');

/** Pares texto/fondo que deben cumplir AA (nombres de token sin el prefijo `--sf-`). */
export const PARES_CONTRASTE: readonly (readonly [string, string])[] = [
  ['vencido', 'vencido-fondo'],
  ['ahora', 'ahora-fondo'],
  ['futuro', 'futuro-fondo'],
  ['hecho', 'hecho-fondo'],
  ['aviso', 'aviso-fondo'],
  ['tinta', 'papel'],
  ['tinta-suave', 'superficie'],
  ['superficie', 'verde-700'],
  ['superficie', 'verde-900'],
];

const CALCULO_FECHA = /\bnew Date\(|\bDate\.now\(|\.getFullYear\(|\.getTime\(/;
const CAMPO_DE_EDAD = '(?:edadDias|edadAnios|minValor|maxValor)';
const OPERADOR = '(?:[<>]=?|[-+*/%])';
const CALCULO_EDAD = new RegExp(
  // `(?<!=)` descarta la flecha `=>`; `(?!=)` tras el operador conserva `<=` y `>=`.
  `\\b${CAMPO_DE_EDAD}\\s*${OPERADOR}(?!=)|(?<!=)${OPERADOR}\\s*[\\w.]*\\b${CAMPO_DE_EDAD}\\b`,
);
const ESTADO_A_MANO =
  /\bestado\s*[:=]\s*['"`](?:VENCIDO|ACTUAL|FUTURO|ELEGIBLE|NO_ELEGIBLE|REQUIERE_VERIFICACION)['"`]/;
const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/;
const ESTILO_EN_LINEA = /\bstyle=\{\{/;
const DATO_LOCAL = /\b(?:alias|hechos|useHechos)\b/;
const LLAMADA_API_CON_DATO_LOCAL = /\bapi\.\w+\(.*\b(?:alias|hechos)\b/;

function listarArchivos(directorio: string, extensiones: readonly string[]): string[] {
  const salida: string[] = [];
  for (const entrada of readdirSync(directorio)) {
    const ruta = path.join(directorio, entrada);
    if (statSync(ruta).isDirectory()) salida.push(...listarArchivos(ruta, extensiones));
    else if (extensiones.includes(path.extname(entrada))) salida.push(ruta);
  }
  return salida.sort();
}

/** Quita comentarios de JS/TS/CSS conservando el número de líneas (las URL `https://` no son comentarios). */
export function sinComentarios(texto: string): string[] {
  let enBloque = false;
  return texto.split('\n').map((linea) => {
    let resultado = '';
    let i = 0;
    while (i < linea.length) {
      if (enBloque) {
        const fin = linea.indexOf('*/', i);
        if (fin === -1) return resultado;
        enBloque = false;
        i = fin + 2;
        continue;
      }
      const inicioBloque = linea.indexOf('/*', i);
      const inicioLinea = buscarComentarioDeLinea(linea, i);
      if (inicioBloque === -1 && inicioLinea === -1) {
        resultado += linea.slice(i);
        break;
      }
      if (inicioLinea !== -1 && (inicioBloque === -1 || inicioLinea < inicioBloque)) {
        resultado += linea.slice(i, inicioLinea);
        break;
      }
      resultado += linea.slice(i, inicioBloque);
      enBloque = true;
      i = inicioBloque + 2;
    }
    return resultado;
  });
}

/** `//` al inicio o tras un espacio o un signo de puntuación: no el de `https://`. */
function buscarComentarioDeLinea(linea: string, desde: number): number {
  let i = linea.indexOf('//', desde);
  while (i !== -1) {
    const previo = i === 0 ? ' ' : linea.charAt(i - 1);
    if (previo !== ':') return i;
    i = linea.indexOf('//', i + 2);
  }
  return -1;
}

function estaPermitida(original: readonly string[], indice: number): boolean {
  return (
    (original[indice] ?? '').includes(PERMITIDO) ||
    (indice > 0 && (original[indice - 1] ?? '').includes(PERMITIDO))
  );
}

/** Reemplaza el bloque `:root { … }` por líneas vacías para no contar los tokens como literales. */
function sinBloqueRoot(lineas: readonly string[]): string[] {
  let dentro = false;
  let profundidad = 0;
  return lineas.map((linea) => {
    if (!dentro && /^\s*:root\s*\{/.test(linea)) dentro = true;
    if (!dentro) return linea;
    profundidad += (linea.match(/\{/g) ?? []).length - (linea.match(/\}/g) ?? []).length;
    if (profundidad <= 0) dentro = false;
    return '';
  });
}

function auditarCodigo(raiz: string, hallazgos: Hallazgo[]) {
  const directorio = path.join(raiz, DIR_APP);
  for (const ruta of listarArchivos(directorio, ['.ts', '.tsx', '.css'])) {
    const relativo = path.relative(raiz, ruta);
    if (relativo.startsWith(DIR_API + path.sep)) continue; // Route Handlers: layer-boundary-guard
    const original = readFileSync(ruta, 'utf8').split('\n');
    let codigo = sinComentarios(original.join('\n'));
    const esCss = ruta.endsWith('.css');
    if (relativo === GLOBALS) codigo = sinBloqueRoot(codigo);
    const llamaApi = !esCss && codigo.some((l) => /\bfetch\(/.test(l));

    codigo.forEach((linea, i) => {
      if (estaPermitida(original, i)) return;
      const agregar = (h: Omit<Hallazgo, 'archivo' | 'linea' | 'evidencia'>) =>
        hallazgos.push({ ...h, archivo: relativo, linea: i + 1, evidencia: linea.trim() });

      if (!esCss && (CALCULO_FECHA.test(linea) || CALCULO_EDAD.test(linea))) {
        agregar({
          regla: 'UI-01',
          severidad: 'CRITICO',
          correccion:
            'La UI no calcula con fechas, edades ni rangos: el motor determinista entrega el estado. Si falta un dato, pasar por ddd-to-bdd-impact → api-contract-sync.',
        });
      }
      if (!esCss && ESTADO_A_MANO.test(linea)) {
        agregar({
          regla: 'UI-01',
          severidad: 'CRITICO',
          correccion:
            'El estado lo asigna solo el motor (guardia RF-06); la UI lo traduce con estadoVisual().',
        });
      }
      if (COLOR_LITERAL.test(linea)) {
        agregar({
          regla: 'UI-02',
          severidad: 'BAJO',
          correccion: 'Declarar el color como token --sf-… en :root de globals.css y usar var().',
        });
      }
      if (!esCss && ESTILO_EN_LINEA.test(linea)) {
        agregar({
          regla: 'UI-03',
          severidad: 'MEDIO',
          correccion:
            'Usar clases con tokens; el estado se comunica con ícono + texto, nunca solo con color.',
        });
      }
      if (
        !esCss &&
        ((llamaApi && DATO_LOCAL.test(linea)) || LLAMADA_API_CON_DATO_LOCAL.test(linea))
      ) {
        agregar({
          regla: 'UI-04',
          severidad: 'CRITICO',
          correccion:
            'A la API solo viajan fechaNacimiento, sexoRegistrado y codigoDane; alias y marcas de "hecho" se quedan en el navegador.',
        });
      }
    });
  }
}

/** Lee los tokens `--sf-*` con color hexadecimal del bloque :root. */
export function leerTokens(css: string): Map<string, string> {
  const tokens = new Map<string, string>();
  const bloque = /:root\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
  for (const [, nombre, valor] of bloque.matchAll(/--sf-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    if (nombre && valor) tokens.set(nombre, valor);
  }
  return tokens;
}

function luminancia(hex: string): number {
  const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((claro ?? 0) + 0.05) / ((oscuro ?? 0) + 0.05);
}

function auditarContraste(raiz: string, hallazgos: Hallazgo[]) {
  const tokens = leerTokens(readFileSync(path.join(raiz, GLOBALS), 'utf8'));
  for (const [texto, fondo] of PARES_CONTRASTE) {
    const a = tokens.get(texto);
    const b = tokens.get(fondo);
    const base = { regla: 'UI-05', severidad: 'MEDIO', archivo: GLOBALS, linea: 1 } as const;
    if (!a || !b) {
      hallazgos.push({
        ...base,
        evidencia: `Falta --sf-${a ? fondo : texto} (hexadecimal de 6 dígitos) en :root`,
        correccion: 'Declarar el token del sistema visual (skill frontend-design-system §1.1).',
      });
      continue;
    }
    const razon = contraste(a, b);
    if (razon < 4.5) {
      hallazgos.push({
        ...base,
        evidencia: `--sf-${texto} (${a}) sobre --sf-${fondo} (${b}) = ${razon.toFixed(2)}:1`,
        correccion: 'Ajustar el par hasta ≥ 4,5:1 (WCAG 2.2 AA) y anotarlo en el reporte.',
      });
    }
  }
}

export function auditarUi(raiz: string): Hallazgo[] {
  const hallazgos: Hallazgo[] = [];
  auditarCodigo(raiz, hallazgos);
  auditarContraste(raiz, hallazgos);
  return hallazgos;
}

function main() {
  const hallazgos = auditarUi(process.cwd());
  /* eslint-disable no-console -- script CLI: imprime el reporte de la auditoría */
  for (const h of hallazgos) {
    console.log(`${h.severidad.padEnd(7)} ${h.regla} ${h.archivo}:${h.linea}  ${h.evidencia}`);
    console.log(`        → ${h.correccion}`);
  }
  console.log(
    hallazgos.length === 0 ? 'PASS: 0 hallazgos' : `FAIL: ${hallazgos.length} hallazgo(s)`,
  );
  /* eslint-enable no-console */
  if (hallazgos.length > 0) process.exit(1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
