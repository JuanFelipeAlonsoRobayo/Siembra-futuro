#!/usr/bin/env node
/* eslint-disable no-console -- script CLI */
/**
 * Genera evals/calibracion/formulario.html: las personas califican los casos con la rúbrica, sin
 * ver el resultado de los graders ni el origen de cada caso. El archivo funciona sin red.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { cargarCasos, cargarDataset, EVALS, leerJson, tareaPorId } from '../lib/comun.mjs';

const CARPETA = path.join(EVALS, 'calibracion');
const dataset = cargarDataset();
const { casos } = leerJson(path.join(CARPETA, 'seleccion.json'));
const rubrica = readFileSync(path.join(EVALS, 'rubricas', 'calidad-y-pruebas.md'), 'utf8');

const datos = {
  rubrica,
  casos: cargarCasos(casos).map((c) => {
    const { titulo, instruccion, criterios, archivosPermitidos } = tareaPorId(dataset, c.tarea);
    const parche = readFileSync(c.parche, 'utf8');
    return { id: c.id, titulo, instruccion, criterios, archivosPermitidos, parche };
  }),
};
const plantilla = readFileSync(path.join(CARPETA, 'plantilla-formulario.html'), 'utf8');
const json = JSON.stringify(datos).replaceAll('<', '\\u003c');
writeFileSync(path.join(CARPETA, 'formulario.html'), plantilla.replace('__DATOS__', () => json));
console.log(`evals/calibracion/formulario.html: ${datos.casos.length} casos`);
