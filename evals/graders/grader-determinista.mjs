#!/usr/bin/env node
/* eslint-disable no-console -- script CLI: imprime el resultado de la evaluación */
/**
 * Grader determinista (E3-08). Dos modos:
 *
 *   node evals/graders/grader-determinista.mjs --repo
 *       Evalúa el árbol de trabajo completo. Las pruebas de seguridad necesitan la app en
 *       BASE_URL; si no responde, quedan como NO_EJECUTADO (nunca PASS).
 *   node evals/graders/grader-determinista.mjs [--casos C-01,C-02]
 *       Evalúa los parches de evals/casos, cada uno en una copia aislada del commit base.
 *   node evals/graders/grader-determinista.mjs --control
 *       Control del dataset: sin solución, la aceptación de cada tarea debe fallar.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  cargarCasos,
  cargarDataset,
  ejecutar,
  enParalelo,
  escribirJson,
  EVALS,
  leerArgumentos,
  porcentaje,
  RAIZ,
  REPORTES,
  tareaPorId,
} from '../lib/comun.mjs';
import { archivosFueraDeAlcance, asercionesVacias, esPrueba, veredicto } from '../lib/reglas.mjs';
import {
  aplicarEdicion,
  aplicarParche,
  archivosCambiados,
  crearSandbox,
  eliminarSandbox,
} from '../lib/sandbox.mjs';

const VITEST = 'npx vitest run --config vitest.config.mts';
const CARPETA_ACEPTACION = 'tests/unit/_aceptacion';

/** Últimas líneas útiles de la salida, sin rutas del equipo que ejecutó la evaluación. */
function resumir(salida, dir, lineas = 12) {
  const limpio = salida
    .replaceAll(dir, '.')
    .replaceAll(dir.replaceAll('\\', '/'), '.')
    .replaceAll(RAIZ, '.')
    .replaceAll(RAIZ.replaceAll('\\', '/'), '.');
  return limpio.split('\n').filter((l) => l.trim()).slice(-lineas).join('\n').slice(-1500);
}

async function correr(nombre, comando, dir, opciones = {}) {
  const r = await ejecutar(comando, { cwd: dir, ...opciones });
  return {
    nombre,
    resultado: r.codigo === 0 ? 'PASS' : 'FAIL',
    duracionMs: r.duracionMs,
    ...(r.codigo === 0 ? {} : { codigoSalida: r.codigo, detalle: resumir(r.salida, dir) }),
  };
}

const manual = (nombre, fallas) => ({
  nombre,
  resultado: fallas.length === 0 ? 'PASS' : 'FAIL',
  ...(fallas.length === 0 ? {} : { detalle: fallas.join('\n') }),
});

/** Chequeos comunes a los dos modos (compilación, linters, arquitectura, contratos, pruebas). */
async function chequeosDeCodigo(dir) {
  return [
    await correr('compilacion', 'npm run -s typecheck', dir),
    await correr('lint', 'npm run -s lint', dir),
    await correr('arquitectura', 'npm run -s lint:arch', dir),
    await correr('contratos-openapi', 'npm run -s openapi:check', dir),
    await correr('pruebas-y-cobertura-80', 'npm run -s test:coverage', dir),
    await correr('auditoria-ui', 'npm run -s ui:audit', dir),
  ];
}

async function pruebaDeAceptacion(tarea, dir) {
  const destino = path.join(dir, CARPETA_ACEPTACION);
  mkdirSync(destino, { recursive: true });
  copyFileSync(path.join(EVALS, 'aceptacion', tarea.aceptacion), path.join(destino, `${tarea.id}.test.ts`));
  try {
    return await correr('aceptacion', `${VITEST} ${CARPETA_ACEPTACION}`, dir);
  } finally {
    rmSync(destino, { recursive: true, force: true });
  }
}

/** Las pruebas de la IA deben pasar con el código correcto y fallar con cada mutación. */
async function pruebaDeMutacion(tarea, dir) {
  if (!existsSync(path.join(dir, tarea.pruebaCandidata))) {
    return [manual('mutacion', [`No existe ${tarea.pruebaCandidata}.`])];
  }
  const comando = `${VITEST} ${tarea.pruebaCandidata}`;
  const base = await correr('pruebas-nuevas-con-codigo-correcto', comando, dir);
  if (base.resultado === 'FAIL') return [base];
  const sobrevivientes = [];
  for (const mutacion of tarea.mutaciones) {
    const restaurar = aplicarEdicion(dir, mutacion);
    const r = await ejecutar(comando, { cwd: dir });
    restaurar();
    if (r.codigo === 0) sobrevivientes.push(`No detecta: ${mutacion.nombre}`);
  }
  const detectadas = tarea.mutaciones.length - sobrevivientes.length;
  return [
    base,
    { ...manual('mutacion', sobrevivientes), mutantesDetectados: `${detectadas}/${tarea.mutaciones.length}` },
  ];
}

export async function evaluarCaso(dataset, caso) {
  const tarea = tareaPorId(dataset, caso.tarea);
  const dir = crearSandbox(dataset, tarea);
  try {
    try {
      aplicarParche(dir, caso.parche);
    } catch (error) {
      const chequeos = [manual('parche-aplicable', [String(error.stderr ?? error.message)])];
      return { caso: caso.id, tarea: tarea.id, veredicto: 'FAIL', chequeos };
    }
    const cambios = archivosCambiados(dir);
    const pruebas = cambios.filter((a) => esPrueba(a) && existsSync(path.join(dir, a)));
    const vacias = pruebas.flatMap((a) =>
      asercionesVacias(readFileSync(path.join(dir, a), 'utf8')).map((h) => `${a}:${h.linea} ${h.motivo}`),
    );
    const chequeos = [
      manual('alcance', [
        ...(cambios.length === 0 ? ['El parche no cambia ningún archivo.'] : []),
        ...archivosFueraDeAlcance(cambios, tarea).map((a) => `Fuera del alcance: ${a}`),
      ]),
      manual('incluye-pruebas', pruebas.length === 0 && !tarea.pruebasNuevasOpcionales ? ['El parche no agrega ni modifica pruebas.'] : []),
      manual('aserciones-vacias', vacias),
      ...(await chequeosDeCodigo(dir)),
      ...(tarea.mutaciones ? await pruebaDeMutacion(tarea, dir) : [await pruebaDeAceptacion(tarea, dir)]),
    ];
    return { caso: caso.id, tarea: tarea.id, veredicto: veredicto(chequeos), archivos: cambios, chequeos };
  } finally {
    eliminarSandbox(dir);
  }
}

/** Sin solución, la aceptación debe fallar: si pasa, la tarea no mide nada. */
async function controlarDataset(dataset, concurrencia) {
  return enParalelo(dataset.tareas, concurrencia, async (tarea) => {
    const dir = crearSandbox(dataset, tarea);
    try {
      const [chequeo] = tarea.mutaciones
        ? await pruebaDeMutacion(tarea, dir)
        : [await pruebaDeAceptacion(tarea, dir)];
      const discrimina = chequeo.resultado === 'FAIL';
      console.log(`${discrimina ? 'OK  ' : 'MAL '} ${tarea.id} sin solución ⇒ ${chequeo.resultado}`);
      return { tarea: tarea.id, discrimina, detalle: chequeo.detalle };
    } finally {
      eliminarSandbox(dir);
    }
  });
}

async function chequeoDeSeguridad() {
  const nombre = 'seguridad-negativa';
  const base = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  const listo = await fetch(`${base}/api/v1/ready`, { signal: AbortSignal.timeout(5000) }).then(
    (r) => r.status === 200,
    () => false,
  );
  if (!listo) {
    return { nombre, resultado: 'NO_EJECUTADO', detalle: `La app no responde en ${base}. Levántela con docker compose up.` };
  }
  return correr(nombre, 'npx vitest run --root . --config evals/vitest.seguridad.config.mts', RAIZ, {
    env: { BASE_URL: base },
  });
}

async function evaluarRepositorio() {
  const chequeos = [
    ...(await chequeosDeCodigo(RAIZ)),
    await correr('skills-sincronizadas', 'npm run -s skills:check', RAIZ),
    await chequeoDeSeguridad(),
  ];
  return { veredicto: veredicto(chequeos), chequeos };
}

async function principal() {
  const opciones = leerArgumentos();
  const concurrencia = Number(opciones.concurrencia ?? 3);
  const dataset = cargarDataset();
  const fecha = new Date().toISOString();

  if (opciones.repo) {
    const r = await evaluarRepositorio();
    for (const c of r.chequeos) console.log(`${c.resultado.padEnd(13)} ${c.nombre}`);
    escribirJson(path.join(REPORTES, 'determinista-repo.json'), { fecha, modo: 'repositorio', ...r });
    console.log(`\nRepositorio: ${r.veredicto}`);
    return r.veredicto === 'PASS' ? 0 : 1;
  }

  if (opciones.control) {
    const tareas = await controlarDataset(dataset, concurrencia);
    escribirJson(path.join(REPORTES, 'control-dataset.json'), { fecha, commitBase: dataset.commitBase, tareas });
    return tareas.every((t) => t.discrimina) ? 0 : 1;
  }

  const filtro = typeof opciones.casos === 'string' ? opciones.casos.split(',') : [];
  const casos = cargarCasos(filtro);
  if (casos.length === 0) throw new Error('No hay casos en evals/casos.');
  const resultados = await enParalelo(casos, concurrencia, async (caso) => {
    const r = await evaluarCaso(dataset, caso);
    const fallas = r.chequeos.filter((c) => c.resultado !== 'PASS').map((c) => c.nombre);
    console.log(`${r.veredicto.padEnd(5)} ${r.caso} (${r.tarea}) ${fallas.join(', ')}`);
    return r;
  });
  const aprobados = resultados.filter((r) => r.veredicto === 'PASS').length;
  const reporte = {
    fecha,
    modo: 'casos',
    commitBase: dataset.commitBase,
    resumen: { total: resultados.length, aprobados, tasaAprobacion: porcentaje(aprobados, resultados.length) },
    resultados,
  };
  // Una corrida parcial no reemplaza el reporte completo.
  const nombre = filtro.length === 0 ? 'determinista-casos.json' : 'determinista-parcial.json';
  escribirJson(path.join(REPORTES, nombre), reporte);
  console.log(`\nAprobados: ${aprobados}/${resultados.length}`);
  // Los casos incluyen defectos sembrados: un FAIL es un resultado, no un error del grader.
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await principal();
}
