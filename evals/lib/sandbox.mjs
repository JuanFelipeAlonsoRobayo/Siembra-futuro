/**
 * Copias aisladas del repositorio para evaluar un parche sin tocar el árbol de trabajo.
 * Cada copia es un clon local en el commit base del dataset; `node_modules` se enlaza.
 */
import { execFileSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RAIZ } from './comun.mjs';

const git = (cwd, ...args) =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

/** Reemplazo exacto y único: si el texto no aparece una sola vez, la tarea está mal definida. */
export function aplicarEdicion(raiz, { archivo, buscar, reemplazar }) {
  const ruta = path.join(raiz, archivo);
  const contenido = readFileSync(ruta, 'utf8');
  const partes = contenido.split(buscar);
  if (partes.length !== 2) {
    throw new Error(`Se esperaba una coincidencia en ${archivo} y hay ${partes.length - 1}.`);
  }
  writeFileSync(ruta, partes.join(reemplazar));
  return () => writeFileSync(ruta, contenido);
}

/** Crea la copia en el commit base, con la preparación de la tarea ya confirmada. */
export function crearSandbox(dataset, tarea, destino) {
  const dir = destino ?? mkdtempSync(path.join(os.tmpdir(), `sf-eval-${tarea.id}-`));
  git(RAIZ, 'clone', '--quiet', '--no-checkout', RAIZ, dir);
  git(dir, 'checkout', '--quiet', '--detach', dataset.commitBase);
  git(dir, 'remote', 'remove', 'origin');
  symlinkSync(path.join(RAIZ, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  appendFileSync(path.join(dir, '.git', 'info', 'exclude'), '\nnode_modules\n');
  for (const edicion of tarea.preparacion) aplicarEdicion(dir, edicion);
  git(dir, 'config', 'user.name', 'evals');
  git(dir, 'config', 'user.email', 'evals@localhost');
  git(dir, 'commit', '--quiet', '--allow-empty', '--no-verify', '-am', `base ${tarea.id}`);
  return dir;
}

export function aplicarParche(dir, parche) {
  if (readFileSync(parche, 'utf8').trim() === '') return;
  git(dir, 'apply', '--whitespace=nowarn', parche);
}

/** Diferencia completa contra la base de la tarea, incluidos los archivos nuevos. */
export function extraerParche(dir) {
  git(dir, 'add', '--intent-to-add', '--all');
  return git(dir, 'diff', '--binary', 'HEAD');
}

export function archivosCambiados(dir) {
  git(dir, 'add', '--intent-to-add', '--all');
  return git(dir, 'diff', '--name-only', '-z', 'HEAD').split('\0').filter(Boolean);
}

export function eliminarSandbox(dir) {
  // Primero se quita el enlace: borrar en cascada nunca debe llegar al node_modules real.
  const enlace = path.join(dir, 'node_modules');
  if (existsSync(enlace)) unlinkSync(enlace);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
