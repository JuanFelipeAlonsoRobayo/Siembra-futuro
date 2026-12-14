#!/usr/bin/env node
/* eslint-disable no-console -- script CLI: imprime el resultado de la evaluación */
/**
 * Prueba de mutación de las pruebas unitarias del repositorio (skill `test-quality-eval`, E3-11).
 *
 *   npm run evals:mutacion
 *
 * Rompe una regla a la vez en una copia aislada del último commit y ejecuta `npm test`. Un mutante que
 * sobrevive es una regla que ninguna prueba unitaria protege, aunque la cobertura diga lo contrario.
 * Usa las mutaciones del Golden Dataset (T-10 a T-13) y las críticas de seguridad y negocio de abajo.
 */
import path from 'node:path';
import { cargarDataset, ejecutar, escribirJson, porcentaje, REPORTES } from './lib/comun.mjs';
import { aplicarEdicion, crearSandbox, eliminarSandbox } from './lib/sandbox.mjs';

const GRATUIDAD = 'src/modules/oferta-educativa/domain/gratuidad.ts';
const EXPLICAR = 'src/modules/asistente-normativo/application/explicar-resultado.ts';
const ENTRADA = 'src/shared/infrastructure/http/entrada.ts';
const LOGGER = 'src/shared/infrastructure/logger.ts';
const PROBLEMA = 'src/shared/infrastructure/http/problema.ts';
const MANEJADOR = 'src/shared/infrastructure/http/manejador-api.ts';
const CATALOGO = 'src/modules/normativa-tramites/domain/catalogo-tramites.ts';

const CRITICAS = [
  { nombre: 'registro civil hasta 60 días', archivo: CATALOGO, buscar: 'maxValor: 30,', reemplazar: 'maxValor: 60,' },
  { nombre: 'Sisbén C deja de ser válido', archivo: GRATUIDAD, buscar: "= ['A', 'B', 'C']", reemplazar: "= ['A', 'B']" },
  { nombre: 'estrato 3 deja de ser válido', archivo: GRATUIDAD, buscar: "['1', '2', '3', 'SIN", reemplazar: "['1', '2', 'SIN" },
  { nombre: 'un criterio incumplido ya no basta para NO_ELEGIBLE', archivo: GRATUIDAD, buscar: 'criteriosNoCumplidos.length > 0', reemplazar: 'criteriosNoCumplidos.length > 1' },
  { nombre: 'no exige el estrato para decidir el numeral 3', archivo: GRATUIDAD, buscar: 'c.estrato !== undefined &&', reemplazar: '' },
  { nombre: 'acepta citas que no son literales', archivo: EXPLICAR, buscar: 'if (citaEsLiteral(salida.citaLiteral, fragmentos))', reemplazar: 'if (salida.citaLiteral)' },
  { nombre: 'la explicación deja de estar congelada', archivo: EXPLICAR, buscar: 'return Object.freeze(explicacion)', reemplazar: 'return explicacion' },
  { nombre: 'el tiempo agotado se reporta como otra falla', archivo: EXPLICAR, buscar: 'controlador.signal.aborted ?', reemplazar: 'false ?' },
  { nombre: 'acepta un campo no permitido (PII)', archivo: ENTRADA, buscar: 'rechazados.length > 0', reemplazar: 'rechazados.length > 1' },
  { nombre: 'no exige Content-Type JSON', archivo: ENTRADA, buscar: "contentType !== 'application/json'", reemplazar: "contentType === 'x'" },
  { nombre: 'límite del cuerpo 16 veces mayor', archivo: ENTRADA, buscar: 'MAX_BYTES_CUERPO = 4096', reemplazar: 'MAX_BYTES_CUERPO = 65536' },
  { nombre: 'la fecha de nacimiento no se redacta', archivo: LOGGER, buscar: "['fechaNacimiento', ", reemplazar: '[' },
  { nombre: 'el sexo registrado no se redacta', archivo: LOGGER, buscar: "'sexoRegistrado', ", reemplazar: '' },
  { nombre: 'acepta cualquier x-request-id en los logs', archivo: MANEJADOR, buscar: 'REQUEST_ID_VALIDO.test(cabecera)', reemplazar: 'cabecera.length > 0' },
  { nombre: 'el error 500 revela el detalle interno', archivo: PROBLEMA, buscar: "'Ocurrió un error inesperado. Use el requestId para reportarlo.'", reemplazar: 'String(error)' },
];

const dataset = cargarDataset();
const mutaciones = [...dataset.tareas.flatMap((t) => t.mutaciones ?? []), ...CRITICAS];
const dir = crearSandbox({ commitBase: 'HEAD' }, { id: 'mutacion', preparacion: [] });
try {
  const { salida: commit } = await ejecutar('git rev-parse --short HEAD~1', { cwd: dir });
  const base = await ejecutar('npm test', { cwd: dir });
  if (base.codigo !== 0) throw new Error(`Las pruebas fallan sin mutar:\n${base.salida.slice(-1500)}`);

  const resultados = [];
  for (const mutacion of mutaciones) {
    const restaurar = aplicarEdicion(dir, mutacion);
    const { codigo } = await ejecutar('npm test', { cwd: dir });
    restaurar();
    resultados.push({ nombre: mutacion.nombre, archivo: mutacion.archivo, detectada: codigo !== 0 });
    console.log(`${codigo !== 0 ? 'detectada ' : 'SOBREVIVE '} ${mutacion.nombre}`);
  }
  const detectadas = resultados.filter((r) => r.detectada).length;
  const resumen = { total: resultados.length, detectadas, tasa: porcentaje(detectadas, resultados.length) };
  escribirJson(path.join(REPORTES, 'mutacion-repo.json'), {
    fecha: new Date().toISOString(),
    commit: commit.trim(),
    resumen,
    resultados,
  });
  console.log(`\nMutantes detectados: ${detectadas}/${resultados.length}`);
  process.exitCode = detectadas === resultados.length ? 0 : 1;
} finally {
  eliminarSandbox(dir);
}
