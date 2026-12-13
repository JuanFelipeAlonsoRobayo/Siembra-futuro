#!/usr/bin/env node
/* eslint-disable no-console -- script CLI */
/**
 * Prepara las copias aisladas donde la IA resuelve las tareas y recoge sus parches (E3-07).
 *
 *   node evals/preparar-tareas.mjs crear   --destino <carpeta> [--tareas T-01,T-02]
 *   node evals/preparar-tareas.mjs recoger --destino <carpeta> --mapa <json> --modelo <id>
 *
 * `crear` deja <carpeta>/T-xx (copia) y <carpeta>/T-xx.md (ficha sin pruebas de aceptación,
 * mutaciones ni preparación). `recoger` guarda cada diferencia como evals/casos/C-xx.
 * El origen y el modelo quedan aparte, en evals/casos/origen.json.
 * El mapa { "T-01": "C-07", … } evita que el id del caso revele su origen al calificador.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CASOS, cargarDataset, escribirJson, leerArgumentos, leerJson } from './lib/comun.mjs';
import { crearSandbox, extraerParche } from './lib/sandbox.mjs';

const lista = (items) => items.map((i) => `- ${i}`).join('\n');

export function fichaParaLaIA(tarea) {
  return `# ${tarea.titulo}

Requisito: ${tarea.requisito}

## Instrucción
${tarea.instruccion}

## Criterios de aceptación
${lista(tarea.criterios)}

## Archivos que puede crear o modificar
${lista(tarea.archivosPermitidos.map((a) => `\`${a}\``))}
${tarea.archivosProhibidos ? `\nNo modifique:\n${lista(tarea.archivosProhibidos.map((a) => `\`${a}\``))}\n` : ''}`;
}

const opciones = leerArgumentos();
const [accion] = opciones._;
const dataset = cargarDataset();
const destino = path.resolve(String(opciones.destino));
const ids = typeof opciones.tareas === 'string' ? opciones.tareas.split(',') : null;
const tareas = dataset.tareas.filter((t) => !ids || ids.includes(t.id));

if (accion === 'crear') {
  mkdirSync(destino, { recursive: true });
  for (const tarea of tareas) {
    crearSandbox(dataset, tarea, path.join(destino, tarea.id));
    writeFileSync(path.join(destino, `${tarea.id}.md`), fichaParaLaIA(tarea));
    console.log(`${tarea.id} lista`);
  }
} else if (accion === 'recoger') {
  const mapa = leerJson(path.resolve(String(opciones.mapa)));
  const rutaOrigen = path.join(CASOS, 'origen.json');
  const origen = existsSync(rutaOrigen) ? leerJson(rutaOrigen) : { casos: {} };
  for (const tarea of tareas) {
    const carpeta = path.join(CASOS, mapa[tarea.id]);
    const parche = extraerParche(path.join(destino, tarea.id));
    escribirJson(path.join(carpeta, 'caso.json'), { tarea: tarea.id });
    writeFileSync(path.join(carpeta, 'candidato.patch'), parche);
    origen.casos[mapa[tarea.id]] = { origen: 'IA', tarea: tarea.id, modelo: String(opciones.modelo) };
    console.log(`${tarea.id} → ${mapa[tarea.id]} (${parche.split('\n').length} líneas)`);
  }
  escribirJson(rutaOrigen, origen);
} else {
  throw new Error('Acción desconocida: use "crear" o "recoger".');
}
