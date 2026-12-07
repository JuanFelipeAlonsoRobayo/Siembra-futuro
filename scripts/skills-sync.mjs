#!/usr/bin/env node
/* eslint-disable no-console -- script CLI: imprime el resultado de la sincronización */
/**
 * Sincroniza las skills del proyecto sin duplicarlas en git (IA-01, IA-02, IA-06).
 *
 * Fuente única de las skills del Entregable 2: /skills/<id>/SKILL.md
 * Las skills del Entregable 1 viven en .opencode/skills/<id>/SKILL.md.
 *
 * Destinos:
 *   - .opencode/skills/<id>/SKILL.md  → OpenCode las descubre directamente.
 *   - .claude/skills/<id>/SKILL.md    → Claude Code las descubre (copia ignorada en git).
 *
 * Uso:
 *   npm run skills:sync            # copia/actualiza
 *   node scripts/skills-sync.mjs --check  # falla si hay diferencias
 */
import { copyFile, mkdir, readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const RAIZ = process.cwd();
const ORIGEN_E2 = path.join(RAIZ, 'skills');
const ORIGEN_E1 = path.join(RAIZ, '.opencode', 'skills');
const DESTINOS = [path.join(RAIZ, '.opencode', 'skills'), path.join(RAIZ, '.claude', 'skills')];
const CHECK = process.argv.includes('--check');

/** Devuelve los IDs de las skills (directorios con SKILL.md) de un directorio fuente. */
async function listarSkills(directorio) {
  if (!existsSync(directorio)) return [];
  const entradas = await readdir(directorio, { withFileTypes: true });
  return entradas
    .filter((entrada) => entrada.isDirectory())
    .filter((entrada) => existsSync(path.join(directorio, entrada.name, 'SKILL.md')))
    .map((entrada) => entrada.name)
    .sort();
}

/** Compara origen y destino; devuelve true si ya están sincronizados. */
async function estaSincronizado(origen, destino) {
  if (!existsSync(destino)) return false;
  const [a, b] = await Promise.all([readFile(origen, 'utf8'), readFile(destino, 'utf8')]);
  return a === b;
}

async function sincronizarSkill(origen, destinoSkill) {
  const destino = path.join(destinoSkill, 'SKILL.md');
  if (await estaSincronizado(origen, destino)) return { archivo: destino, estado: 'sin-cambios' };

  if (CHECK) return { archivo: destino, estado: 'desactualizado' };

  await mkdir(destinoSkill, { recursive: true });
  await copyFile(origen, destino);
  return { archivo: destino, estado: 'copiado' };
}

async function main() {
  const resultados = [];
  const skillsE2 = await listarSkills(ORIGEN_E2);

  // Fuente única (/skills) → .opencode/skills y .claude/skills.
  for (const id of skillsE2) {
    const origen = path.join(ORIGEN_E2, id, 'SKILL.md');
    for (const destinoRaiz of DESTINOS) {
      resultados.push({
        id,
        ...(await sincronizarSkill(origen, path.join(destinoRaiz, id))),
      });
    }
  }

  // Skills del Entregable 1 (.opencode/skills) → .claude/skills, sin tocar su fuente.
  // Se excluyen las copias generadas de /skills para no contarlas como E1.
  const skillsE1 = (await listarSkills(ORIGEN_E1)).filter((id) => !skillsE2.includes(id));
  for (const id of skillsE1) {
    const origen = path.join(ORIGEN_E1, id, 'SKILL.md');
    resultados.push({
      id,
      ...(await sincronizarSkill(origen, path.join(RAIZ, '.claude', 'skills', id))),
    });
  }

  for (const resultado of resultados) {
    const relativo = path.relative(RAIZ, resultado.archivo);
    console.log(`[${resultado.estado}] ${relativo}`);
  }

  const desactualizadas = resultados.filter((resultado) => resultado.estado === 'desactualizado');
  if (CHECK && desactualizadas.length > 0) {
    console.error(
      `\n${desactualizadas.length} skill(s) desactualizada(s). Ejecute: npm run skills:sync`,
    );
    process.exit(1);
  }

  console.log(
    `\nSkills sincronizadas: ${skillsE2.length} del Entregable 2 (fuente /skills) y ${skillsE1.length} del Entregable 1.`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
