/** Utilidades compartidas por los graders (E3-08, E3-09, E3-10). */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const EVALS = path.join(RAIZ, 'evals');
export const CASOS = path.join(EVALS, 'casos');
export const REPORTES = path.join(EVALS, 'reportes');

export const leerJson = (ruta) => JSON.parse(readFileSync(ruta, 'utf8'));

export function escribirJson(ruta, datos) {
  mkdirSync(path.dirname(ruta), { recursive: true });
  writeFileSync(ruta, `${JSON.stringify(datos, null, 2)}\n`);
}

export const cargarDataset = () => leerJson(path.join(EVALS, 'golden-dataset.json'));

export function tareaPorId(dataset, id) {
  const tarea = dataset.tareas.find((t) => t.id === id);
  if (!tarea) throw new Error(`La tarea ${id} no existe en el Golden Dataset.`);
  return tarea;
}

/** Casos evaluables: `evals/casos/C-xx/{caso.json,candidato.patch}`, en orden por id. */
export function cargarCasos(filtro = []) {
  if (!existsSync(CASOS)) return [];
  return readdirSync(CASOS, { withFileTypes: true })
    .filter((e) => e.isDirectory() && (filtro.length === 0 || filtro.includes(e.name)))
    .map((e) => ({
      id: e.name,
      ...leerJson(path.join(CASOS, e.name, 'caso.json')),
      parche: path.join(CASOS, e.name, 'candidato.patch'),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** Secuencias de color de la terminal (ESC [ … m), sin caracteres de control en la expresión. */
const COLORES = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

/** Ejecuta un comando y devuelve su código de salida y la salida combinada; nunca lanza. */
export function ejecutar(comando, { cwd = RAIZ, env = {}, limiteMs = 300_000 } = {}) {
  return new Promise((resolver) => {
    const inicio = performance.now();
    const proceso = spawn(comando, {
      cwd,
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '0', ...env },
    });
    let salida = '';
    let agotado = false;
    const acumular = (b) => (salida += b.toString('utf8'));
    proceso.stdout.on('data', acumular);
    proceso.stderr.on('data', acumular);
    const temporizador = setTimeout(() => {
      agotado = true;
      proceso.kill();
    }, limiteMs);
    const terminar = (codigo) => {
      clearTimeout(temporizador);
      resolver({
        codigo: agotado ? 124 : codigo,
        salida: salida.replace(COLORES, '').trim(),
        duracionMs: Math.round(performance.now() - inicio),
      });
    };
    proceso.on('error', (e) => {
      salida += e.message;
      terminar(127);
    });
    proceso.on('close', (codigo) => terminar(codigo ?? 1));
  });
}

/** Aplica `fn` a cada elemento con un máximo de tareas simultáneas y conserva el orden. */
export async function enParalelo(lista, maximo, fn) {
  const resultados = new Array(lista.length);
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < lista.length) {
      const i = siguiente++;
      resultados[i] = await fn(lista[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(maximo, lista.length) }, trabajador));
  return resultados;
}

/** `--clave valor`, `--clave=valor` y `--bandera`; lo demás queda en `_`. */
export function leerArgumentos(argv = process.argv.slice(2)) {
  const opciones = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const argumento = argv[i];
    if (!argumento.startsWith('--')) {
      opciones._.push(argumento);
      continue;
    }
    const [clave, valor] = argumento.slice(2).split(/=(.*)/s);
    if (valor !== undefined) opciones[clave] = valor;
    else if (argv[i + 1] && !argv[i + 1].startsWith('--')) opciones[clave] = argv[++i];
    else opciones[clave] = true;
  }
  return opciones;
}

export const porcentaje = (parte, total) =>
  total === 0 ? null : Math.round((parte / total) * 1000) / 10;
